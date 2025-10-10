import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
  Alert,
  TextInput,
  ActivityIndicator,
  Dimensions,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import * as Haptics from 'expo-haptics';
import {
  startInspection,
  completeInspection,
  uploadInspectionPhoto,
  type VehicleInspection,
  type InspectionPhoto,
} from '../services/inspectionService';
import { startGPSTracking, stopGPSTracking } from '../services/gpsTrackingService';
import { useInspectionPersistence } from '../hooks/useInspectionPersistence';

const { width, height } = Dimensions.get('window');

interface PhotoStep {
  type: InspectionPhoto['photo_type'];
  label: string;
  instruction: string;
  photo: InspectionPhoto | null;
}

interface Props {
  route: {
    params: {
      missionId: string;
      inspectionType: 'departure' | 'arrival';
      onComplete?: (inspectionId: string) => void;
    };
  };
  navigation: any;
}

export default function InspectionScreen({ route, navigation }: Props) {
  const { missionId, inspectionType, onComplete } = route.params;

  const [inspection, setInspection] = useState<VehicleInspection | null>(null);
  const [currentStep, setCurrentStep] = useState(0);
  const [showDetailsForm, setShowDetailsForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [fuelLevel, setFuelLevel] = useState(50);
  const [mileage, setMileage] = useState('');
  const [condition, setCondition] = useState('good');
  const [notes, setNotes] = useState('');

  const [photoSteps, setPhotoSteps] = useState<PhotoStep[]>([
    {
      type: 'front',
      label: 'Vue avant',
      instruction: 'Positionnez le véhicule de face, centré dans le cadre',
      photo: null,
    },
    {
      type: 'back',
      label: 'Vue arrière',
      instruction: 'Positionnez le véhicule de dos, centré dans le cadre',
      photo: null,
    },
    {
      type: 'left_side',
      label: 'Côté gauche',
      instruction: 'Photographiez le côté gauche du véhicule en entier',
      photo: null,
    },
    {
      type: 'right_side',
      label: 'Côté droit',
      instruction: 'Photographiez le côté droit du véhicule en entier',
      photo: null,
    },
    {
      type: 'interior',
      label: 'Intérieur',
      instruction: "Photographiez l'habitacle et les sièges",
      photo: null,
    },
    {
      type: 'dashboard',
      label: 'Tableau de bord',
      instruction: 'Photographiez le compteur et le kilométrage clairement visible',
      photo: null,
    },
  ]);

  const inspectionState = {
    currentStep,
    fuelLevel,
    mileage,
    condition,
    notes,
  };

  const { saveState, loadState, clearState } = useInspectionPersistence(
    missionId,
    inspectionType,
    inspectionState
  );

  useEffect(() => {
    initInspection();
  }, []);

  const initInspection = async () => {
    setLoading(true);
    try {
      const savedState = await loadState();
      if (savedState) {
        Alert.alert(
          'Inspection en cours',
          'Une inspection en cours a été trouvée. Voulez-vous la reprendre ?',
          [
            {
              text: 'Non, recommencer',
              style: 'destructive',
              onPress: async () => {
                await clearState();
                await startNewInspection();
              },
            },
            {
              text: 'Oui, reprendre',
              onPress: async () => {
                setCurrentStep(savedState.currentStep || 0);
                setFuelLevel(savedState.fuelLevel || 50);
                setMileage(savedState.mileage || '');
                setCondition(savedState.condition || 'good');
                setNotes(savedState.notes || '');
                await startNewInspection();
              },
            },
          ]
        );
      } else {
        await startNewInspection();
      }
    } catch (error) {
      console.error('Init error:', error);
      Alert.alert('Erreur', "Erreur lors de l'initialisation");
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  };

  const startNewInspection = async () => {
    try {
      const location = await Location.getCurrentPositionAsync({});
      const address = await Location.reverseGeocodeAsync({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      });

      const newInspection = await startInspection(missionId, inspectionType, {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        address: address[0]
          ? `${address[0].street}, ${address[0].city}`
          : undefined,
      });

      if (newInspection) {
        setInspection(newInspection);
      } else {
        Alert.alert('Erreur', "Impossible de démarrer l'inspection");
        navigation.goBack();
      }
    } catch (error) {
      console.error('Start new inspection error:', error);
      throw error;
    }
  };

  const handleTakePhoto = async () => {
    if (!inspection) return;

    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission requise', "L'accès à la caméra est nécessaire");
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      allowsEditing: false,
    });

    if (!result.canceled && result.assets[0]) {
      setUploading(true);
      try {
        const location = await Location.getCurrentPositionAsync({});
        const photo = await uploadInspectionPhoto(
          inspection.id,
          result.assets[0].uri,
          photoSteps[currentStep].type,
          undefined,
          {
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
          }
        );

        if (photo) {
          const newSteps = [...photoSteps];
          newSteps[currentStep] = {
            ...newSteps[currentStep],
            photo,
          };
          setPhotoSteps(newSteps);
        } else {
          Alert.alert('Erreur', "Échec de l'upload");
        }
      } catch (error) {
        console.error('Upload error:', error);
        Alert.alert('Erreur', "Erreur lors de l'upload");
      } finally {
        setUploading(false);
      }
    }
  };

  const handleRetakePhoto = () => {
    const newSteps = [...photoSteps];
    newSteps[currentStep] = {
      ...newSteps[currentStep],
      photo: null,
    };
    setPhotoSteps(newSteps);
  };

  const handleNextStep = () => {
    if (currentStep < photoSteps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      setShowDetailsForm(true);
    }
  };

  const handlePreviousStep = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleComplete = async () => {
    if (!inspection) return;

    const photosNotTaken = photoSteps.filter((p) => !p.photo).length;
    if (photosNotTaken > 0) {
      Alert.alert('Photos manquantes', `Il reste ${photosNotTaken} photo(s) à prendre`);
      return;
    }

    Alert.alert('Terminer l\'inspection', 'Voulez-vous terminer cette inspection ?', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Terminer',
        onPress: async () => {
          setLoading(true);
          try {
            const success = await completeInspection(inspection.id, {
              overall_condition: condition,
              fuel_level: fuelLevel,
              mileage_km: parseInt(mileage) || 0,
              notes,
            });

            if (success) {
              if (inspectionType === 'departure') {
                await startGPSTracking(missionId);
              } else if (inspectionType === 'arrival') {
                await stopGPSTracking(missionId);
              }

              await clearState();

              Alert.alert('Succès', 'Inspection terminée', [
                {
                  text: 'OK',
                  onPress: () => {
                    if (onComplete) {
                      onComplete(inspection.id);
                    }
                    navigation.goBack();
                  },
                },
              ]);
            } else {
              Alert.alert('Erreur', 'Échec de la finalisation');
            }
          } catch (error) {
            console.error('Complete error:', error);
            Alert.alert('Erreur', 'Erreur lors de la finalisation');
          } finally {
            setLoading(false);
          }
        },
      },
    ]);
  };

  const getCompletedPhotosCount = () => {
    return photoSteps.filter((p) => p.photo !== null).length;
  };

  const currentPhoto = photoSteps[currentStep];

  if (loading && !inspection) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#14b8a6" />
          <Text style={styles.loadingText}>Initialisation...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (showDetailsForm) {
    return (
      <SafeAreaView style={styles.container}>
        <LinearGradient colors={['#14b8a6', '#0d9488']} style={styles.header}>
          <TouchableOpacity
            onPress={() => setShowDetailsForm(false)}
            style={styles.backButton}
          >
            <Feather name="arrow-left" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Détails du véhicule</Text>
          <View style={{ width: 40 }} />
        </LinearGradient>

        <ScrollView style={styles.content}>
          <View style={styles.formSection}>
            <Text style={styles.sectionTitle}>Informations complémentaires</Text>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Niveau de carburant (%)</Text>
              <View style={styles.sliderContainer}>
                <Text style={styles.sliderValue}>{fuelLevel}%</Text>
              </View>
              <View style={styles.sliderButtons}>
                {[0, 25, 50, 75, 100].map((value) => (
                  <TouchableOpacity
                    key={value}
                    style={[
                      styles.sliderButton,
                      fuelLevel === value && styles.sliderButtonActive,
                    ]}
                    onPress={() => setFuelLevel(value)}
                  >
                    <Text
                      style={[
                        styles.sliderButtonText,
                        fuelLevel === value && styles.sliderButtonTextActive,
                      ]}
                    >
                      {value}%
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Kilométrage</Text>
              <TextInput
                style={styles.input}
                value={mileage}
                onChangeText={setMileage}
                keyboardType="numeric"
                placeholder="0"
                placeholderTextColor="#64748b"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>État général</Text>
              <View style={styles.conditionButtons}>
                {[
                  { value: 'excellent', label: 'Excellent', color: '#10b981' },
                  { value: 'good', label: 'Bon', color: '#14b8a6' },
                  { value: 'fair', label: 'Moyen', color: '#f59e0b' },
                  { value: 'poor', label: 'Mauvais', color: '#ef4444' },
                ].map((item) => (
                  <TouchableOpacity
                    key={item.value}
                    style={[
                      styles.conditionButton,
                      condition === item.value && {
                        backgroundColor: item.color + '20',
                        borderColor: item.color,
                      },
                    ]}
                    onPress={() => setCondition(item.value)}
                  >
                    <Text
                      style={[
                        styles.conditionButtonText,
                        condition === item.value && { color: item.color },
                      ]}
                    >
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Notes</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={notes}
                onChangeText={setNotes}
                multiline
                numberOfLines={4}
                placeholder="Observations particulières..."
                placeholderTextColor="#64748b"
              />
            </View>
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <TouchableOpacity
            style={styles.completeButton}
            onPress={handleComplete}
            disabled={loading}
          >
            <LinearGradient
              colors={['#14b8a6', '#0d9488']}
              style={styles.gradientButton}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <Feather name="check-circle" size={20} color="#fff" />
                  <Text style={styles.completeButtonText}>Terminer l'inspection</Text>
                </>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient colors={['#14b8a6', '#0d9488']} style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Feather name="x" size={24} color="#fff" />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerSubtitle}>
            Photo {currentStep + 1} sur {photoSteps.length}
          </Text>
          <Text style={styles.headerProgress}>
            {getCompletedPhotosCount()}/{photoSteps.length} terminées
          </Text>
        </View>
        <View style={{ width: 40 }} />
      </LinearGradient>

      <View style={styles.progressBar}>
        <View
          style={[
            styles.progressFill,
            {
              width: `${(getCompletedPhotosCount() / photoSteps.length) * 100}%`,
            },
          ]}
        />
      </View>

      <View style={styles.content}>
        <View style={styles.instructionContainer}>
          <Text style={styles.photoTitle}>{currentPhoto.label}</Text>
          <Text style={styles.photoInstruction}>{currentPhoto.instruction}</Text>
        </View>

        <View style={styles.cameraContainer}>
          {!currentPhoto.photo ? (
            <View style={styles.cameraPlaceholder}>
              <View style={styles.cameraIconContainer}>
                <Feather name="camera" size={80} color="#14b8a6" />
              </View>
              <Text style={styles.cameraText}>Positionnez le véhicule dans le cadre</Text>
              <Text style={styles.cameraSubtext}>
                Assurez-vous que l'éclairage est suffisant
              </Text>
              <TouchableOpacity
                onPress={handleTakePhoto}
                disabled={uploading}
                style={styles.captureButton}
              >
                <LinearGradient
                  colors={['#14b8a6', '#0d9488']}
                  style={styles.captureButtonGradient}
                >
                  {uploading ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <>
                      <Feather name="camera" size={24} color="#fff" />
                      <Text style={styles.captureButtonText}>Prendre la photo</Text>
                    </>
                  )}
                </LinearGradient>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.photoPreview}>
              <Image
                source={{ uri: currentPhoto.photo.photo_url }}
                style={styles.previewImage}
              />
              <View style={styles.checkBadge}>
                <Feather name="check" size={24} color="#fff" />
              </View>
              <View style={styles.photoActions}>
                <TouchableOpacity
                  style={styles.retakeButton}
                  onPress={handleRetakePhoto}
                >
                  <Text style={styles.retakeButtonText}>Reprendre</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.nextButton} onPress={handleNextStep}>
                  <LinearGradient
                    colors={['#14b8a6', '#0d9488']}
                    style={styles.nextButtonGradient}
                  >
                    <Text style={styles.nextButtonText}>
                      {currentStep === photoSteps.length - 1 ? 'Continuer' : 'Photo suivante'}
                    </Text>
                    <Feather name="arrow-right" size={20} color="#fff" />
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>

        {currentStep > 0 && !currentPhoto.photo && (
          <TouchableOpacity style={styles.previousButton} onPress={handlePreviousStep}>
            <Feather name="arrow-left" size={20} color="#64748b" />
            <Text style={styles.previousButtonText}>Photo précédente</Text>
          </TouchableOpacity>
        )}

        <View style={styles.thumbnails}>
          {photoSteps.map((step, index) => (
            <TouchableOpacity
              key={step.type}
              style={[
                styles.thumbnail,
                index === currentStep && styles.thumbnailActive,
                step.photo && styles.thumbnailCompleted,
              ]}
              onPress={() => setCurrentStep(index)}
            >
              {step.photo ? (
                <Feather name="check" size={16} color="#10b981" />
              ) : (
                <Text style={styles.thumbnailText}>{index + 1}</Text>
              )}
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#fff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerCenter: {
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.9)',
  },
  headerProgress: {
    fontSize: 14,
    fontWeight: '700',
    color: '#fff',
    marginTop: 2,
  },
  progressBar: {
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  progressFill: {
    height: 4,
    backgroundColor: '#fff',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  instructionContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  photoTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 8,
  },
  photoInstruction: {
    fontSize: 16,
    color: '#cbd5e1',
    textAlign: 'center',
  },
  cameraContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  cameraPlaceholder: {
    aspectRatio: 4 / 3,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    borderRadius: 16,
    borderWidth: 3,
    borderStyle: 'dashed',
    borderColor: '#14b8a6',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  cameraIconContainer: {
    marginBottom: 24,
  },
  cameraText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 8,
    textAlign: 'center',
  },
  cameraSubtext: {
    fontSize: 14,
    color: '#94a3b8',
    marginBottom: 24,
    textAlign: 'center',
  },
  captureButton: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  captureButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 16,
    paddingHorizontal: 32,
  },
  captureButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
  },
  photoPreview: {
    position: 'relative',
  },
  previewImage: {
    width: '100%',
    aspectRatio: 4 / 3,
    borderRadius: 16,
  },
  checkBadge: {
    position: 'absolute',
    top: 16,
    right: 16,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#10b981',
    justifyContent: 'center',
    alignItems: 'center',
  },
  photoActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  retakeButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    backgroundColor: '#334155',
    alignItems: 'center',
  },
  retakeButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  nextButton: {
    flex: 1,
    borderRadius: 12,
    overflow: 'hidden',
  },
  nextButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
  },
  nextButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  previousButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    borderRadius: 12,
    backgroundColor: 'rgba(51, 65, 85, 0.5)',
    marginTop: 12,
  },
  previousButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#94a3b8',
  },
  thumbnails: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 24,
  },
  thumbnail: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#334155',
    backgroundColor: 'rgba(51, 65, 85, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  thumbnailActive: {
    borderColor: '#14b8a6',
    backgroundColor: 'rgba(20, 184, 166, 0.2)',
  },
  thumbnailCompleted: {
    borderColor: '#10b981',
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
  },
  thumbnailText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#fff',
  },
  formSection: {
    padding: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 16,
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 24,
  },
  inputGroup: {
    marginBottom: 24,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#cbd5e1',
    marginBottom: 12,
  },
  sliderContainer: {
    alignItems: 'center',
    marginBottom: 12,
  },
  sliderValue: {
    fontSize: 32,
    fontWeight: '700',
    color: '#14b8a6',
  },
  sliderButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  sliderButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: 'rgba(51, 65, 85, 0.5)',
    borderWidth: 2,
    borderColor: '#334155',
    alignItems: 'center',
  },
  sliderButtonActive: {
    backgroundColor: 'rgba(20, 184, 166, 0.2)',
    borderColor: '#14b8a6',
  },
  sliderButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#94a3b8',
  },
  sliderButtonTextActive: {
    color: '#14b8a6',
  },
  input: {
    backgroundColor: 'rgba(51, 65, 85, 0.5)',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#fff',
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  conditionButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  conditionButton: {
    flex: 1,
    minWidth: '45%',
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#334155',
    backgroundColor: 'rgba(51, 65, 85, 0.5)',
    alignItems: 'center',
  },
  conditionButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#94a3b8',
  },
  footer: {
    padding: 20,
    backgroundColor: '#0f172a',
    borderTopWidth: 1,
    borderTopColor: '#334155',
  },
  completeButton: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  gradientButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingVertical: 16,
  },
  completeButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
  },
});
