import { act, render, renderHook, screen } from '@testing-library/react';
import { renderApp } from '@/test/render';
import { DisplaySettingsProvider, useDisplaySettings } from './DisplaySettingsContext';
import { saveSettings } from './settings';

describe('display settings', () => {
  it('opens in Night by default and applies saved settings without a header menu', async () => {
    renderApp('/account');
    await screen.findByRole('heading', { level: 1, name: 'Account' });
    expect(document.documentElement).toHaveClass('dark');
    expect(document.documentElement).not.toHaveClass('contrast');
    expect(screen.queryByRole('button', { name: 'Display' })).not.toBeInTheDocument();
  });

  it('applies saved text size and theme on load', async () => {
    saveSettings({ textSize: 200, theme: 'contrast' });
    renderApp('/account');
    await screen.findByRole('heading', { level: 1, name: 'Account' });
    expect(document.documentElement.style.getPropertyValue('--text-scale')).toBe('2');
    expect(document.documentElement).toHaveClass('dark', 'contrast');
  });

  it('follows OS colour scheme changes for the system theme', () => {
    let listener: ((event: MediaQueryListEvent) => void) | undefined;
    const removeEventListener = vi.fn();
    vi.stubGlobal('matchMedia', () => ({
      matches: false,
      addEventListener: (_type: string, callback: (event: MediaQueryListEvent) => void) => {
        listener = callback;
      },
      removeEventListener,
    }));
    saveSettings({ textSize: 100, theme: 'system' });

    const { result, unmount } = renderHook(() => useDisplaySettings(), {
      wrapper: DisplaySettingsProvider,
    });
    expect(result.current.resolvedTheme).toBe('light');

    act(() => listener?.({ matches: true } as MediaQueryListEvent));
    expect(result.current.resolvedTheme).toBe('dark');
    expect(document.documentElement).toHaveClass('dark');

    unmount();
    expect(removeEventListener).toHaveBeenCalled();
  });

  it('requires the provider', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    function Orphan() {
      useDisplaySettings();
      return null;
    }
    expect(() => render(<Orphan />)).toThrow(
      'useDisplaySettings must be used inside DisplaySettingsProvider',
    );
  });
});
