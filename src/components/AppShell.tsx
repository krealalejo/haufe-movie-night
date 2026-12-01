import { useEffect, useRef } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigation } from 'react-router';
import { Toaster } from '@/components/ui/sonner';
import { APP_NAME } from '@/hooks/usePageTitle';
import { useSession } from '@/session/store';
import { LoadingState } from './states';

export const NAV_ITEMS = [
  { to: '/', label: 'Browse' },
  { to: '/lists', label: 'Lists' },
  { to: '/tonight', label: 'Tonight' },
  { to: '/search', label: 'Search' },
  { to: '/groups', label: 'Groups' },
  { to: '/account', label: 'Account' },
] as const;

function useFocusHeadingOnNavigation() {
  const location = useLocation();
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    document.querySelector<HTMLElement>('main h1')?.focus();
  }, [location.pathname]);
}

export function AppShell() {
  const session = useSession();
  const navigation = useNavigation();
  const loading = navigation.state === 'loading';
  useFocusHeadingOnNavigation();

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only rounded-md bg-primary px-4 py-2 font-semibold text-primary-foreground focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50"
      >
        Skip to main content
      </a>
      <header className="border-b bg-background">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3">
          <Link
            to="/"
            className="inline-flex min-h-11 items-center gap-2 font-heading text-[1.375rem] font-extrabold tracking-[-0.02em] no-underline"
          >
            <svg aria-hidden="true" viewBox="0 0 32 32" className="size-8 shrink-0">
              <rect width="32" height="32" rx="6" className="fill-primary" />
              <path
                d="M8 10h16v12H8z"
                fill="none"
                strokeWidth="2.5"
                className="stroke-primary-foreground"
              />
              <path d="M14 13l5 3-5 3z" className="fill-primary-foreground" />
            </svg>
            {APP_NAME}
          </Link>
          {session && (
            <nav aria-label="Main">
              <ul className="flex flex-wrap gap-1">
                {NAV_ITEMS.map((item) => (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.to === '/'}
                      className="inline-flex min-h-11 items-center rounded-pill px-4 text-label text-muted-foreground no-underline transition-colors duration-150 ease-out hover:bg-muted hover:text-foreground aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground"
                    >
                      {item.label}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </div>
      </header>
      <main
        id="main"
        tabIndex={-1}
        aria-busy={loading || undefined}
        className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8 outline-none"
      >
        {loading && <LoadingState />}
        <Outlet />
      </main>
      <Toaster position="bottom-center" />
    </div>
  );
}
