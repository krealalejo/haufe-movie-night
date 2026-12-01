export const TEXT_SIZES = [100, 125, 150, 175, 200] as const;
export type TextSize = (typeof TEXT_SIZES)[number];

export const THEMES = ['system', 'light', 'dark', 'contrast'] as const;
export type Theme = (typeof THEMES)[number];
export type ResolvedTheme = Exclude<Theme, 'system'>;

export interface DisplaySettings {
  textSize: TextSize;
  theme: Theme;
}

export const DEFAULT_SETTINGS: DisplaySettings = { textSize: 100, theme: 'system' };

const STORAGE_KEY = 'movie-night:display';

function isTextSize(value: unknown): value is TextSize {
  return TEXT_SIZES.includes(value as TextSize);
}

function isTheme(value: unknown): value is Theme {
  return THEMES.includes(value as Theme);
}

export function loadSettings(): DisplaySettings {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Partial<DisplaySettings>;
    return {
      textSize: isTextSize(raw.textSize) ? raw.textSize : DEFAULT_SETTINGS.textSize,
      theme: isTheme(raw.theme) ? raw.theme : DEFAULT_SETTINGS.theme,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: DisplaySettings): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
}

export function prefersDark(): boolean {
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
}

export function resolveTheme(theme: Theme, systemDark: boolean): ResolvedTheme {
  if (theme === 'system') {
    return systemDark ? 'dark' : 'light';
  }
  return theme;
}

export function applySettings(
  settings: DisplaySettings,
  systemDark: boolean,
  root: HTMLElement = document.documentElement,
): ResolvedTheme {
  const resolved = resolveTheme(settings.theme, systemDark);
  root.style.setProperty('--text-scale', String(settings.textSize / 100));
  root.classList.toggle('dark', resolved !== 'light');
  root.classList.toggle('contrast', resolved === 'contrast');
  root.style.colorScheme = resolved === 'light' ? 'light' : 'dark';
  return resolved;
}
