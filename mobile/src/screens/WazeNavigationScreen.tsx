import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  FlatList,
  Keyboard,
  Dimensions,
  Animated,
  StatusBar,
  Platform,
} from 'react-native';
import MapView, { Polyline, Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import * as Location from 'expo-location';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as Speech from 'expo-speech';
import { useKeepAwake } from 'expo-keep-awake';
import { getMapboxToken } from '../config/mapbox';
import { LinearGradient } from 'expo-linear-gradient';

const { width, height } = Dimensions.get('window');

type LatLng = {
  latitude: number;
  longitude: number;
};

type AddressSuggestion = {
  id: string;
  name: string;
  address: string;
  coordinates: LatLng;
};

export default function WazeNavigationScreen({ route, navigation }: any) {
  useKeepAwake();

  // États
  const [currentLocation, setCurrentLocation] = useState<LatLng | null>(null);
  const [destination, setDestination] = useState<LatLng | null>(null);
  const [routeCoordinates, setRouteCoordinates] = useState<LatLng[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<AddressSuggestion[]>([]);
  const [showSearch, setShowSearch] = useState(true);
  const [isNavigating, setIsNavigating] = useState(false);
  const [currentSpeed, setCurrentSpeed] = useState(0);
  const [totalDistance, setTotalDistance] = useState('');
  const [totalDuration, setTotalDuration] = useState('');
  const [remainingDistance, setRemainingDistance] = useState('');
  const [remainingTime, setRemainingTime] = useState('');
  const [nextInstruction, setNextInstruction] = useState('');
  const [isMuted, setIsMuted] = useState(false);

  const mapRef = useRef<MapView>(null);
  const speedPulse = useRef(new Animated.Value(1)).current;
  const locationSubscription = useRef<Location.LocationSubscription | null>(null);

  // Animation de pulsation pour la vitesse
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(speedPulse, { toValue: 1.05, duration: 800, useNativeDriver: true }),
        Animated.timing(speedPulse, { toValue: 1, duration: 800, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  // Initialisation de la localisation
  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;

      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      const coords = { latitude: loc.coords.latitude, longitude: loc.coords.longitude };
      setCurrentLocation(coords);

      locationSubscription.current = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          timeInterval: 1000,
          distanceInterval: 5,
        },
        (newLoc) => {
          const newCoords = { latitude: newLoc.coords.latitude, longitude: newLoc.coords.longitude };
          setCurrentLocation(newCoords);
          setCurrentSpeed(newLoc.coords.speed || 0);
        }
      );
    })();

    return () => {
      locationSubscription.current?.remove();
    };
  }, []);

  // Recherche d'adresse avec Mapbox Geocoding
  const searchAddress = async (query: string) => {
    if (query.length < 3) {
      setSuggestions([]);
      return;
    }

    try {
      const token = await getMapboxToken();
      const proximity = currentLocation
        ? `${currentLocation.longitude},${currentLocation.latitude}`
        : '2.3522,48.8566';

      const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(
        query
      )}.json?proximity=${proximity}&access_token=${token}&language=fr&limit=5`;

      const response = await fetch(url);
      const data = await response.json();

      const results: AddressSuggestion[] = data.features.map((feature: any) => ({
        id: feature.id,
        name: feature.text,
        address: feature.place_name,
        coordinates: {
          latitude: feature.center[1],
          longitude: feature.center[0],
        },
      }));

      setSuggestions(results);
    } catch (error) {
      console.error('[Waze GPS] Erreur recherche:', error);
    }
  };

  // Geocode et démarre la navigation automatiquement si une destination est passée en paramètre
  useEffect(() => {
    const destStr: string | undefined = route?.params?.destination;
    if (!destStr) return;
    if (!currentLocation) return; // attendre la localisation

    (async () => {
      try {
        const token = await getMapboxToken();
        const proximity = `${currentLocation.longitude},${currentLocation.latitude}`;
        const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(
          destStr
        )}.json?proximity=${proximity}&access_token=${token}&language=fr&limit=1`;
        const response = await fetch(url);
        const data = await response.json();
        const feature = data.features?.[0];
        if (feature) {
          const coords = { latitude: feature.center[1], longitude: feature.center[0] };
          startNavigation(coords, feature.place_name || destStr);
        }
      } catch (e) {
        console.warn('[Waze GPS] Geocoding auto-start error:', e);
      }
    })();
  }, [route?.params?.destination, currentLocation]);

  // Démarrer la navigation vers une destination
  const startNavigation = async (dest: LatLng, address: string) => {
    if (!currentLocation) return;

    setDestination(dest);
    setSearchQuery(address);
    setSuggestions([]);
    setShowSearch(false);
    Keyboard.dismiss();

    // Calculer l'itinéraire
    try {
      const token = await getMapboxToken();
      const url = `https://api.mapbox.com/directions/v5/mapbox/driving/${currentLocation.longitude},${currentLocation.latitude};${dest.longitude},${dest.latitude}?geometries=polyline&steps=true&voice_instructions=true&banner_instructions=true&language=fr&access_token=${token}`;

      const response = await fetch(url);
      const data = await response.json();

      if (data.routes && data.routes.length > 0) {
        const route = data.routes[0];
        const coords = decodePolyline(route.geometry);
        setRouteCoordinates(coords);
        setTotalDistance((route.distance / 1000).toFixed(1) + ' km');
        setTotalDuration(Math.round(route.duration / 60) + ' min');
        setRemainingDistance((route.distance / 1000).toFixed(1) + ' km');
        setRemainingTime(Math.round(route.duration / 60) + ' min');
        setIsNavigating(true);

        // Première instruction
        if (route.legs[0]?.steps[0]?.maneuver?.instruction) {
          const instruction = route.legs[0].steps[0].maneuver.instruction;
          setNextInstruction(instruction);
          if (!isMuted) {
            Speech.speak(instruction, { language: 'fr-FR' });
          }
        }

        // Centrer la carte sur l'itinéraire
        mapRef.current?.fitToCoordinates([currentLocation, dest], {
          edgePadding: { top: 100, right: 50, bottom: 300, left: 50 },
          animated: true,
        });
      }
    } catch (error) {
      console.error('[Waze GPS] Erreur itinéraire:', error);
    }
  };

  // Décoder polyline
  const decodePolyline = (encoded: string): LatLng[] => {
    let index = 0,
      lat = 0,
      lng = 0,
      points: LatLng[] = [];
    while (index < encoded.length) {
      let b,
        shift = 0,
        result = 0;
      do {
        b = encoded.charCodeAt(index++) - 63;
        result |= (b & 0x1f) << shift;
        shift += 5;
      } while (b >= 0x20);
      const dlat = result & 1 ? ~(result >> 1) : result >> 1;
      lat += dlat;
      shift = 0;
      result = 0;
      do {
        b = encoded.charCodeAt(index++) - 63;
        result |= (b & 0x1f) << shift;
        shift += 5;
      } while (b >= 0x20);
      const dlng = result & 1 ? ~(result >> 1) : result >> 1;
      lng += dlng;
      points.push({ latitude: lat / 1e5, longitude: lng / 1e5 });
    }
    return points;
  };

  const speedKmh = Math.round(currentSpeed * 3.6);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      {/* Carte plein écran */}
      <MapView
        ref={mapRef}
        style={styles.map}
        provider={PROVIDER_GOOGLE}
        initialRegion={
          currentLocation
            ? {
                ...currentLocation,
                latitudeDelta: 0.02,
                longitudeDelta: 0.02,
              }
            : {
                latitude: 48.8566,
                longitude: 2.3522,
                latitudeDelta: 0.1,
                longitudeDelta: 0.1,
              }
        }
        showsUserLocation
        followsUserLocation={isNavigating}
        showsMyLocationButton={false}
        showsCompass={false}
        mapType="standard"
        showsTraffic={true}
      >
        {/* Route */}
        {routeCoordinates.length > 0 && (
          <>
            {/* Ombre de la route */}
            <Polyline
              coordinates={routeCoordinates}
              strokeColor="rgba(0, 0, 0, 0.3)"
              strokeWidth={10}
            />
            {/* Route principale */}
            <Polyline
              coordinates={routeCoordinates}
              strokeColor="#00D4FF"
              strokeWidth={6}
            />
          </>
        )}

        {/* Marqueur destination */}
        {destination && (
          <Marker coordinate={destination}>
            <View style={styles.destinationMarker}>
              <MaterialCommunityIcons name="flag-checkered" size={28} color="#fff" />
            </View>
          </Marker>
        )}
      </MapView>

      {/* Barre de recherche WAZE style */}
      {showSearch && (
        <SafeAreaView style={styles.searchContainer} edges={['top']}>
          <LinearGradient
            colors={['rgba(11, 18, 32, 0.98)', 'rgba(11, 18, 32, 0.95)']}
            style={styles.searchGradient}
          >
            {/* Header avec bouton retour */}
            <View style={styles.searchHeader}>
              <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                <Ionicons name="arrow-back" size={24} color="#fff" />
              </TouchableOpacity>
              <Text style={styles.searchTitle}>Où allez-vous ?</Text>
            </View>

            {/* Barre de recherche */}
            <View style={styles.searchInputContainer}>
              <Ionicons name="search" size={20} color="#00D4FF" style={styles.searchIcon} />
              <TextInput
                style={styles.searchInput}
                placeholder="Rechercher une adresse..."
                placeholderTextColor="#64748b"
                value={searchQuery}
                onChangeText={(text) => {
                  setSearchQuery(text);
                  searchAddress(text);
                }}
                autoFocus
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity
                  onPress={() => {
                    setSearchQuery('');
                    setSuggestions([]);
                  }}
                >
                  <Ionicons name="close-circle" size={20} color="#64748b" />
                </TouchableOpacity>
              )}
            </View>

            {/* Suggestions */}
            {suggestions.length > 0 && (
              <FlatList
                data={suggestions}
                keyExtractor={(item) => item.id}
                style={styles.suggestionsList}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={styles.suggestionItem}
                    onPress={() => startNavigation(item.coordinates, item.address)}
                  >
                    <View style={styles.suggestionIcon}>
                      <Ionicons name="location" size={20} color="#00D4FF" />
                    </View>
                    <View style={styles.suggestionTextContainer}>
                      <Text style={styles.suggestionName}>{item.name}</Text>
                      <Text style={styles.suggestionAddress} numberOfLines={1}>
                        {item.address}
                      </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={20} color="#64748b" />
                  </TouchableOpacity>
                )}
              />
            )}
          </LinearGradient>
        </SafeAreaView>
      )}

      {/* Interface de navigation WAZE style */}
      {isNavigating && (
        <>
          {/* Header compact */}
          <SafeAreaView style={styles.navHeader} edges={['top']}>
            <TouchableOpacity
              onPress={() => {
                setIsNavigating(false);
                setShowSearch(true);
                setDestination(null);
                setRouteCoordinates([]);
              }}
              style={styles.closeNav}
            >
              <Ionicons name="close" size={24} color="#fff" />
            </TouchableOpacity>

            <View style={styles.headerInfo}>
              <Text style={styles.etaTime}>{remainingTime}</Text>
              <Text style={styles.etaDistance}>{remainingDistance}</Text>
            </View>

            <TouchableOpacity onPress={() => setIsMuted(!isMuted)} style={styles.muteBtn}>
              <Ionicons
                name={isMuted ? 'volume-mute' : 'volume-high'}
                size={22}
                color="#fff"
              />
            </TouchableOpacity>
          </SafeAreaView>

          {/* Instruction de navigation */}
          {nextInstruction && (
            <View style={styles.instructionBanner}>
              <LinearGradient
                colors={['rgba(0, 212, 255, 0.15)', 'rgba(0, 212, 255, 0.05)']}
                style={styles.instructionGradient}
              >
                <MaterialCommunityIcons name="navigation" size={32} color="#00D4FF" />
                <Text style={styles.instructionText}>{nextInstruction}</Text>
              </LinearGradient>
            </View>
          )}

          {/* Vitesse WAZE style (circulaire en bas à droite) */}
          <Animated.View
            style={[
              styles.speedometer,
              {
                transform: [{ scale: speedPulse }],
              },
            ]}
          >
            <LinearGradient
              colors={['#00D4FF', '#0EA5E9']}
              style={styles.speedGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <Text style={styles.speedValue}>{speedKmh}</Text>
              <Text style={styles.speedUnit}>km/h</Text>
            </LinearGradient>
          </Animated.View>

          {/* Footer infos */}
          <View style={styles.footer}>
            <LinearGradient
              colors={['rgba(11, 18, 32, 0.95)', 'rgba(11, 18, 32, 0.98)']}
              style={styles.footerGradient}
            >
              <View style={styles.footerItem}>
                <Ionicons name="time-outline" size={18} color="#00D4FF" />
                <Text style={styles.footerLabel}>Durée totale</Text>
                <Text style={styles.footerValue}>{totalDuration}</Text>
              </View>
              <View style={styles.footerDivider} />
              <View style={styles.footerItem}>
                <Ionicons name="navigate-outline" size={18} color="#00D4FF" />
                <Text style={styles.footerLabel}>Distance</Text>
                <Text style={styles.footerValue}>{totalDistance}</Text>
              </View>
              <View style={styles.footerDivider} />
              <View style={styles.footerItem}>
                <Ionicons name="flag-outline" size={18} color="#00D4FF" />
                <Text style={styles.footerLabel}>Arrivée</Text>
                <Text style={styles.footerValue}>
                  {new Date(Date.now() + parseInt(totalDuration) * 60000).toLocaleTimeString(
                    'fr-FR',
                    { hour: '2-digit', minute: '2-digit' }
                  )}
                </Text>
              </View>
            </LinearGradient>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0b1220',
  },
  map: {
    width,
    height,
  },

  // Recherche
  searchContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    maxHeight: height * 0.7,
  },
  searchGradient: {
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    overflow: 'hidden',
  },
  searchHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backBtn: {
    padding: 8,
    marginRight: 12,
  },
  searchTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(30, 41, 59, 0.8)',
    borderRadius: 16,
    marginHorizontal: 16,
    marginBottom: 8,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: 'rgba(0, 212, 255, 0.3)',
  },
  searchIcon: {
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#fff',
    fontWeight: '500',
  },
  suggestionsList: {
    maxHeight: height * 0.5,
  },
  suggestionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(30, 41, 59, 0.5)',
  },
  suggestionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 212, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  suggestionTextContainer: {
    flex: 1,
  },
  suggestionName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 4,
  },
  suggestionAddress: {
    fontSize: 13,
    color: '#94a3b8',
  },

  // Navigation
  navHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: 'rgba(11, 18, 32, 0.95)',
  },
  closeNav: {
    padding: 8,
  },
  headerInfo: {
    flex: 1,
    alignItems: 'center',
  },
  etaTime: {
    fontSize: 28,
    fontWeight: '900',
    color: '#00D4FF',
  },
  etaDistance: {
    fontSize: 14,
    color: '#94a3b8',
    marginTop: 2,
  },
  muteBtn: {
    padding: 8,
  },

  instructionBanner: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 100 : 80,
    left: 16,
    right: 16,
  },
  instructionGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(0, 212, 255, 0.3)',
  },
  instructionText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    marginLeft: 12,
  },

  speedometer: {
    position: 'absolute',
    bottom: 140,
    right: 20,
    width: 90,
    height: 90,
    borderRadius: 45,
    shadowColor: '#00D4FF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 8,
  },
  speedGradient: {
    width: '100%',
    height: '100%',
    borderRadius: 45,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#fff',
  },
  speedValue: {
    fontSize: 32,
    fontWeight: '900',
    color: '#fff',
  },
  speedUnit: {
    fontSize: 12,
    fontWeight: '600',
    color: '#fff',
    marginTop: -4,
  },

  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  footerGradient: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 16,
    paddingHorizontal: 8,
  },
  footerItem: {
    flex: 1,
    alignItems: 'center',
  },
  footerLabel: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 4,
  },
  footerValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
    marginTop: 2,
  },
  footerDivider: {
    width: 1,
    backgroundColor: 'rgba(148, 163, 184, 0.2)',
    marginHorizontal: 8,
  },

  destinationMarker: {
    backgroundColor: '#00D4FF',
    borderRadius: 25,
    padding: 8,
    borderWidth: 3,
    borderColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
});
