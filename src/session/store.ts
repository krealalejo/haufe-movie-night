import { useSyncExternalStore } from 'react';
import type { Session } from '../../shared/types';

const STORAGE_KEY = 'movie-night:session';
const listeners = new Set<() => void>();
let cached: { raw: string | null; session: Session | null } = { raw: null, session: null };

function isSession(value: unknown): value is Session {
  const candidate = value as Session | null;
  return (
    typeof candidate?.token === 'string' &&
    typeof candidate.member?.id === 'string' &&
    typeof candidate.member.name === 'string'
  );
}

function parse(raw: string | null): Session | null {
  try {
    const parsed: unknown = JSON.parse(raw ?? 'null');
    return isSession(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function read(): Session | null {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw === cached.raw) {
    return cached.session;
  }
  cached = { raw, session: parse(raw) };
  return cached.session;
}

function notify() {
  listeners.forEach((listener) => listener());
}

export const sessionStore = {
  get: read,
  set(session: Session) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    notify();
  },
  clear() {
    localStorage.removeItem(STORAGE_KEY);
    notify();
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY || event.key === null) {
        listener();
      }
    };
    window.addEventListener('storage', onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener('storage', onStorage);
    };
  },
};

export function useSession(): Session | null {
  return useSyncExternalStore(sessionStore.subscribe, sessionStore.get);
}
