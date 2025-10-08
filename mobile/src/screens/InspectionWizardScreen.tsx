import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  StatusBar,
  TextInput,
  Alert,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Signature from 'react-native-signature-canvas';
import * as ImagePicker from 'expo-image-picker';
import DocumentScanner from 'react-native-document-scanner-plugin';
import { pushOrQueueInspection } from '../services/inspections';
import { updateMissionStatus } from '../services/missions';

const { width } = Dimensions.get('window');

interface CheckItem {
  id: string;
  label: string;
  icon: string;
  checked: boolean;
  photos: string[];
  notes: string;
}

export default function InspectionWizardScreen({ route, navigation }: any) {
  const { missionId, type, destinationAddress, vehicle, reference } = route.params || {}; // type: 'departure' | 'arrival'
  const [currentStep, setCurrentStep] = useState(0);
  const [km, setKm] = useState<string>('');
  const [keysCount, setKeysCount] = useState<number>(1);
  const [fuel, setFuel] = useState<number>(50);
  const [guidedPhotoIndex, setGuidedPhotoIndex] = useState<number>(0);
  const guidedPhotos = [
    { key: 'avant', label: 'Avant' },
    { key: 'arriere', label: 'Arrière' },
    { key: 'gauche', label: 'Côté gauche' },
    { key: 'droite', label: 'Côté droit' },
    { key: 'tableau', label: 'Tableau de bord' },
  ];
  const [photos, setPhotos] = useState<Record<string, string | null>>({
    avant: null,
    arriere: null,
    gauche: null,
    droite: null,
    tableau: null,
  });
  const [signature, setSignature] = useState<string | null>(null);
  const [arrivalDocUri, setArrivalDocUri] = useState<string | null>(null);
  const sigRef = useRef<any>(null);

  // Steps strictement séquentiels - uniquement ce qui est demandé
  const steps = type === 'departure'
    ? [
        { id: 'km', title: 'Kilométrage', icon: 'speedometer' },
        { id: 'keys', title: 'Clés', icon: 'key-variant' },
        { id: 'fuel', title: 'Carburant', icon: 'gas-station' },
        { id: 'photos', title: 'Photos guidées', icon: 'camera' },
        { id: 'sign', title: 'Signature', icon: 'signature' },
      ]
    : [
        { id: 'km', title: 'Kilométrage', icon: 'speedometer' },
        { id: 'fuel', title: 'Carburant', icon: 'gas-station' },
        { id: 'doc', title: 'Document/Photo (optionnel)', icon: 'file-document' },
        { id: 'sign', title: 'Signature', icon: 'signature' },
      ];

  const takeGuidedPhoto = async () => {
    const current = guidedPhotos[guidedPhotoIndex];
    if (!current) return;
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (perm.status !== 'granted') {
      Alert.alert('Permission', "Autorisez l'accès à la caméra pour prendre une photo.");
      return;
    }
    const res = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      allowsEditing: false,
    });
    if (res.canceled) return;
    const uri = res.assets?.[0]?.uri;
    if (!uri) return;
    setPhotos(prev => ({ ...prev, [current.key]: uri }));
    if (guidedPhotoIndex < guidedPhotos.length - 1) {
      setGuidedPhotoIndex(i => i + 1);
    }
  };

  const captureArrivalDocPhoto = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (perm.status !== 'granted') {
      Alert.alert('Permission', "Autorisez l'accès à la caméra pour prendre une photo.");
      return;
    }
    const res = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      allowsEditing: false,
    });
    if (res.canceled) return;
    const uri = res.assets?.[0]?.uri;
    if (uri) setArrivalDocUri(uri);
  };

  const scanArrivalDocument = async () => {
    try {
      const { scannedImages } = await DocumentScanner.scanDocument();
      if (scannedImages && scannedImages.length > 0) {
        setArrivalDocUri(scannedImages[0]);
      }
    } catch (e) {
      Alert.alert('Scanner', 'Erreur lors du scan du document');
    }
  };

  const handleValidateAndNavigate = async () => {
    // Sauvegarder les données minimales d'inspection
    const payload = {
      missionId: String(missionId || ''),
      type: (type as 'departure' | 'arrival') || 'departure',
      km,
      keysCount,
      fuel,
      photos,
      signature,
      arrivalDocUri,
      reference,
    } as any;
    try {
      await pushOrQueueInspection(payload);
    } catch {}

    if (type === 'departure') {
      // Mettre la mission en cours
      try { await updateMissionStatus(String(missionId), 'in_progress'); } catch {}
      if (destinationAddress) {
        navigation.replace('InAppNavigation', {
          title: `Mission #${reference || missionId}`,
          reference,
          missionId,
          destination: destinationAddress,
        });
      } else {
        Alert.alert('Navigation', "Adresse d'arrivée manquante");
        navigation.goBack();
      }
    } else {
      // Clôturer la mission
      try { await updateMissionStatus(String(missionId), 'completed'); } catch {}
      Alert.alert('Arrivée', 'Inspection d\'arrivée validée. Mission clôturée.');
      navigation.popToTop();
    }
  };

  const progress = ((currentStep + 1) / steps.length) * 100;

  const handleNext = () => {
    // validations légères par étape
    const stepId = (steps[currentStep] as any)?.id;
    if (stepId === 'km' && (!km || km.trim().length === 0)) {
      Alert.alert('Kilométrage', 'Veuillez saisir le kilométrage.');
      return;
    }
    if (stepId === 'photos' && guidedPhotoIndex < guidedPhotos.length - 1) {
      Alert.alert('Photos', 'Veuillez capturer toutes les photos demandées.');
      return;
    }
    setCurrentStep((prev) => prev + 1);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor="#0b1220" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Feather name="arrow-left" size={24} color="white" />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>
            {type === 'departure' ? 'État des lieux départ' : 'État des lieux arrivée'}
          </Text>
          <Text style={styles.headerSubtitle}>Mission #{missionId}</Text>
        </View>
        <View style={styles.headerRight} />
      </View>

      {/* Progress Bar */}
      <View style={styles.progressContainer}>
        <View style={styles.progressBar}>
          <LinearGradient
            colors={['#3b82f6', '#8b5cf6'] as any}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[styles.progressFill, { width: `${progress}%` }]}
          />
        </View>
        <Text style={styles.progressText}>
          Étape {currentStep + 1} sur {steps.length}
        </Text>
      </View>

      {/* Steps Indicators */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.stepsScroll}>
        {steps.map((step, index) => (
          <View key={index} style={[styles.stepItem, currentStep === index && styles.stepItemActive]}>
            <View style={[styles.stepIcon, currentStep === index && styles.stepIconActive]}>
              <MaterialCommunityIcons name={step.icon as any} size={20} color={currentStep === index ? '#3b82f6' : '#64748b'} />
            </View>
            <Text style={[styles.stepText, currentStep === index && styles.stepTextActive]}>{step.title}</Text>
          </View>
        ))}
      </ScrollView>

      {/* Content - uniquement les étapes demandées */}
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Kilométrage */}
        {steps[currentStep]?.id === 'km' && (
          <View style={styles.stepContent}>
            <Text style={styles.sectionTitle}>Kilométrage du véhicule</Text>
            <Text style={styles.sectionDescription}>Entrez le kilométrage actuel affiché au compteur.</Text>
            <View style={styles.formRow}> 
              <MaterialCommunityIcons name="counter" size={22} color="#64748b" />
              <TextInput
                style={styles.textInput}
                keyboardType="numeric"
                placeholder="Ex: 58 320"
                placeholderTextColor="#64748b"
                value={km}
                onChangeText={setKm}
              />
              <Text style={styles.unitText}>km</Text>
            </View>
          </View>
        )}

        {/* Nombre de clés (départ uniquement) */}
        {steps[currentStep]?.id === 'keys' && (
          <View style={styles.stepContent}>
            <Text style={styles.sectionTitle}>Nombre de clés remises</Text>
            <Text style={styles.sectionDescription}>Indiquez le nombre de clés remis par le client.</Text>
            <View style={[styles.counterRow]}> 
              <TouchableOpacity onPress={() => setKeysCount(c => Math.max(0, c - 1))} style={styles.counterBtn}><Feather name="minus" size={20} color="#e5e7eb"/></TouchableOpacity>
              <Text style={styles.counterValue}>{keysCount}</Text>
              <TouchableOpacity onPress={() => setKeysCount(c => c + 1)} style={styles.counterBtn}><Feather name="plus" size={20} color="#e5e7eb"/></TouchableOpacity>
            </View>
          </View>
        )}

        {/* Carburant */}
        {steps[currentStep]?.id === 'fuel' && (
          <View style={styles.stepContent}>
            <Text style={styles.sectionTitle}>Niveau de carburant</Text>
            <Text style={styles.sectionDescription}>Déplacez la barre pour indiquer le pourcentage de carburant.</Text>
            <View style={styles.fuelBarContainer}>
              <View style={styles.fuelBarBg}>
                <LinearGradient colors={['#ef4444','#f59e0b','#10b981'] as any} style={[styles.fuelFill,{ width: `${fuel}%` }]} />
              </View>
              <Text style={styles.fuelText}>{fuel}%</Text>
            </View>
            <View style={styles.fuelButtonsRow}>
              {[0,10,25,50,75,100].map(v => (
                <TouchableOpacity key={v} onPress={() => setFuel(v)} style={[styles.fuelPreset, fuel===v && styles.fuelPresetActive]}>
                  <Text style={[styles.fuelPresetText, fuel===v && styles.fuelPresetTextActive]}>{v}%</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* Photos guidées (départ uniquement) */}
        {steps[currentStep]?.id === 'photos' && (
          <View style={styles.stepContent}>
            <Text style={styles.sectionTitle}>Photos guidées</Text>
            <Text style={styles.sectionDescription}>Prenez une photo pour chaque angle demandé, une par une.</Text>
            {/* Thumbnails grid */}
            <View style={[styles.photoGrid, { marginBottom: 16 }]}>
              {guidedPhotos.map((p) => (
                <TouchableOpacity
                  key={p.key}
                  onPress={() => setGuidedPhotoIndex(guidedPhotos.findIndex(g => g.key === p.key))}
                  style={[styles.photoCard, { borderWidth: 1, borderColor: '#334155', borderRadius: 12, overflow: 'hidden' }]}
                >
                  {photos[p.key] ? (
                    <Image source={{ uri: photos[p.key] as string }} style={{ flex: 1 }} resizeMode="cover" />
                  ) : (
                    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0f172a' }}>
                      <Feather name="image" size={28} color="#334155" />
                      <Text style={{ color: '#94a3b8', marginTop: 8, fontSize: 12 }}>{p.label}</Text>
                    </View>
                  )}
                </TouchableOpacity>
              ))}
            </View>
            <View style={styles.guidedPhotoCard}>
              <Text style={styles.guidedPhotoLabel}>{guidedPhotos[guidedPhotoIndex]?.label}</Text>
              <TouchableOpacity onPress={takeGuidedPhoto} style={styles.captureBtn}>
                <Feather name="camera" size={24} color="#fff" />
                <Text style={styles.captureText}>Prendre la photo</Text>
              </TouchableOpacity>
              <Text style={styles.stepProgressText}>{guidedPhotoIndex+1}/{guidedPhotos.length}</Text>
            </View>
          </View>
        )}

        {/* Document/Photo optionnel (arrivée uniquement) */}
        {steps[currentStep]?.id === 'doc' && (
          <View style={styles.stepContent}>
            <Text style={styles.sectionTitle}>Document/Photo (optionnel)</Text>
            <Text style={styles.sectionDescription}>Ajoutez une photo ou un document si nécessaire, sinon passez à l'étape suivante.</Text>
            <View style={styles.guidedPhotoCard}>
              {arrivalDocUri ? (
                <>
                  {arrivalDocUri.endsWith('.pdf') ? (
                    <Text style={{ color: '#10b981', fontWeight: '700' }}>PDF ajouté</Text>
                  ) : (
                    <Image source={{ uri: arrivalDocUri }} style={{ width: '100%', height: 200, borderRadius: 12 }} resizeMode="cover" />
                  )}
                </>
              ) : (
                <Text style={{ color: '#94a3b8' }}>Aucune pièce jointe</Text>
              )}
              <View style={{ height: 12 }} />
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <TouchableOpacity onPress={captureArrivalDocPhoto} style={styles.captureBtn}>
                  <Feather name="camera" size={20} color="#fff" />
                  <Text style={styles.captureText}>Prendre une photo</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={scanArrivalDocument} style={[styles.captureBtn, { backgroundColor: '#8b5cf6' }]}>
                  <Feather name="file" size={20} color="#fff" />
                  <Text style={styles.captureText}>Scanner un doc</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}

        {/* Signature */}
        {steps[currentStep]?.id === 'sign' && (
          <View style={styles.stepContent}>
            <Text style={styles.sectionTitle}>Signature</Text>
            <Text style={styles.sectionDescription}>
              Signez pour confirmer l'état des lieux
            </Text>

            <View style={styles.signatureCard}>
              <View style={styles.signatureArea}>
                <Signature
                  ref={sigRef}
                  onOK={(sig) => setSignature(sig)}
                  onEmpty={() => Alert.alert('Signature', 'La signature est vide')}
                  descriptionText="Signez dans la zone ci-dessous"
                  clearText="Effacer"
                  confirmText="Valider"
                  webStyle={'.m-signature-pad--footer {display: none; margin: 0px;} .m-signature-pad {box-shadow: none; border: none;}'}
                  backgroundColor="#0f172a"
                  penColor="#ffffff"
                  autoClear={false}
                />
              </View>
              {!signature && (
                <Text style={styles.signatureText}>Apposez la signature, puis appuyez sur Valider.</Text>
              )}
              <View style={{ flexDirection: 'row', gap: 12, marginTop: 12, justifyContent: 'center' }}>
                <TouchableOpacity onPress={() => sigRef.current?.clearSignature()} style={[styles.captureBtn, { backgroundColor: '#334155' }]}>
                  <Feather name="x-circle" size={18} color="#fff" />
                  <Text style={styles.captureText}>Effacer</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => sigRef.current?.readSignature()} style={styles.captureBtn}>
                  <Feather name="check-circle" size={18} color="#fff" />
                  <Text style={styles.captureText}>Valider</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.validationCard}>
              <MaterialCommunityIcons name="shield-check" size={32} color="#10b981" />
              <Text style={styles.validationText}>
                En signant, vous confirmez que l'inspection a été effectuée conformément aux
                standards et que toutes les informations sont exactes.
              </Text>
            </View>
          </View>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Footer Navigation */}
      <View style={styles.footer}>
        {currentStep > 0 && (
          <TouchableOpacity
            style={styles.footerButton}
            onPress={() => setCurrentStep(prev => prev - 1)}
          >
            <Text style={styles.footerButtonTextSecondary}>Précédent</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={[styles.footerButton, styles.footerButtonPrimary]}
          onPress={() => {
            if (currentStep < steps.length - 1) {
              handleNext();
            } else {
              handleValidateAndNavigate();
            }
          }}
        >
          <LinearGradient
            colors={['#3b82f6', '#8b5cf6'] as any}
            style={styles.footerButtonGradient}
          >
            <Text style={styles.footerButtonText}>
              {currentStep === steps.length - 1 ? (type==='departure' ? 'Valider le départ & Naviguer' : 'Valider l\'arrivée') : 'Suivant'}
            </Text>
            <Feather name="arrow-right" size={20} color="white" />
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0b1220',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: 'white',
  },
  headerSubtitle: {
    fontSize: 13,
    color: '#64748b',
    marginTop: 2,
  },
  headerRight: {
    width: 40,
  },
  progressContainer: {
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  progressBar: {
    height: 6,
    backgroundColor: '#1e293b',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  progressText: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 8,
    textAlign: 'center',
  },
  stepsScroll: {
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  stepItem: {
    alignItems: 'center',
    marginRight: 20,
    paddingVertical: 8,
  },
  stepItemActive: {},
  stepIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#1e293b',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  stepIconActive: {
    backgroundColor: '#3b82f615',
  },
  stepText: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '600',
  },
  stepTextActive: {
    color: '#3b82f6',
  },
  content: {
    flex: 1,
  },
  stepContent: {
    padding: 20,
  },
  infoCard: {
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#334155',
  },
  infoIconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  infoTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: 'white',
    marginBottom: 12,
  },
  infoText: {
    fontSize: 14,
    color: '#94a3b8',
    textAlign: 'center',
    lineHeight: 20,
  },
  detailsCard: {
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#334155',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: 'white',
    marginBottom: 16,
  },
  sectionDescription: {
    fontSize: 14,
    color: '#94a3b8',
    marginBottom: 20,
    lineHeight: 20,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
  },
  detailLabel: {
    fontSize: 14,
    color: '#94a3b8',
    marginLeft: 12,
    flex: 1,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '600',
    color: 'white',
  },
  checklistHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  checklistTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: 'white',
  },
  checklistProgress: {
    alignItems: 'flex-end',
  },
  checklistProgressText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#3b82f6',
    marginBottom: 4,
  },
  miniProgressBar: {
    width: 60,
    height: 4,
    backgroundColor: '#1e293b',
    borderRadius: 2,
    overflow: 'hidden',
  },
  miniProgressFill: {
    height: '100%',
    backgroundColor: '#3b82f6',
  },
  checklistItem: {
    backgroundColor: '#1e293b',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#334155',
  },
  checklistItemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkbox: {
    marginRight: 12,
  },
  checkboxChecked: {
    width: 24,
    height: 24,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxUnchecked: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#334155',
  },
  checklistItemIcon: {
    marginRight: 12,
  },
  checklistItemLabel: {
    flex: 1,
    fontSize: 15,
    color: '#94a3b8',
    fontWeight: '500',
  },
  checklistItemLabelChecked: {
    color: 'white',
  },
  photoButton: {
    position: 'relative',
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: '#3b82f615',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#ef4444',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: 'white',
  },
  notesInput: {
    marginTop: 12,
    padding: 12,
    backgroundColor: '#0f172a',
    borderRadius: 8,
    color: 'white',
    fontSize: 14,
    minHeight: 60,
    borderWidth: 1,
    borderColor: '#334155',
  },
  photoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  photoCard: {
    width: (width - 52) / 2,
    aspectRatio: 1,
    borderRadius: 16,
    overflow: 'hidden',
  },
  photoCardGradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#334155',
    borderStyle: 'dashed',
  },
  photoCardLabel: {
    fontSize: 13,
    color: '#94a3b8',
    marginTop: 8,
    fontWeight: '600',
  },
  signatureCard: {
    marginBottom: 20,
  },
  signatureArea: {
    height: 200,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#334155',
    borderStyle: 'dashed',
  },
  signatureText: {
    fontSize: 14,
    color: '#64748b',
    marginTop: 12,
  },
  validationCard: {
    backgroundColor: '#10b98115',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    borderWidth: 1,
    borderColor: '#10b98130',
  },
  validationText: {
    flex: 1,
    fontSize: 13,
    color: '#94a3b8',
    lineHeight: 18,
  },
  footer: {
    flexDirection: 'row',
    padding: 20,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: '#1e293b',
    backgroundColor: '#0b1220',
  },
  footerButton: {
    flex: 1,
    height: 54,
    borderRadius: 12,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1e293b',
  },
  footerButtonPrimary: {
    backgroundColor: 'transparent',
  },
  footerButtonGradient: {
    flex: 1,
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  footerButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: 'white',
  },
  footerButtonTextSecondary: {
    fontSize: 16,
    fontWeight: '600',
    color: '#94a3b8',
  },
  // New styles for sequential steps
  formRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#0f172a',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  textInput: {
    flex: 1,
    color: 'white',
    fontSize: 16,
    paddingVertical: 6,
  },
  unitText: {
    color: '#94a3b8',
    fontWeight: '600',
  },
  counterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    paddingVertical: 8,
  },
  counterBtn: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#111827',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#334155',
  },
  counterValue: {
    minWidth: 56,
    textAlign: 'center',
    color: 'white',
    fontSize: 24,
    fontWeight: '800',
    backgroundColor: '#0f172a',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#334155',
  },
  fuelBarContainer: {
    marginTop: 4,
    marginBottom: 12,
  },
  fuelBarBg: {
    height: 16,
    backgroundColor: '#111827',
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#334155',
  },
  fuelFill: {
    height: '100%',
  },
  fuelText: {
    color: '#e5e7eb',
    fontWeight: '700',
    marginTop: 8,
    textAlign: 'right',
  },
  fuelButtonsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  fuelPreset: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#334155',
    backgroundColor: '#0f172a',
  },
  fuelPresetActive: {
    backgroundColor: '#3b82f615',
    borderColor: '#3b82f6',
  },
  fuelPresetText: {
    color: '#94a3b8',
    fontWeight: '600',
  },
  fuelPresetTextActive: {
    color: '#3b82f6',
    fontWeight: '700',
  },
  guidedPhotoCard: {
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#334155',
  },
  guidedPhotoLabel: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
  },
  captureBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#3b82f6',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
  },
  captureText: {
    color: 'white',
    fontWeight: '700',
  },
  stepProgressText: {
    marginTop: 12,
    color: '#94a3b8',
    fontWeight: '600',
  },
});
