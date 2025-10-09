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
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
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

Mapbox.setAccessToken(getMapboxTokenSync());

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

  const cameraRef = useRef<Mapbox.Camera>(null);
  const locationInterval = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    initNavigation();
    return () => {
      if (locationInterval.current) {
        clearInterval(locationInterval.current);
      }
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
      } else {
        Alert.alert('Erreur', 'Impossible de démarrer le suivi GPS');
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

  const startLocationTracking = () => {
    locationInterval.current = setInterval(async () => {
      try {
        const location = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.BestForNavigation,
        });

        setCurrentLocation(location);
        updateDistanceAndETA(location);
      } catch (error) {
        console.error('Location update error:', error);
      }
    }, 5000);
  };

  const updateDistanceAndETA = (location: Location.LocationObject) => {
    const dist = calculateDistance(
      location.coords.latitude,
      location.coords.longitude,
      destination.latitude,
      destination.longitude
    );

    setDistance(dist);

    const speed = location.coords.speed || 50 / 3.6;
    const timeInHours = dist / (speed * 3.6);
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

  const handlePauseResume = async () => {
    if (!session) return;

    if (isPaused) {
      const success = await resumeTrackingSession(session.id);
      if (success) {
        setIsPaused(false);
        startLocationTracking();
        Alert.alert('Repris', 'Suivi GPS repris');
      }
    } else {
      if (locationInterval.current) {
        clearInterval(locationInterval.current);
      }
      const success = await pauseTrackingSession(session.id);
      if (success) {
        setIsPaused(true);
        Alert.alert('En pause', 'Suivi GPS en pause');
      }
    }
  };

  const handleOpenWaze = () => {
    const url = Platform.select({
      ios: `waze://?ll=${destination.latitude},${destination.longitude}&navigate=yes`,
      android: `waze://?ll=${destination.latitude},${destination.longitude}&navigate=yes`,
    });

    Linking.canOpenURL(url!).then((supported) => {
      if (supported) {
        Linking.openURL(url!);
      } else {
        Alert.alert(
          'Waze non installé',
          'Voulez-vous ouvrir dans Google Maps ?',
          [
            { text: 'Annuler', style: 'cancel' },
            { text: 'Google Maps', onPress: handleOpenGoogleMaps },
          ]
        );
      }
    });
  };

  const handleOpenGoogleMaps = () => {
    const url = Platform.select({
      ios: `comgooglemaps://?daddr=${destination.latitude},${destination.longitude}&directionsmode=driving`,
      android: `google.navigation:q=${destination.latitude},${destination.longitude}`,
    });

    Linking.openURL(url!).catch(() => {
      const webUrl = `https://www.google.com/maps/dir/?api=1&destination=${destination.latitude},${destination.longitude}`;
      Linking.openURL(webUrl);
    });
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

  const centerOnCurrentLocation = () => {
    if (cameraRef.current && currentLocation) {
      cameraRef.current.setCamera({
        centerCoordinate: [
          currentLocation.coords.longitude,
          currentLocation.coords.latitude,
        ],
        zoomLevel: 15,
        animationDuration: 500,
      });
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
    <SafeAreaView style={styles.container}>
      <View style={styles.mapContainer}>
        <Mapbox.MapView
          style={styles.map}
          styleURL={Mapbox.StyleURL.Street}
          logoEnabled={false}
          attributionEnabled={false}
        >
          {currentLocation && (
            <>
              <Mapbox.Camera
                ref={cameraRef}
                zoomLevel={14}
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
                </View>
              </Mapbox.PointAnnotation>

              <Mapbox.PointAnnotation
                id="destination"
                coordinate={[destination.longitude, destination.latitude]}
              >
                <View style={styles.destinationMarker}>
                  <MaterialCommunityIcons
                    name="map-marker"
                    size={40}
                    color="#14b8a6"
                  />
                </View>
              </Mapbox.PointAnnotation>

              <Mapbox.ShapeSource
                id="route"
                shape={{
                  type: 'Feature',
                  properties: {},
                  geometry: {
                    type: 'LineString',
                    coordinates: [
                      [
                        currentLocation.coords.longitude,
                        currentLocation.coords.latitude,
                      ],
                      [destination.longitude, destination.latitude],
                    ],
                  },
                }}
              >
                <Mapbox.LineLayer
                  id="route-line"
                  style={{
                    lineColor: '#14b8a6',
                    lineWidth: 4,
                    lineDasharray: [2, 2],
                  }}
                />
              </Mapbox.ShapeSource>
            </>
          )}
        </Mapbox.MapView>
      </View>

      <View style={styles.infoCard}>
        <LinearGradient colors={['#14b8a6', '#0d9488']} style={styles.infoGradient}>
          <View style={styles.infoRow}>
            <View style={styles.infoItem}>
              <MaterialCommunityIcons name="map-marker-distance" size={24} color="#fff" />
              <Text style={styles.infoValue}>{distance.toFixed(1)} km</Text>
              <Text style={styles.infoLabel}>Distance</Text>
            </View>

            <View style={styles.infoDivider} />

            <View style={styles.infoItem}>
              <Feather name="clock" size={24} color="#fff" />
              <Text style={styles.infoValue}>{eta} min</Text>
              <Text style={styles.infoLabel}>Temps estimé</Text>
            </View>

            <View style={styles.infoDivider} />

            <View style={styles.infoItem}>
              <MaterialCommunityIcons
                name={isPaused ? 'pause-circle' : 'record-circle'}
                size={24}
                color={isPaused ? '#fbbf24' : '#10b981'}
              />
              <Text style={styles.infoValue}>{isPaused ? 'Pause' : 'Actif'}</Text>
              <Text style={styles.infoLabel}>Statut</Text>
            </View>
          </View>
        </LinearGradient>
      </View>

      <View style={styles.actionButtons}>
        <TouchableOpacity style={styles.centerButton} onPress={centerOnCurrentLocation}>
          <Feather name="navigation" size={24} color="#14b8a6" />
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.pauseButton, isPaused && styles.resumeButton]}
          onPress={handlePauseResume}
        >
          <Feather name={isPaused ? 'play' : 'pause'} size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.wazeButton} onPress={handleOpenWaze}>
          <MaterialCommunityIcons name="waze" size={24} color="#00d8ff" />
          <Text style={styles.wazeButtonText}>Ouvrir dans Waze</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.arrivedButton}
          onPress={handleArrivedAtDestination}
        >
          <LinearGradient
            colors={['#14b8a6', '#0d9488']}
            style={styles.gradientButton}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Feather name="check-circle" size={20} color="#fff" />
            <Text style={styles.arrivedButtonText}>Je suis arrivé</Text>
          </LinearGradient>
        </TouchableOpacity>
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
  },
  currentLocationPulse: {
    position: 'absolute',
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(20, 184, 166, 0.3)',
  },
  currentLocationDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#14b8a6',
    borderWidth: 3,
    borderColor: '#fff',
  },
  destinationMarker: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoCard: {
    position: 'absolute',
    top: 60,
    left: 20,
    right: 20,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  infoGradient: {
    padding: 20,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  infoItem: {
    flex: 1,
    alignItems: 'center',
  },
  infoValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
    marginTop: 8,
  },
  infoLabel: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 4,
  },
  infoDivider: {
    width: 1,
    height: 40,
    backgroundColor: 'rgba(255,255,255,0.3)',
    marginHorizontal: 8,
  },
  actionButtons: {
    position: 'absolute',
    right: 20,
    bottom: 180,
    gap: 12,
  },
  centerButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  pauseButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#f59e0b',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  resumeButton: {
    backgroundColor: '#10b981',
  },
  footer: {
    padding: 20,
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    gap: 12,
  },
  wazeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingVertical: 16,
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#00d8ff',
  },
  wazeButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#00d8ff',
  },
  arrivedButton: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  gradientButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
  },
  arrivedButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
  },
});
