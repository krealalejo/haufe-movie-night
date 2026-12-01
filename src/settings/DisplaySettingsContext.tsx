import { createContext, use, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  applySettings,
  loadSettings,
  prefersDark,
  resolveTheme,
  saveSettings,
  type DisplaySettings,
  type ResolvedTheme,
} from './settings';

interface DisplaySettingsValue extends DisplaySettings {
  resolvedTheme: ResolvedTheme;
  update: (changes: Partial<DisplaySettings>) => void;
}

const DisplaySettingsContext = createContext<DisplaySettingsValue | null>(null);

function useSystemDark(): boolean {
  const [dark, setDark] = useState(prefersDark);
  useEffect(() => {
    const query = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!query) {
      return;
    }
    const onChange = (event: MediaQueryListEvent) => setDark(event.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);
  return dark;
}

export function DisplaySettingsProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [settings, setSettings] = useState(loadSettings);
  const systemDark = useSystemDark();

  useEffect(() => {
    applySettings(settings, systemDark);
    saveSettings(settings);
  }, [settings, systemDark]);

  const value = useMemo<DisplaySettingsValue>(
    () => ({
      ...settings,
      resolvedTheme: resolveTheme(settings.theme, systemDark),
      update: (changes) => setSettings((current) => ({ ...current, ...changes })),
    }),
    [settings, systemDark],
  );

  return <DisplaySettingsContext value={value}>{children}</DisplaySettingsContext>;
}

export function useDisplaySettings(): DisplaySettingsValue {
  const value = use(DisplaySettingsContext);
  if (!value) {
    throw new Error('useDisplaySettings must be used inside DisplaySettingsProvider');
  }
  return value;
}
