import { useEffect, useCallback } from 'react';

interface InspectionState {
  [key: string]: any;
}

export function useInspectionPersistence(
  missionId: string | undefined,
  type: 'departure' | 'arrival',
  state: InspectionState
) {
  const storageKey = `inspection_${type}_${missionId}`;

  const saveState = useCallback(() => {
    if (!missionId) return;

    try {
      const dataToSave = {
        ...state,
        savedAt: new Date().toISOString(),
      };
      localStorage.setItem(storageKey, JSON.stringify(dataToSave));
    } catch (error) {
      console.error('Error saving inspection state:', error);
    }
  }, [missionId, storageKey, state]);

  const loadState = useCallback((): InspectionState | null => {
    if (!missionId) return null;

    try {
      const saved = localStorage.getItem(storageKey);
      if (!saved) return null;

      const parsed = JSON.parse(saved);
      const savedAt = new Date(parsed.savedAt);
      const now = new Date();
      const hoursSinceLastSave = (now.getTime() - savedAt.getTime()) / (1000 * 60 * 60);

      if (hoursSinceLastSave > 24) {
        localStorage.removeItem(storageKey);
        return null;
      }

      return parsed;
    } catch (error) {
      console.error('Error loading inspection state:', error);
      return null;
    }
  }, [missionId, storageKey]);

  const clearState = useCallback(() => {
    if (!missionId) return;
    localStorage.removeItem(storageKey);
  }, [missionId, storageKey]);

  useEffect(() => {
    const autoSaveInterval = setInterval(() => {
      saveState();
    }, 30000);

    return () => clearInterval(autoSaveInterval);
  }, [saveState]);

  useEffect(() => {
    const handleBeforeUnload = () => {
      saveState();
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [saveState]);

  return {
    saveState,
    loadState,
    clearState,
  };
}
