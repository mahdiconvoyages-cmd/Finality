import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Platform,
  Dimensions,
  Animated,
  StatusBar,
} from 'react-native';
import * as Location from 'expo-location';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons, Feather } from '@expo/vector-icons';
import * as Speech from 'expo-speech';
import { useKeepAwake } from 'expo-keep-awake';
import { supabase } from '../config/supabase';
import { getMapboxToken } from '../config/mapbox';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import Mapbox, { Camera, LineLayer, ShapeSource, MapView, UserLocation } from '@rnmapbox/maps';

const { width, height } = Dimensions.get('window');

type LatLng = {
  latitude: number;
  longitude: number;
};

type StepInfo = {
  instruction: string;
  distanceText: string;
  durationText: string;
  polyline: LatLng[];
  maneuver?: string;
  maneuverModifier?: string;
};

function decodePolyline(encoded: string): LatLng[] {
  let index = 0, lat = 0, lng = 0, points: LatLng[] = [];
  while (index < encoded.length) {
    let b, shift = 0, result = 0;
    do { b = encoded.charCodeAt(index++) - 63; result |= (b & 0x1f) << shift; shift += 5; } while (b >= 0x20);
    const dlat = (result & 1) ? ~(result >> 1) : (result >> 1);
    lat += dlat;
    shift = 0; result = 0;
    do { b = encoded.charCodeAt(index++) - 63; result |= (b & 0x1f) << shift; shift += 5; } while (b >= 0x20);
    const dlng = (result & 1) ? ~(result >> 1) : (result >> 1);
    lng += dlng;
    points.push({ latitude: lat / 1e5, longitude: lng / 1e5 });
  }
  return points;
}

