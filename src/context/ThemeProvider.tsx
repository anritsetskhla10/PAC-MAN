import { useState, useEffect, type ReactNode } from 'react';
import { ThemeContext, defaultSettings } from './ThemeContext';
import type { ThemeSettings } from '../types';

const STORAGE_KEY = 'pacman_theme_settings_v1';

// localStorage may be unavailable (private mode, SSR, non-browser test runners).
// Fail soft instead of crashing the whole app.
const readStored = (): string | null => {
  try {
    return typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
  } catch {
    return null;
  }
};
const writeStored = (value: string): void => {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(STORAGE_KEY, value);
  } catch { /* storage unavailable */ }
};
const clearStored = (): void => {
  try {
    if (typeof localStorage !== 'undefined') localStorage.removeItem(STORAGE_KEY);
  } catch { /* storage unavailable */ }
};

export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  const [settings, setSettings] = useState<ThemeSettings>(() => {
    try {
      const saved = readStored();
      if (!saved) return defaultSettings;
      const parsed = JSON.parse(saved);
      // Merge with defaults so settings persisted under an older schema still
      // get any newly-added fields (e.g. `audio`) instead of being undefined.
      return {
        ...defaultSettings,
        ...parsed,
        audio: { ...defaultSettings.audio, ...(parsed?.audio ?? {}) },
      };
    } catch (e) {
      console.warn('Failed to parse theme settings:', e);
      return defaultSettings;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--wall-color', settings.wallColor);
    root.style.setProperty('--food-color', settings.foodColor);
    root.style.setProperty('--game-bg', settings.gameBg);

    if (settings.isDarkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [settings]);

  useEffect(() => {
    writeStored(JSON.stringify(settings));
  }, [settings]);

  const updateSetting = <K extends keyof ThemeSettings>(key: K, value: ThemeSettings[K]) => {
    setSettings((prev) => {
      if (key === 'audio' && typeof value === 'object') {
         return { ...prev, audio: { ...prev.audio, ...value } };
      }
      return { ...prev, [key]: value };
    });
  };

  const resetTheme = () => {
      setSettings(defaultSettings);
      clearStored();
  };

  return (
    <ThemeContext.Provider value={{ settings, updateSetting, resetTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};