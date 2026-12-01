import { redirect, type LoaderFunctionArgs } from 'react-router';
import { sessionStore } from './store';

export function safeNext(value: string | null | undefined): string {
  if (
    !value ||
    !value.startsWith('/') ||
    value.startsWith('//') ||
    value.includes('\\') ||
    value.startsWith('/welcome')
  ) {
    return '/';
  }
  return value;
}

export function welcomeUrl(next: string): string {
  const target = safeNext(next);
  return target === '/' ? '/welcome' : `/welcome?next=${encodeURIComponent(target)}`;
}

export function requireSession({ request }: LoaderFunctionArgs) {
  if (!sessionStore.get()) {
    const url = new URL(request.url);
    throw redirect(welcomeUrl(url.pathname + url.search));
  }
  return null;
}
