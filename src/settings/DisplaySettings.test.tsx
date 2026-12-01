import { act, render, renderHook, screen, waitFor } from '@testing-library/react';
import { renderApp } from '@/test/render';
import { DisplaySettingsProvider, useDisplaySettings } from './DisplaySettingsContext';
import { loadSettings } from './settings';

describe('display settings', () => {
  it('changes text size and theme from the header menu and remembers them', async () => {
    const { user } = renderApp('/account');
    await screen.findByRole('heading', { level: 1, name: 'Account' });

    await user.click(screen.getByRole('button', { name: 'Display' }));
    await user.click(await screen.findByRole('menuitemradio', { name: '200%' }));
    expect(document.documentElement.style.getPropertyValue('--text-scale')).toBe('2');

    expect(screen.getByRole('menuitemradio', { name: '200%' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await user.click(screen.getByRole('menuitemradio', { name: 'High contrast' }));
    expect(document.documentElement).toHaveClass('contrast');
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());
    expect(screen.getByRole('button', { name: 'Display' })).toHaveFocus();

    expect(loadSettings()).toEqual({ textSize: 200, theme: 'contrast' });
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
