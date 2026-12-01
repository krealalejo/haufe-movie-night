import { act, renderHook } from '@testing-library/react';
import { TEST_SESSION } from '@/test/session';
import { sessionStore, useSession } from './store';

describe('sessionStore', () => {
  it('stores, reads and clears the session', () => {
    expect(sessionStore.get()).toBeNull();
    sessionStore.set(TEST_SESSION);
    expect(sessionStore.get()).toEqual(TEST_SESSION);
    expect(sessionStore.get()).toBe(sessionStore.get());
    sessionStore.clear();
    expect(sessionStore.get()).toBeNull();
  });

  it('ignores corrupt or incomplete data', () => {
    localStorage.setItem('movie-night:session', '{not json');
    expect(sessionStore.get()).toBeNull();
    localStorage.setItem('movie-night:session', JSON.stringify({ token: 't' }));
    expect(sessionStore.get()).toBeNull();
  });

  it('updates subscribers on change and on storage events from other tabs', () => {
    const { result } = renderHook(() => useSession());
    expect(result.current).toBeNull();

    act(() => sessionStore.set(TEST_SESSION));
    expect(result.current).toEqual(TEST_SESSION);

    act(() => {
      localStorage.removeItem('movie-night:session');
      window.dispatchEvent(new StorageEvent('storage', { key: 'movie-night:session' }));
    });
    expect(result.current).toBeNull();

    act(() => {
      localStorage.setItem('movie-night:session', JSON.stringify(TEST_SESSION));
      window.dispatchEvent(new StorageEvent('storage', { key: 'other' }));
    });
    expect(result.current).toBeNull();
  });
});
