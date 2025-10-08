import * as Location from 'expo-location';
import { supabase } from '../lib/supabase';

interface TrackingPosition {
  mission_id: string;
  latitude: number;
  longitude: number;
  speed: number;
  heading: number;
  accuracy: number;
  altitude: number;
  recorded_at: string;
}

let trackingInterval: NodeJS.Timeout | null = null;
let currentMissionId: string | null = null;
let sessionId: string | null = null;

export const startTracking = async (missionId: string, driverId: string): Promise<boolean> => {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      console.error('Location permission not granted');
      return false;
    }

    const { data: session, error: sessionError } = await supabase
      .from('mission_tracking_sessions')
      .insert({
        mission_id: missionId,
        driver_id: driverId,
        status: 'active',
      })
      .select()
      .single();

    if (sessionError) {
      console.error('Error creating tracking session:', sessionError);
      return false;
    }

    sessionId = session.id;
    currentMissionId = missionId;

    trackingInterval = setInterval(async () => {
      await sendPosition(missionId);
    }, 2000);

    console.log('GPS tracking started for mission:', missionId);
    return true;
  } catch (error) {
    console.error('Error starting tracking:', error);
    return false;
  }
};

export const stopTracking = async (): Promise<void> => {
  if (trackingInterval) {
    clearInterval(trackingInterval);
    trackingInterval = null;
  }

  if (sessionId) {
    try {
      await supabase
        .from('mission_tracking_sessions')
        .update({
          status: 'completed',
          ended_at: new Date().toISOString(),
        })
        .eq('id', sessionId);
    } catch (error) {
      console.error('Error stopping tracking session:', error);
    }
  }

  currentMissionId = null;
  sessionId = null;
  console.log('GPS tracking stopped');
};

const sendPosition = async (missionId: string): Promise<void> => {
  try {
    const location = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.High,
    });

    const position: TrackingPosition = {
      mission_id: missionId,
      latitude: location.coords.latitude,
      longitude: location.coords.longitude,
      speed: (location.coords.speed || 0) * 3.6,
      heading: location.coords.heading || 0,
      accuracy: location.coords.accuracy || 0,
      altitude: location.coords.altitude || 0,
      recorded_at: new Date().toISOString(),
    };

    const { error } = await supabase
      .from('mission_tracking_positions')
      .insert(position);

    if (error) {
      console.error('Error sending position:', error);
    }
  } catch (error) {
    console.error('Error getting location:', error);
  }
};

export const isTracking = (): boolean => {
  return trackingInterval !== null && currentMissionId !== null;
};

export const getCurrentMissionId = (): string | null => {
  return currentMissionId;
};
