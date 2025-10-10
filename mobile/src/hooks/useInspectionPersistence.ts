import { useEffect, useCallback, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface InspectionState {
  [key: string]: any;
}

export function useInspectionPersistence(
  missionId: string | undefined,
  type: 'departure' | 'arrival',
  state: InspectionState
) {
  const storageKey = `inspection_${type}_${missionId}`;
  const autoSaveIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const saveState = useCallback(async () => {
    if (!missionId) return;

    try {
      const dataToSave = {
        ...state,
        savedAt: new Date().toISOString(),
      };
      await AsyncStorage.setItem(storageKey, JSON.stringify(dataToSave));
      console.log(`[Persistence] Saved inspection state for ${type}`);
    } catch (error) {
      console.error('[Persistence] Error saving inspection state:', error);
    }
  }, [missionId, storageKey, state, type]);

  const loadState = useCallback(async (): Promise<InspectionState | null> => {
    if (!missionId) return null;

    try {
      const saved = await AsyncStorage.getItem(storageKey);
      if (!saved) return null;

      const parsed = JSON.parse(saved);
      const savedAt = new Date(parsed.savedAt);
      const now = new Date();
      const hoursSinceLastSave = (now.getTime() - savedAt.getTime()) / (1000 * 60 * 60);

      if (hoursSinceLastSave > 24) {
        console.log('[Persistence] Saved state expired, clearing...');
        await AsyncStorage.removeItem(storageKey);
        return null;
      }

      console.log(`[Persistence] Loaded inspection state for ${type}`);
      return parsed;
    } catch (error) {
      console.error('[Persistence] Error loading inspection state:', error);
      return null;
    }
  }, [missionId, storageKey, type]);

  const clearState = useCallback(async () => {
    if (!missionId) return;

    try {
      await AsyncStorage.removeItem(storageKey);
      console.log(`[Persistence] Cleared inspection state for ${type}`);
    } catch (error) {
      console.error('[Persistence] Error clearing inspection state:', error);
    }
  }, [missionId, storageKey, type]);

  useEffect(() => {
    autoSaveIntervalRef.current = setInterval(() => {
      saveState();
    }, 30000);

    return () => {
      if (autoSaveIntervalRef.current) {
        clearInterval(autoSaveIntervalRef.current);
      }
    };
  }, [saveState]);

  useEffect(() => {
    return () => {
      saveState();
    };
  }, [saveState]);

  return {
    saveState,
    loadState,
    clearState,
  };
}
