import { useCallback, useEffect, useState } from 'react';

const STORAGE_KEY = 'predictpro_festive_mood';
const CHANGE_EVENT = 'predictpro:festive-mood-changed';

export function isFestiveSeason(date: Date = new Date()): boolean {
  const month = date.getMonth(); // 0 = Jan, 11 = Dec
  const day = date.getDate();
  return month === 11 || (month === 0 && day <= 6);
}

function readStoredMood(): boolean {
  if (typeof window === 'undefined') {
    return isFestiveSeason();
  }
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'on') return true;
    if (saved === 'off') return false;
  } catch {
    // Ignore storage access errors
  }
  return isFestiveSeason();
}

export function useFestiveMood() {
  const [festiveEnabled, setFestiveEnabled] = useState<boolean>(() => readStoredMood());

  useEffect(() => {
    const sync = () => setFestiveEnabled(readStoredMood());
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) sync();
    };
    window.addEventListener(CHANGE_EVENT, sync);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(CHANGE_EVENT, sync);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const setMood = useCallback((next: boolean) => {
    setFestiveEnabled(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next ? 'on' : 'off');
    } catch {
      // Ignore storage access errors
    }
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: { enabled: next } }));
  }, []);

  const toggleFestiveMood = useCallback(() => {
    setMood(!readStoredMood());
  }, [setMood]);

  return {
    festiveEnabled,
    setFestiveEnabled: setMood,
    toggleFestiveMood,
    isSeason: isFestiveSeason(),
  };
}
