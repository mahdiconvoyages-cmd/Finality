import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ActivityIndicator, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { startTracking, stopTracking, isTracking, getCurrentMissionId } from '../services/gpsTrackingService';

interface Mission {
  id: string;
  reference: string;
  status: string;
  vehicle_brand: string;
  vehicle_model: string;
  vehicle_plate: string;
  vehicle_image_url: string;
  pickup_address: string;
  delivery_address: string;
}

interface MissionTrackingScreenProps {
  route: {
    params: {
      mission: Mission;
    };
  };
  navigation: any;
}

export default function MissionTrackingScreen({ route, navigation }: MissionTrackingScreenProps) {
  const { mission } = route.params;
  const { user } = useAuth();
  const [tracking, setTracking] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const checkTracking = () => {
      const currentMission = getCurrentMissionId();
      setTracking(isTracking() && currentMission === mission.id);
    };

    checkTracking();
  }, [mission.id]);

  const handleStartTracking = async () => {
    if (!user) return;

    setLoading(true);
    try {
      const success = await startTracking(mission.id, user.id);

      if (success) {
        setTracking(true);
        Alert.alert(
          'Tracking démarré',
          'Le suivi GPS de votre mission a commencé. Votre position sera envoyée toutes les 2 secondes.'
        );
      } else {
        Alert.alert(
          'Erreur',
          'Impossible de démarrer le tracking. Vérifiez vos permissions de localisation.'
        );
      }
    } catch (error) {
      console.error('Error starting tracking:', error);
      Alert.alert('Erreur', 'Une erreur est survenue lors du démarrage du tracking');
    } finally {
      setLoading(false);
    }
  };

  const handleStopTracking = async () => {
    Alert.alert(
      'Arrêter le tracking',
      'Êtes-vous sûr de vouloir arrêter le suivi GPS ?',
      [
        {
          text: 'Annuler',
          style: 'cancel',
        },
        {
          text: 'Arrêter',
          style: 'destructive',
          onPress: async () => {
            setLoading(true);
            try {
              await stopTracking();
              setTracking(false);
              Alert.alert('Tracking arrêté', 'Le suivi GPS a été arrêté avec succès');
            } catch (error) {
              console.error('Error stopping tracking:', error);
              Alert.alert('Erreur', 'Une erreur est survenue lors de l\'arrêt du tracking');
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <Feather name="arrow-left" size={24} color="white" />
        </TouchableOpacity>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>{mission.reference}</Text>
          <Text style={styles.headerSubtitle}>
            {mission.vehicle_brand} {mission.vehicle_model}
          </Text>
        </View>
      </View>

      <View style={styles.content}>
        {mission.vehicle_image_url && (
          <View style={styles.imageContainer}>
            <Image
              source={{ uri: mission.vehicle_image_url }}
              style={styles.vehicleImage}
              resizeMode="cover"
            />
          </View>
        )}
        <View style={styles.card}>
          <View style={styles.statusContainer}>
            <View style={[styles.statusIndicator, tracking ? styles.statusActive : styles.statusInactive]} />
            <Text style={styles.statusText}>
              {tracking ? 'Tracking actif' : 'Tracking inactif'}
            </Text>
          </View>

          {tracking && (
            <View style={styles.infoContainer}>
              <Feather name="map-pin" size={20} color="#06b6d4" />
              <Text style={styles.infoText}>
                Position envoyée toutes les 2 secondes
              </Text>
            </View>
          )}
        </View>

        <View style={styles.routeCard}>
          <View style={styles.routeHeader}>
            <Feather name="navigation" size={24} color="#06b6d4" />
            <Text style={styles.routeTitle}>Itinéraire</Text>
          </View>

          <View style={styles.routePoint}>
            <View style={styles.pointIndicator}>
              <Feather name="map-pin" size={16} color="#10b981" />
            </View>
            <View style={styles.pointContent}>
              <Text style={styles.pointLabel}>Départ</Text>
              <Text style={styles.pointAddress}>{mission.pickup_address}</Text>
            </View>
          </View>

          <View style={styles.routeLine} />

          <View style={styles.routePoint}>
            <View style={[styles.pointIndicator, styles.pointIndicatorEnd]}>
              <Feather name="map-pin" size={16} color="#ef4444" />
            </View>
            <View style={styles.pointContent}>
              <Text style={styles.pointLabel}>Arrivée</Text>
              <Text style={styles.pointAddress}>{mission.delivery_address}</Text>
            </View>
          </View>
        </View>

        <View style={styles.buttonContainer}>
          {!tracking ? (
            <TouchableOpacity
              style={[styles.button, styles.startButton]}
              onPress={handleStartTracking}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="white" />
              ) : (
                <>
                  <Feather name="play" size={20} color="white" />
                  <Text style={styles.buttonText}>Démarrer le tracking</Text>
                </>
              )}
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[styles.button, styles.stopButton]}
              onPress={handleStopTracking}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="white" />
              ) : (
                <>
                  <Feather name="square" size={20} color="white" />
                  <Text style={styles.buttonText}>Arrêter le tracking</Text>
                </>
              )}
            </TouchableOpacity>
          )}
        </View>

        {tracking && (
          <View style={styles.warningCard}>
            <Feather name="alert-circle" size={20} color="#f59e0b" />
            <Text style={styles.warningText}>
              Gardez l'application ouverte pendant la mission pour assurer un suivi continu
            </Text>
          </View>
        )}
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
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(55, 65, 81, 0.5)',
  },
  backButton: {
    marginRight: 16,
  },
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#9ca3af',
    marginTop: 2,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  imageContainer: {
    marginBottom: 16,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'rgba(20, 184, 166, 0.5)',
  },
  vehicleImage: {
    width: '100%',
    height: 200,
  },
  card: {
    backgroundColor: 'rgba(15, 23, 42, 0.8)',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(55, 65, 81, 0.3)',
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  statusIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 12,
  },
  statusActive: {
    backgroundColor: '#10b981',
    shadowColor: '#10b981',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 8,
  },
  statusInactive: {
    backgroundColor: '#6b7280',
  },
  statusText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
  infoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(6, 182, 212, 0.1)',
    padding: 12,
    borderRadius: 8,
  },
  infoText: {
    fontSize: 14,
    color: '#06b6d4',
    marginLeft: 8,
    flex: 1,
  },
  routeCard: {
    backgroundColor: 'rgba(15, 23, 42, 0.8)',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(55, 65, 81, 0.3)',
  },
  routeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  routeTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
    marginLeft: 12,
  },
  routePoint: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  pointIndicator: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  pointIndicatorEnd: {
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
  },
  pointContent: {
    flex: 1,
  },
  pointLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#9ca3af',
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  pointAddress: {
    fontSize: 14,
    color: 'white',
    lineHeight: 20,
  },
  routeLine: {
    width: 2,
    height: 32,
    backgroundColor: 'rgba(55, 65, 81, 0.5)',
    marginLeft: 15,
    marginVertical: 8,
  },
  buttonContainer: {
    marginBottom: 16,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    gap: 8,
  },
  startButton: {
    backgroundColor: '#10b981',
  },
  stopButton: {
    backgroundColor: '#ef4444',
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  warningCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(245, 158, 11, 0.1)',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.3)',
  },
  warningText: {
    flex: 1,
    fontSize: 14,
    color: '#f59e0b',
    marginLeft: 12,
    lineHeight: 20,
  },
});
