import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Linking,
  Platform,
  ActivityIndicator,
  Modal,
  TextInput,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather, MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Location from 'expo-location';
import Mapbox from '@rnmapbox/maps';
import { getMapboxTokenSync } from '../config/mapbox';
import {
  startTrackingSession,
  pauseTrackingSession,
  resumeTrackingSession,
  completeTrackingSession,
  type GPSTrackingSession,
} from '../services/gpsTrackingService';
import { supabase } from '../lib/supabase';

Mapbox.setAccessToken(getMapboxTokenSync());

interface Alert {
  id: string;
  type: 'police' | 'accident' | 'hazard' | 'traffic' | 'speed_camera';
  latitude: number;
  longitude: number;
  description: string;
  reported_by: string;
  created_at: string;
  upvotes: number;
}

interface Props {
  route: {
    params: {
      missionId: string;
      departureInspectionId: string;
      destination: {
        latitude: number;
        longitude: number;
        address: string;
      };
      onComplete: (sessionId: string) => void;
    };
  };
  navigation: any;
}

export default function NavigationScreen({ route, navigation }: Props) {
  const { missionId, departureInspectionId, destination, onComplete } = route.params;

  const [session, setSession] = useState<GPSTrackingSession | null>(null);
  const [currentLocation, setCurrentLocation] = useState<Location.LocationObject | null>(null);
  const [loading, setLoading] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [distance, setDistance] = useState(0);
  const [eta, setEta] = useState(0);
  const [speed, setSpeed] = useState(0);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [showAlertModal, setShowAlertModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [newAlertType, setNewAlertType] = useState<Alert['type']>('police');
  const [newAlertDescription, setNewAlertDescription] = useState('');
  const [shareLink, setShareLink] = useState('');
  const [followMode, setFollowMode] = useState(true);
  const [mapZoom, setMapZoom] = useState(16);

  const cameraRef = useRef<Mapbox.Camera>(null);
  const locationInterval = useRef<NodeJS.Timeout | null>(null);
  const alertsInterval = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    initNavigation();
    loadNearbyAlerts();
    startAlertsRefresh();
    return () => {
      if (locationInterval.current) clearInterval(locationInterval.current);
      if (alertsInterval.current) clearInterval(alertsInterval.current);
    };
  }, []);

  const initNavigation = async () => {
    try {
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.BestForNavigation,
      });

      setCurrentLocation(location);

      const address = await Location.reverseGeocodeAsync({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      });

      const newSession = await startTrackingSession(
        missionId,
        departureInspectionId,
        {
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
          address: address[0]
            ? `${address[0].street}, ${address[0].city}`
            : undefined,
        }
      );

      if (newSession) {
        setSession(newSession);
        startLocationTracking();
        generateShareLink(newSession.id);
      } else {
        Alert.alert('Erreur', 'Impossible de démarrer le suivi GPS');
        navigation.goBack();
      }
    } catch (error) {
      console.error('Init error:', error);
      Alert.alert('Erreur', "Erreur lors de l'initialisation");
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  };

  const startLocationTracking = () => {
    locationInterval.current = setInterval(async () => {
      try {
        const location = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.BestForNavigation,
        });

        setCurrentLocation(location);
        setSpeed(location.coords.speed ? location.coords.speed * 3.6 : 0);
        updateDistanceAndETA(location);

        if (followMode && cameraRef.current) {
          cameraRef.current.setCamera({
            centerCoordinate: [
              location.coords.longitude,
              location.coords.latitude,
            ],
            zoomLevel: mapZoom,
            animationDuration: 300,
          });
        }
      } catch (error) {
        console.error('Location update error:', error);
      }
    }, 2000);
  };

  const startAlertsRefresh = () => {
    alertsInterval.current = setInterval(() => {
      loadNearbyAlerts();
    }, 30000);
  };

  const loadNearbyAlerts = async () => {
    if (!currentLocation) return;

    try {
      const { data } = await supabase
        .from('navigation_alerts')
        .select('*')
        .gte('created_at', new Date(Date.now() - 3600000).toISOString())
        .order('created_at', { ascending: false });

      if (data) {
        const nearbyAlerts = data.filter((alert: any) => {
          const dist = calculateDistance(
            currentLocation.coords.latitude,
            currentLocation.coords.longitude,
            alert.latitude,
            alert.longitude
          );
          return dist < 10;
        });
        setAlerts(nearbyAlerts);
      }
    } catch (error) {
      console.error('Error loading alerts:', error);
    }
  };

  const updateDistanceAndETA = (location: Location.LocationObject) => {
    const dist = calculateDistance(
      location.coords.latitude,
      location.coords.longitude,
      destination.latitude,
      destination.longitude
    );

    setDistance(dist);

    const currentSpeed = location.coords.speed || 50 / 3.6;
    const timeInHours = dist / (currentSpeed * 3.6);
    setEta(Math.round(timeInHours * 60));
  };

  const calculateDistance = (
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number
  ): number => {
    const R = 6371;
    const dLat = toRadians(lat2 - lat1);
    const dLon = toRadians(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRadians(lat1)) *
        Math.cos(toRadians(lat2)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  const toRadians = (degrees: number): number => {
    return degrees * (Math.PI / 180);
  };

  const handleReportAlert = async () => {
    if (!currentLocation || !session) return;

    try {
      const { error } = await supabase.from('navigation_alerts').insert({
        type: newAlertType,
        latitude: currentLocation.coords.latitude,
        longitude: currentLocation.coords.longitude,
        description: newAlertDescription,
        reported_by: session.driver_id,
        upvotes: 0,
      });

      if (!error) {
        setShowAlertModal(false);
        setNewAlertDescription('');
        loadNearbyAlerts();
        Alert.alert('Merci !', 'Votre alerte a été signalée');
      }
    } catch (error) {
      console.error('Error reporting alert:', error);
    }
  };

  const generateShareLink = (sessionId: string) => {
    const link = `https://fleetcheck.app/tracking/${sessionId}`;
    setShareLink(link);
  };

  const handleShareLocation = () => {
    if (shareLink) {
      Linking.openURL(`sms:?body=Suivez ma position en temps réel: ${shareLink}`);
    }
  };

  const handleZoomIn = () => {
    const newZoom = Math.min(mapZoom + 1, 20);
    setMapZoom(newZoom);
    if (cameraRef.current) {
      cameraRef.current.zoomTo(newZoom, 300);
    }
  };

  const handleZoomOut = () => {
    const newZoom = Math.max(mapZoom - 1, 10);
    setMapZoom(newZoom);
    if (cameraRef.current) {
      cameraRef.current.zoomTo(newZoom, 300);
    }
  };

  const centerOnCurrentLocation = () => {
    setFollowMode(true);
    if (cameraRef.current && currentLocation) {
      cameraRef.current.setCamera({
        centerCoordinate: [
          currentLocation.coords.longitude,
          currentLocation.coords.latitude,
        ],
        zoomLevel: mapZoom,
        animationDuration: 500,
      });
    }
  };

  const handleArrivedAtDestination = () => {
    Alert.alert(
      'Arrivée à destination',
      'Confirmez-vous être arrivé à destination ?',
      [
        { text: 'Non', style: 'cancel' },
        {
          text: 'Oui, arrivé',
          onPress: async () => {
            if (!session || !currentLocation) return;

            if (locationInterval.current) {
              clearInterval(locationInterval.current);
            }
            if (alertsInterval.current) {
              clearInterval(alertsInterval.current);
            }

            const address = await Location.reverseGeocodeAsync({
              latitude: currentLocation.coords.latitude,
              longitude: currentLocation.coords.longitude,
            });

            const success = await completeTrackingSession(
              session.id,
              undefined,
              {
                latitude: currentLocation.coords.latitude,
                longitude: currentLocation.coords.longitude,
                address: address[0]
                  ? `${address[0].street}, ${address[0].city}`
                  : undefined,
              }
            );

            if (success) {
              onComplete(session.id);
              navigation.replace('InspectionScreen', {
                missionId,
                inspectionType: 'arrival',
                onComplete: () => {
                  navigation.navigate('Dashboard');
                },
              });
            }
          },
        },
      ]
    );
  };

  const getAlertIcon = (type: Alert['type']) => {
    switch (type) {
      case 'police':
        return 'shield-account';
      case 'accident':
        return 'car-crash';
      case 'hazard':
        return 'alert';
      case 'traffic':
        return 'traffic-cone';
      case 'speed_camera':
        return 'camera';
      default:
        return 'alert-circle';
    }
  };

  const getAlertColor = (type: Alert['type']) => {
    switch (type) {
      case 'police':
        return '#3b82f6';
      case 'accident':
        return '#ef4444';
      case 'hazard':
        return '#f59e0b';
      case 'traffic':
        return '#f97316';
      case 'speed_camera':
        return '#8b5cf6';
      default:
        return '#6b7280';
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#14b8a6" />
          <Text style={styles.loadingText}>Initialisation GPS...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.mapContainer}>
        <Mapbox.MapView
          style={styles.map}
          styleURL={Mapbox.StyleURL.Street}
          logoEnabled={false}
          attributionEnabled={false}
          onTouchStart={() => setFollowMode(false)}
        >
          {currentLocation && (
            <>
              <Mapbox.Camera
                ref={cameraRef}
                zoomLevel={mapZoom}
                centerCoordinate={[
                  currentLocation.coords.longitude,
                  currentLocation.coords.latitude,
                ]}
                animationMode="flyTo"
                animationDuration={1000}
              />

              <Mapbox.PointAnnotation
                id="current-location"
                coordinate={[
                  currentLocation.coords.longitude,
                  currentLocation.coords.latitude,
                ]}
              >
                <View style={styles.currentLocationMarker}>
                  <View style={styles.currentLocationPulse} />
                  <View style={styles.currentLocationDot} />
                  <View
                    style={[
                      styles.directionArrow,
                      {
                        transform: [
                          { rotate: `${currentLocation.coords.heading || 0}deg` },
                        ],
                      },
                    ]}
                  >
                    <Ionicons name="navigate" size={20} color="#fff" />
                  </View>
                </View>
              </Mapbox.PointAnnotation>

              <Mapbox.PointAnnotation
                id="destination"
                coordinate={[destination.longitude, destination.latitude]}
              >
                <View style={styles.destinationMarker}>
                  <MaterialCommunityIcons
                    name="map-marker"
                    size={48}
                    color="#14b8a6"
                  />
                </View>
              </Mapbox.PointAnnotation>

              {alerts.map((alert) => (
                <Mapbox.PointAnnotation
                  key={alert.id}
                  id={`alert-${alert.id}`}
                  coordinate={[alert.longitude, alert.latitude]}
                >
                  <View
                    style={[
                      styles.alertMarker,
                      { backgroundColor: getAlertColor(alert.type) },
                    ]}
                  >
                    <MaterialCommunityIcons
                      name={getAlertIcon(alert.type)}
                      size={24}
                      color="#fff"
                    />
                  </View>
                </Mapbox.PointAnnotation>
              ))}
            </>
          )}
        </Mapbox.MapView>
      </View>

      {/* Top Info Bar - Style Waze */}
      <View style={styles.topBar}>
        <View style={styles.etaCard}>
          <Text style={styles.etaTime}>{eta} min</Text>
          <Text style={styles.etaLabel}>Arrivée estimée</Text>
        </View>
        <View style={styles.distanceCard}>
          <Text style={styles.distanceValue}>{distance.toFixed(1)} km</Text>
          <Text style={styles.distanceLabel}>Distance restante</Text>
        </View>
      </View>

      {/* Speed Indicator */}
      <View style={styles.speedometer}>
        <Text style={styles.speedValue}>{Math.round(speed)}</Text>
        <Text style={styles.speedUnit}>km/h</Text>
      </View>

      {/* Right Side Controls */}
      <View style={styles.rightControls}>
        <TouchableOpacity
          style={styles.controlButton}
          onPress={() => setShowShareModal(true)}
        >
          <Feather name="share-2" size={22} color="#334155" />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.controlButton}
          onPress={() => setShowAlertModal(true)}
        >
          <MaterialCommunityIcons name="alert-circle" size={24} color="#f59e0b" />
        </TouchableOpacity>

        <TouchableOpacity style={styles.controlButton} onPress={handleZoomIn}>
          <Feather name="plus" size={22} color="#334155" />
        </TouchableOpacity>

        <TouchableOpacity style={styles.controlButton} onPress={handleZoomOut}>
          <Feather name="minus" size={22} color="#334155" />
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.controlButton, followMode && styles.controlButtonActive]}
          onPress={centerOnCurrentLocation}
        >
          <Feather name="navigation" size={22} color={followMode ? '#14b8a6' : '#334155'} />
        </TouchableOpacity>
      </View>

      {/* Bottom Action Bar - Style Waze */}
      <View style={styles.bottomBar}>
        <TouchableOpacity style={styles.arrivedButton} onPress={handleArrivedAtDestination}>
          <LinearGradient
            colors={['#14b8a6', '#0d9488']}
            style={styles.arrivedGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Feather name="check-circle" size={24} color="#fff" />
            <Text style={styles.arrivedText}>Je suis arrivé</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>

      {/* Alert Modal */}
      <Modal
        visible={showAlertModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowAlertModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Signaler un incident</Text>
              <TouchableOpacity onPress={() => setShowAlertModal(false)}>
                <Feather name="x" size={24} color="#64748b" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.alertTypes}>
              {(['police', 'accident', 'hazard', 'traffic', 'speed_camera'] as const).map(
                (type) => (
                  <TouchableOpacity
                    key={type}
                    style={[
                      styles.alertTypeButton,
                      newAlertType === type && styles.alertTypeButtonActive,
                    ]}
                    onPress={() => setNewAlertType(type)}
                  >
                    <MaterialCommunityIcons
                      name={getAlertIcon(type)}
                      size={28}
                      color={newAlertType === type ? '#fff' : getAlertColor(type)}
                    />
                    <Text
                      style={[
                        styles.alertTypeText,
                        newAlertType === type && styles.alertTypeTextActive,
                      ]}
                    >
                      {type === 'police' && 'Police'}
                      {type === 'accident' && 'Accident'}
                      {type === 'hazard' && 'Danger'}
                      {type === 'traffic' && 'Bouchon'}
                      {type === 'speed_camera' && 'Radar'}
                    </Text>
                  </TouchableOpacity>
                )
              )}
            </ScrollView>

            <TextInput
              style={styles.alertInput}
              placeholder="Description (optionnel)"
              value={newAlertDescription}
              onChangeText={setNewAlertDescription}
              multiline
            />

            <TouchableOpacity style={styles.reportButton} onPress={handleReportAlert}>
              <LinearGradient
                colors={['#14b8a6', '#0d9488']}
                style={styles.reportGradient}
              >
                <Text style={styles.reportButtonText}>Signaler</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Share Modal */}
      <Modal
        visible={showShareModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowShareModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Partager ma position</Text>
              <TouchableOpacity onPress={() => setShowShareModal(false)}>
                <Feather name="x" size={24} color="#64748b" />
              </TouchableOpacity>
            </View>

            <Text style={styles.shareDescription}>
              Partagez votre position en temps réel avec vos proches
            </Text>

            <View style={styles.shareLinkContainer}>
              <Text style={styles.shareLink} numberOfLines={1}>
                {shareLink}
              </Text>
            </View>

            <TouchableOpacity style={styles.shareButton} onPress={handleShareLocation}>
              <LinearGradient
                colors={['#14b8a6', '#0d9488']}
                style={styles.shareGradient}
              >
                <Feather name="message-circle" size={20} color="#fff" />
                <Text style={styles.shareButtonText}>Partager par SMS</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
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
  mapContainer: {
    flex: 1,
  },
  map: {
    flex: 1,
  },
  currentLocationMarker: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 50,
    height: 50,
  },
  currentLocationPulse: {
    position: 'absolute',
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(20, 184, 166, 0.2)',
  },
  currentLocationDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#14b8a6',
    borderWidth: 3,
    borderColor: '#fff',
  },
  directionArrow: {
    position: 'absolute',
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#14b8a6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  destinationMarker: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  alertMarker: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  topBar: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 50 : 20,
    left: 16,
    right: 16,
    flexDirection: 'row',
    gap: 12,
  },
  etaCard: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  etaTime: {
    fontSize: 28,
    fontWeight: '800',
    color: '#14b8a6',
  },
  etaLabel: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  distanceCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  distanceValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0f172a',
  },
  distanceLabel: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
  speedometer: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 160 : 130,
    left: 16,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  speedValue: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0f172a',
  },
  speedUnit: {
    fontSize: 10,
    color: '#64748b',
    fontWeight: '600',
  },
  rightControls: {
    position: 'absolute',
    right: 16,
    top: Platform.OS === 'ios' ? 50 : 20,
    gap: 12,
  },
  controlButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  controlButtonActive: {
    backgroundColor: '#e0f2fe',
  },
  bottomBar: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 40 : 20,
    left: 16,
    right: 16,
  },
  arrivedButton: {
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  arrivedGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingVertical: 20,
  },
  arrivedText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0f172a',
  },
  alertTypes: {
    maxHeight: 200,
  },
  alertTypeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#f8fafc',
    marginBottom: 12,
  },
  alertTypeButtonActive: {
    backgroundColor: '#14b8a6',
  },
  alertTypeText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#334155',
  },
  alertTypeTextActive: {
    color: '#fff',
  },
  alertInput: {
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#0f172a',
    marginTop: 16,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  reportButton: {
    marginTop: 16,
    borderRadius: 12,
    overflow: 'hidden',
  },
  reportGradient: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  reportButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
  },
  shareDescription: {
    fontSize: 14,
    color: '#64748b',
    marginBottom: 16,
    lineHeight: 20,
  },
  shareLinkContainer: {
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  shareLink: {
    fontSize: 14,
    color: '#14b8a6',
    fontWeight: '600',
  },
  shareButton: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  shareGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
  },
  shareButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
  },
});
