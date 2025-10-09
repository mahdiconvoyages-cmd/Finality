import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Image,
  Alert,
  TextInput,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import {
  startInspection,
  completeInspection,
  uploadInspectionPhoto,
  getInspectionPhotos,
  addDamage,
  type VehicleInspection,
  type InspectionPhoto,
} from '../services/inspectionService';

const { width } = Dimensions.get('window');

interface Props {
  route: {
    params: {
      missionId: string;
      inspectionType: 'departure' | 'arrival';
      onComplete: (inspectionId: string) => void;
    };
  };
  navigation: any;
}

export default function InspectionScreen({ route, navigation }: Props) {
  const { missionId, inspectionType, onComplete } = route.params;

  const [inspection, setInspection] = useState<VehicleInspection | null>(null);
  const [photos, setPhotos] = useState<InspectionPhoto[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [fuelLevel, setFuelLevel] = useState('50');
  const [mileage, setMileage] = useState('');
  const [condition, setCondition] = useState('good');
  const [notes, setNotes] = useState('');

  const photoTypes: Array<{ type: InspectionPhoto['photo_type']; label: string; icon: string }> = [
    { type: 'front', label: 'Avant', icon: 'car-side' },
    { type: 'back', label: 'Arrière', icon: 'car-side' },
    { type: 'left_side', label: 'Côté gauche', icon: 'car-side' },
    { type: 'right_side', label: 'Côté droit', icon: 'car-side' },
    { type: 'interior', label: 'Intérieur', icon: 'car-seat' },
    { type: 'dashboard', label: 'Tableau de bord', icon: 'speedometer' },
  ];

  useEffect(() => {
    initInspection();
  }, []);

  const initInspection = async () => {
    setLoading(true);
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
        Alert.alert('Erreur', 'Impossible de démarrer l\'inspection');
        navigation.goBack();
      }
    } catch (error) {
      console.error('Init error:', error);
      Alert.alert('Erreur', 'Erreur lors de l\'initialisation');
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  };

  const handleTakePhoto = async (photoType: InspectionPhoto['photo_type']) => {
    if (!inspection) return;

    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission requise', 'L\'accès à la caméra est nécessaire');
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
          photoType,
          undefined,
          {
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
          }
        );

        if (photo) {
          setPhotos([...photos, photo]);
          Alert.alert('Succès', 'Photo ajoutée');
        } else {
          Alert.alert('Erreur', 'Échec de l\'upload');
        }
      } catch (error) {
        console.error('Upload error:', error);
        Alert.alert('Erreur', 'Erreur lors de l\'upload');
      } finally {
        setUploading(false);
      }
    }
  };

  const handleAddDamage = () => {
    if (!inspection) return;

    Alert.prompt(
      'Ajouter un dommage',
      'Décrivez le dommage',
      async (description) => {
        if (description) {
          const success = await addDamage(inspection.id, {
            type: 'scratch',
            description,
            severity: 'minor',
            location: 'body',
          });

          if (success) {
            Alert.alert('Succès', 'Dommage ajouté');
          }
        }
      }
    );
  };

  const handleComplete = async () => {
    if (!inspection) return;

    if (photos.length < 4) {
      Alert.alert(
        'Photos manquantes',
        'Veuillez prendre au moins 4 photos (avant, arrière, côtés)'
      );
      return;
    }

    Alert.alert(
      'Terminer l\'inspection',
      'Voulez-vous terminer cette inspection ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Terminer',
          onPress: async () => {
            setLoading(true);
            try {
              const success = await completeInspection(inspection.id, {
                overall_condition: condition,
                fuel_level: parseInt(fuelLevel) || 50,
                mileage_km: parseInt(mileage) || 0,
                notes,
              });

              if (success) {
                Alert.alert('Succès', 'Inspection terminée', [
                  {
                    text: 'OK',
                    onPress: () => {
                      onComplete(inspection.id);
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
      ]
    );
  };

  const getPhotoCountForType = (type: InspectionPhoto['photo_type']) => {
    return photos.filter((p) => p.photo_type === type).length;
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#14b8a6" />
          <Text style={styles.loadingText}>Chargement...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient colors={['#0f172a', '#1e293b']} style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Feather name="arrow-left" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          Inspection {inspectionType === 'departure' ? 'Départ' : 'Arrivée'}
        </Text>
        <View style={{ width: 40 }} />
      </LinearGradient>

      <ScrollView style={styles.content}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Photos du véhicule</Text>
          <Text style={styles.sectionSubtitle}>
            Prenez des photos de tous les côtés du véhicule
          </Text>

          <View style={styles.photoGrid}>
            {photoTypes.map((item) => {
              const count = getPhotoCountForType(item.type);
              return (
                <TouchableOpacity
                  key={item.type}
                  style={styles.photoCard}
                  onPress={() => handleTakePhoto(item.type)}
                  disabled={uploading}
                >
                  <MaterialCommunityIcons
                    name={item.icon as any}
                    size={32}
                    color={count > 0 ? '#14b8a6' : '#94a3b8'}
                  />
                  <Text style={styles.photoLabel}>{item.label}</Text>
                  {count > 0 && (
                    <View style={styles.photoBadge}>
                      <Text style={styles.photoBadgeText}>{count}</Text>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>

          {uploading && (
            <View style={styles.uploadingContainer}>
              <ActivityIndicator size="small" color="#14b8a6" />
              <Text style={styles.uploadingText}>Upload en cours...</Text>
            </View>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Détails du véhicule</Text>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Niveau de carburant (%)</Text>
            <TextInput
              style={styles.input}
              value={fuelLevel}
              onChangeText={setFuelLevel}
              keyboardType="numeric"
              placeholder="50"
              placeholderTextColor="#64748b"
            />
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

        <TouchableOpacity style={styles.damageButton} onPress={handleAddDamage}>
          <Feather name="alert-triangle" size={20} color="#f59e0b" />
          <Text style={styles.damageButtonText}>Signaler un dommage</Text>
        </TouchableOpacity>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.completeButton, loading && styles.disabledButton]}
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

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#64748b',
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
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
  },
  content: {
    flex: 1,
  },
  section: {
    padding: 20,
    backgroundColor: '#fff',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#64748b',
    marginBottom: 16,
  },
  photoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  photoCard: {
    width: (width - 64) / 3,
    aspectRatio: 1,
    backgroundColor: '#f1f5f9',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#e2e8f0',
    position: 'relative',
  },
  photoLabel: {
    fontSize: 12,
    color: '#475569',
    marginTop: 8,
    textAlign: 'center',
  },
  photoBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#14b8a6',
    borderRadius: 12,
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  photoBadgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
  uploadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 16,
    padding: 12,
    backgroundColor: '#ecfdf5',
    borderRadius: 8,
  },
  uploadingText: {
    color: '#14b8a6',
    fontSize: 14,
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#0f172a',
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  conditionButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  conditionButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#e2e8f0',
    backgroundColor: '#f8fafc',
    alignItems: 'center',
  },
  conditionButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748b',
  },
  damageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 16,
    marginHorizontal: 20,
    marginBottom: 20,
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#f59e0b',
  },
  damageButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#f59e0b',
  },
  footer: {
    padding: 20,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
  },
  completeButton: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  disabledButton: {
    opacity: 0.5,
  },
  gradientButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
  },
  completeButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
  },
});
