import { redirect, type LoaderFunctionArgs } from 'react-router';
import { sessionStore } from './store';

export function safeNext(value: string | null | undefined): string {
  if (
    !value ||
    !value.startsWith('/') ||
    value.startsWith('//') ||
    value.includes('\\') ||
    value.startsWith('/login') ||
    value.startsWith('/register')
  ) {
    return '/';
  }
  return value;
}

export function authUrl(page: '/login' | '/register', next: string | null): string {
  const target = safeNext(next);
  return target === '/' ? page : `${page}?next=${encodeURIComponent(target)}`;
}

export function requireSession({ request }: LoaderFunctionArgs) {
  if (!sessionStore.get()) {
    const url = new URL(request.url);
    throw redirect(authUrl('/login', url.pathname + url.search));
  }
  return null;
}