function haversineMeters(p1: LatLng, p2: LatLng): number {
  const R = 6371e3;
  const φ1 = p1.latitude * Math.PI / 180;
  const φ2 = p2.latitude * Math.PI / 180;
  const Δφ = (p2.latitude - p1.latitude) * Math.PI / 180;
  const Δλ = (p2.longitude - p1.longitude) * Math.PI / 180;
  const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ/2) * Math.sin(Δλ/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

export default function WazeStyleNavigationScreen({ route, navigation }: any) {
  const { destination: rawDestination, title, reference, missionId, userId } = route?.params || {};
  const destination = (rawDestination ?? '').toString().trim();
  
  useKeepAwake();
  
  const [loading, setLoading] = useState(true);
  const [mapboxReady, setMapboxReady] = useState(false);
  const [routePoints, setRoutePoints] = useState<LatLng[]>([]);
  const [steps, setSteps] = useState<StepInfo[]>([]);
  const [currentPos, setCurrentPos] = useState<LatLng | null>(null);
  const [nextStepIdx, setNextStepIdx] = useState(0);
  const watchRef = useRef<Location.LocationSubscription | null>(null);
  const [heading, setHeading] = useState<number>(0);
  const [muted, setMuted] = useState(false);
  const [etaMin, setEtaMin] = useState<number | null>(null);
  const [remainingKm, setRemainingKm] = useState<number | null>(null);
  const [arrived, setArrived] = useState(false);
  const [currentSpeedKmh, setCurrentSpeedKmh] = useState<number>(0);
  const [lastRecalcAt, setLastRecalcAt] = useState<number>(0);
  const cameraRef = useRef<Camera>(null);
  const mapRef = useRef<MapView>(null);
  
  // Animations Waze-style
  const bounceAnim = useRef(new Animated.Value(1)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Animation du pin GPS (bounce)
    Animated.loop(
      Animated.sequence([
        Animated.timing(bounceAnim, { toValue: 1.1, duration: 600, useNativeDriver: true }),
        Animated.timing(bounceAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
      ])
    ).start();

    // Animation pulse pour l'ETA
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.05, duration: 1000, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 1000, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  useEffect(() => {
    // Initialiser Mapbox avec le token depuis Supabase
    const initMapbox = async () => {
      try {
        const token = await getMapboxToken();
        Mapbox.setAccessToken(token);
        setMapboxReady(true);
        console.log('[Mapbox] Token configuré avec succès');
      } catch (error) {
        console.error('[Mapbox] Erreur lors de la configuration du token:', error);
        Alert.alert('Erreur', 'Impossible de configurer Mapbox');
        navigation.goBack();
      }
    };
    
    initMapbox();
  }, []);

  useEffect(() => {
    if (mapboxReady) {
      prepare();
    }
    return () => {
      if (watchRef.current) { watchRef.current.remove(); watchRef.current = null; }
    };
  }, [mapboxReady]);

  const prepare = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Localisation', 'Permission refusée');
        navigation.goBack();
        return;
      }
      if (!destination) {
        Alert.alert('Navigation', 'Adresse de destination manquante');
        navigation.goBack();
        return;
      }
      
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setCurrentPos({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
      await fetchRoute(pos.coords.latitude, pos.coords.longitude, destination);
      startTracking();
    } catch (e: any) {
      Alert.alert('Navigation', e?.message || 'Erreur');
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  };

  const fetchRoute = async (lat: number, lon: number, dest: string) => {
    try {
      // Récupérer le token Mapbox depuis Supabase
      const mapboxToken = await getMapboxToken();
      const origin = `${lon},${lat}`; // Mapbox uses lon,lat
      
      // Utiliser l'API Mapbox Directions
      const response = await fetch(
        `https://api.mapbox.com/directions/v5/mapbox/driving/${origin};${dest}?geometries=polyline&overview=full&steps=true&access_token=${mapboxToken}`
      );
      
      if (!response.ok) throw new Error('Erreur API Mapbox');
      
      const data = await response.json();
      if (!data.routes || data.routes.length === 0) throw new Error('Aucun itinéraire trouvé');
      
      const route = data.routes[0];
      const overview = route.geometry;
      const legs = route.legs || [];
      
      setRoutePoints(decodePolyline(overview));
      
      const allSteps: StepInfo[] = [];
      legs.forEach((leg: any) => {
        (leg.steps || []).forEach((step: any) => {
          allSteps.push({
            instruction: step.maneuver?.instruction || 'Continuer',
            distanceText: `${(step.distance / 1000).toFixed(1)} km`,
            durationText: `${Math.round(step.duration / 60)} min`,
            polyline: step.geometry ? decodePolyline(step.geometry) : [],
            maneuver: step.maneuver?.type,
            maneuverModifier: step.maneuver?.modifier,
          });
        });
      });
      
      setSteps(allSteps);
      setRemainingKm(route.distance / 1000);
      setEtaMin(Math.round(route.duration / 60));
      
      if (allSteps.length > 0) {
        speak(allSteps[0].instruction);
      }
    } catch (error: any) {
      console.error('Mapbox error:', error);
      // Fallback vers Google si Mapbox échoue
      await fetchRouteGoogle(lat, lon, dest);
    }
  };

  const fetchRouteGoogle = async (lat: number, lon: number, dest: string) => {
    try {
      const origin = `${lat},${lon}`;
      const { data, error } = await supabase.functions.invoke('obtenir-itineraire', {
        body: { origin, destination: dest, mode: 'driving', language: 'fr' }
      });
      
      if (error) throw error;
      
      const overview: string | undefined = data?.overview_polyline;
      const apiSteps: any[] = data?.steps || [];
      
      if (!overview || apiSteps.length === 0) throw new Error('Itinéraire introuvable');
      
      setRoutePoints(decodePolyline(overview));
      setSteps(apiSteps.map((s: any) => ({
        instruction: s.instruction,
        distanceText: s.distanceText,
        durationText: s.durationText,
        polyline: s.polyline ? decodePolyline(s.polyline) : [],
      })));
      
      if (typeof data?.routeDistanceMeters === 'number') setRemainingKm(data.routeDistanceMeters / 1000);
      if (typeof data?.routeDurationSeconds === 'number') setEtaMin(Math.round(data.routeDurationSeconds / 60));
      
      if (apiSteps.length > 0) speak(apiSteps[0].instruction);
    } catch (error: any) {
      Alert.alert('Erreur', 'Impossible de récupérer l\'itinéraire');
    }
  };

  const startTracking = async () => {
    const lastRef = { p: null as LatLng | null, t: 0 };
    watchRef.current = await Location.watchPositionAsync(
      { accuracy: Location.Accuracy.High, timeInterval: 1000, distanceInterval: 5 },
      (pos) => {
        const p = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
        setCurrentPos(p);
        
        // Update camera to follow user with 3D perspective
        if (cameraRef.current) {
          const hdg = typeof pos.coords.heading === 'number' && isFinite(pos.coords.heading) ? pos.coords.heading : 0;
          cameraRef.current.setCamera({
            centerCoordinate: [pos.coords.longitude, pos.coords.latitude],
            zoomLevel: currentSpeedKmh > 50 ? 14 : 16, // Wider view at highway speeds
            pitch: 60, // 3D perspective like Waze
            heading: hdg,
            animationDuration: 500,
          });
        }
        
        const hdg = typeof pos.coords.heading === 'number' && isFinite(pos.coords.heading) ? pos.coords.heading : 0;
        setHeading(hdg);
        
        // Calcul vitesse
        const hasSpeed = typeof pos?.coords?.speed === 'number' && isFinite(pos.coords.speed as number);
        let spKmh = hasSpeed ? (pos.coords.speed as number) * 3.6 : NaN;
        const nowMs = Date.now();
        if (!Number.isFinite(spKmh)) {
          const last = lastRef.p; const lastT = lastRef.t;
          if (last && lastT) {
            const dt = Math.max(0.5, (nowMs - lastT) / 1000);
            const d = haversineMeters(last, p);
            spKmh = (d / dt) * 3.6;
          }
        }
        lastRef.p = p; lastRef.t = nowMs;
        if (Number.isFinite(spKmh)) {
          setCurrentSpeedKmh(prev => {
            const alpha = 0.6;
            const val = alpha * spKmh! + (1 - alpha) * (Number.isFinite(prev) ? prev : spKmh!);
            return Math.max(0, Math.round(val * 10) / 10);
          });
        }
        
        // Avancer dans les étapes
        const next = steps[nextStepIdx];
        if (next && next.polyline.length > 0) {
          const last = next.polyline[next.polyline.length - 1];
          const dToEnd = haversineMeters(p, last);
          if (dToEnd < 30) {
            setNextStepIdx((i) => {
              const ni = Math.min(i + 1, steps.length - 1);
              if (ni !== i) speak(steps[ni]?.instruction);
              return ni;
            });
          }
        }
        
        // Détection arrivée
        if (routePoints.length) {
          const dest = routePoints[routePoints.length - 1];
          const dToDest = haversineMeters(p, dest);
          if (dToDest < 25 && !arrived) {
            setArrived(true);
            speak("Vous êtes arrivé à destination.");
          }
        }
      }
    );
  };

  const speak = (text: string) => {
    if (muted) return;
    const plain = text?.replace(/<[^>]*>?/gm, '') || '';
    if (plain) {
      try { Speech.speak(plain, { language: 'fr-FR', pitch: 1.0, rate: 0.9 }); } catch {}
    }
  };

  const etaArrivalTime = useMemo(() => {
    if (etaMin === null) return null;
    const d = new Date(Date.now() + etaMin * 60000);
    const hh = d.getHours().toString().padStart(2, '0');
    const mm = d.getMinutes().toString().padStart(2, '0');
    return `${hh}h${mm}`;
  }, [etaMin]);

  const nextStep = steps[nextStepIdx];
  const nextStepDistanceMeters = useMemo(() => {
    if (!currentPos || !nextStep || !nextStep.polyline?.length) return null;
    const last = nextStep.polyline[nextStep.polyline.length - 1];
    return haversineMeters(currentPos, last);
  }, [currentPos, nextStep]);

  const formatShortDistance = (m?: number | null) => {
    if (m == null || !isFinite(m)) return '';
    if (m < 1000) return `${Math.round(m)} m`;
    return `${(m / 1000).toFixed(1)} km`;
  };

  const getManeuverIcon = (step?: any): string => {
    const m = step?.maneuver || step?.maneuverModifier || '';
    if (m.includes('left') || m === 'left') return 'arrow-left';
    if (m.includes('right') || m === 'right') return 'arrow-right';
    if (m.includes('straight') || m === 'straight') return 'arrow-up';
    if (m.includes('uturn')) return 'u-turn-left';
    return 'navigation';
  };

  // Convert route to GeoJSON for Mapbox
  const routeGeoJSON = useMemo(() => {
    if (routePoints.length === 0) return null;
    return {
      type: 'Feature' as const,
      geometry: {
        type: 'LineString' as const,
        coordinates: routePoints.map(p => [p.longitude, p.latitude]),
      },
      properties: {},
    };
  }, [routePoints]);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Calcul de l'itinéraire...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#00d9ff" translucent={false} />
      
      {/* Mapbox MapView avec style Waze-like */}
      <MapView
        ref={mapRef}
        style={styles.map}
        styleURL="mapbox://styles/mapbox/navigation-night-v1" // Style sombre comme Waze nuit
        logoEnabled={false}
        attributionEnabled={false}
        compassEnabled={false}
        scaleBarEnabled={false}
      >
        <Camera
          ref={cameraRef}
          zoomLevel={16}
          pitch={60}
          animationMode="flyTo"
          animationDuration={500}
        />
        
        {/* User Location avec pulsation */}
        <UserLocation
          visible={true}
          animated={true}
          showsUserHeadingIndicator={true}
        />
        
        {/* Route polyline */}
        {routeGeoJSON && (
          <ShapeSource id="routeSource" shape={routeGeoJSON}>
            <LineLayer
              id="routeLine"
              style={{
                lineColor: '#00d9ff',
                lineWidth: 6,
                lineCap: 'round',
                lineJoin: 'round',
                lineOpacity: 0.9,
              }}
            />
            <LineLayer
              id="routeLineOutline"
              belowLayerID="routeLine"
              style={{
                lineColor: '#0088aa',
                lineWidth: 8,
                lineCap: 'round',
                lineJoin: 'round',
                lineOpacity: 0.5,
              }}
            />
          </ShapeSource>
        )}
      </MapView>
      
      {/* Top Bar - Waze Style */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.closeButton} onPress={() => navigation.goBack()}>
          <Ionicons name="close" size={28} color="#fff" />
        </TouchableOpacity>
        
        <Animated.View style={[styles.etaContainer, { transform: [{ scale: pulseAnim }] }]}>
          <Text style={styles.etaTime}>{etaArrivalTime || '--:--'}</Text>
          <Text style={styles.etaLabel}>ETA</Text>
        </Animated.View>
        
        <TouchableOpacity style={styles.soundButton} onPress={() => setMuted(!muted)}>
          <Ionicons name={muted ? 'volume-mute' : 'volume-high'} size={24} color="#fff" />
        </TouchableOpacity>
      </View>
      
      {/* Speed Indicator - Waze Style Circular */}
      <View style={styles.speedContainer}>
        <View style={styles.speedCircle}>
          <Text style={styles.speedValue}>{Math.round(currentSpeedKmh)}</Text>
          <Text style={styles.speedUnit}>km/h</Text>
        </View>
      </View>
      
      {/* Instruction Banner - Waze Style */}
      {nextStep && (
        <View style={styles.instructionBanner}>
          <View style={styles.maneuverIconContainer}>
            <MaterialCommunityIcons 
              name={getManeuverIcon(nextStep) as any} 
              size={48} 
              color="#00d9ff" 
            />
          </View>
          <View style={styles.instructionTextContainer}>
            <Text style={styles.instructionDistance}>
              {formatShortDistance(nextStepDistanceMeters)}
            </Text>
            <Text style={styles.instructionText} numberOfLines={2}>
              {nextStep.instruction.replace(/<[^>]*>?/gm, '')}
            </Text>
          </View>
        </View>
      )}
      
      {/* Bottom Stats Bar - Waze Style */}
      <View style={styles.bottomBar}>
        <View style={styles.statItem}>
          <Feather name="clock" size={18} color="#00d9ff" />
          <Text style={styles.statValue}>{etaMin ? `${etaMin} min` : '--'}</Text>
          <Text style={styles.statLabel}>Durée</Text>
        </View>
        
        <View style={styles.statDivider} />
        
        <View style={styles.statItem}>
          <Feather name="navigation" size={18} color="#00d9ff" />
          <Text style={styles.statValue}>{remainingKm ? `${remainingKm.toFixed(1)} km` : '--'}</Text>
          <Text style={styles.statLabel}>Distance</Text>
        </View>
        
        <View style={styles.statDivider} />
        
        <View style={styles.statItem}>
          <Ionicons name="flag" size={18} color="#00d9ff" />
          <Text style={styles.statValue}>{title || 'Destination'}</Text>
          <Text style={styles.statLabel} numberOfLines={1}>Arrivée</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a2e',
  },
  map: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1a1a2e',
  },
  loadingText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  topBar: {
    position: 'absolute',
    top: Platform.OS === 'android' ? StatusBar.currentHeight || 0 : 50,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  closeButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  etaContainer: {
    backgroundColor: 'rgba(0, 217, 255, 0.95)',
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 20,
    alignItems: 'center',
    shadowColor: '#00d9ff',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
    elevation: 8,
  },
  etaTime: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  etaLabel: {
    fontSize: 11,
    color: '#fff',
    marginTop: -2,
    fontWeight: '600',
  },
  soundButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  speedContainer: {
    position: 'absolute',
    bottom: 220,
    right: 20,
  },
  speedCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(0, 217, 255, 0.15)',
    borderWidth: 4,
    borderColor: '#00d9ff',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#00d9ff',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 12,
    elevation: 10,
  },
  speedValue: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
  },
  speedUnit: {
    fontSize: 11,
    color: '#9ca3af',
    marginTop: -4,
  },
  instructionBanner: {
    position: 'absolute',
    top: Platform.OS === 'android' ? (StatusBar.currentHeight || 0) + 80 : 130,
    left: 16,
    right: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#00d9ff',
  },
  maneuverIconContainer: {
    marginRight: 16,
  },
  instructionTextContainer: {
    flex: 1,
  },
  instructionDistance: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#00d9ff',
    marginBottom: 4,
  },
  instructionText: {
    fontSize: 16,
    color: '#fff',
    lineHeight: 22,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.95)',
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 16,
    paddingBottom: Platform.OS === 'android' ? 16 : 32,
    borderTopWidth: 2,
    borderTopColor: '#00d9ff',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statDivider: {
    width: 1,
    backgroundColor: 'rgba(156, 163, 175, 0.3)',
    marginHorizontal: 8,
  },
  statValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 6,
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 11,
    color: '#9ca3af',
  },
});
