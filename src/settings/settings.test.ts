import {
  applySettings,
  DEFAULT_SETTINGS,
  loadSettings,
  prefersDark,
  resolveTheme,
  saveSettings,
} from './settings';

describe('display settings storage', () => {
  it('returns defaults when nothing or garbage is stored', () => {
    expect(DEFAULT_SETTINGS).toEqual({ textSize: 100, theme: 'dark' });
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
    localStorage.setItem('movie-night:display', '{oops');
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
    localStorage.setItem('movie-night:display', JSON.stringify({ textSize: 300, theme: 'neon' }));
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it('round-trips saved settings', () => {
    saveSettings({ textSize: 175, theme: 'contrast' });
    expect(loadSettings()).toEqual({ textSize: 175, theme: 'contrast' });
  });
});

describe('resolveTheme', () => {
  it('follows the OS only for the system theme', () => {
    expect(resolveTheme('system', true)).toBe('dark');
    expect(resolveTheme('system', false)).toBe('light');
    expect(resolveTheme('contrast', false)).toBe('contrast');
  });
});

describe('prefersDark', () => {
  it('is false when matchMedia is missing and reads it when present', () => {
    expect(prefersDark()).toBe(false);
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('dark') }));
    expect(prefersDark()).toBe(true);
  });
});

describe('applySettings', () => {
  it('sets the text scale and theme classes on the root', () => {
    const root = document.documentElement;

    expect(applySettings({ textSize: 150, theme: 'contrast' }, false)).toBe('contrast');
    expect(root.style.getPropertyValue('--text-scale')).toBe('1.5');
    expect(root).toHaveClass('dark', 'contrast');
    expect(root.style.colorScheme).toBe('dark');

    applySettings({ textSize: 100, theme: 'system' }, false);
    expect(root).not.toHaveClass('dark');
    expect(root).not.toHaveClass('contrast');
    expect(root.style.colorScheme).toBe('light');
  });
});
