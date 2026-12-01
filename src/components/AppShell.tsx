import { useEffect, useRef, useState, type RefObject } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigation } from 'react-router';
import {
  ClapperboardIcon,
  CircleUserIcon,
  ListVideoIcon,
  PopcornIcon,
  SearchIcon,
  UsersIcon,
} from 'lucide-react';
import { Toaster } from '@/components/ui/sonner';
import { APP_NAME } from '@/hooks/usePageTitle';
import { DURATION, EASE, gsap, motionAllowed, useGSAP } from '@/lib/motion';
import { useSession } from '@/session/store';
import { MovieDialog } from './MovieDialog';

export const NAV_ITEMS = [
  { to: '/', label: 'Browse', icon: ClapperboardIcon },
  { to: '/lists', label: 'Lists', icon: ListVideoIcon },
  { to: '/tonight', label: 'Tonight', icon: PopcornIcon },
  { to: '/search', label: 'Search', icon: SearchIcon },
  { to: '/groups', label: 'Groups', icon: UsersIcon },
  { to: '/account', label: 'Account', icon: CircleUserIcon },
] as const;

/** On narrow screens the nav scrolls sideways; keep the current page's pill in view. */
function useCurrentNavItemInView(navRef: RefObject<HTMLElement | null>, pathname: string) {
  useEffect(() => {
    navRef.current
      ?.querySelector<HTMLElement>('[aria-current="page"]')
      ?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  }, [navRef, pathname]);
}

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

function useScrolled(): boolean {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  return scrolled;
}

const DESKTOP = '(min-width: 48rem)';

function useNavIndicator(trackRef: RefObject<HTMLDivElement | null>, pathname: string) {
  const indicatorRef = useRef<HTMLSpanElement>(null);
  const placed = useRef(false);

  useGSAP(
    () => {
      const track = trackRef.current;
      const indicator = indicatorRef.current;
      if (!track || !indicator || !motionAllowed()) {
        return;
      }

      const place = (animate: boolean) => {
        const current = track.querySelector<HTMLElement>('[aria-current="page"]');
        if (!window.matchMedia(DESKTOP).matches || !current) {
          track.removeAttribute('data-indicator');
          gsap.set(indicator, { opacity: 0 });
          placed.current = false;
          return;
        }
        const box = track.getBoundingClientRect();
        const rect = current.getBoundingClientRect();
        const target = {
          x: rect.left - box.left,
          y: rect.top - box.top,
          width: rect.width,
          height: rect.height,
          opacity: 1,
        };
        if (animate && placed.current) {
          gsap.to(indicator, { ...target, duration: DURATION.base, ease: EASE });
        } else {
          gsap.set(indicator, target);
        }
        placed.current = true;
        track.dataset.indicator = 'ready';
      };

      place(true);
      const onResize = () => place(false);
      const observer =
        typeof ResizeObserver === 'function' ? new ResizeObserver(onResize) : undefined;
      observer?.observe(track);
      window.addEventListener('resize', onResize);
      return () => {
        observer?.disconnect();
        window.removeEventListener('resize', onResize);
      };
    },
    { dependencies: [pathname] },
  );

  return indicatorRef;
}

function NavigationProgress({ loading }: Readonly<{ loading: boolean }>) {
  if (!loading) {
    return null;
  }
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-50 h-1 overflow-hidden">
      <output className="sr-only">Loading…</output>
      <div
        aria-hidden="true"
        className="h-full w-1/3 bg-primary shadow-glow motion-safe:animate-[nav-progress_1.1s_ease-in-out_infinite] motion-reduce:w-full"
      />
    </div>
  );
}

export function AppShell() {
  const session = useSession();
  const navigation = useNavigation();
  const loading = navigation.state === 'loading';
  useFocusHeadingOnNavigation();
  const navRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const { pathname } = useLocation();
  const scrolled = useScrolled();
  useCurrentNavItemInView(navRef, pathname);
  const indicatorRef = useNavIndicator(trackRef, pathname);

  useGSAP(
    () => {
      if (!pageRef.current || !motionAllowed()) {
        return;
      }
      gsap.from(pageRef.current, {
        opacity: 0,
        y: 12,
        duration: DURATION.base,
        ease: EASE,
        clearProps: 'opacity,transform',
      });
    },
    { dependencies: [pathname] },
  );

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only rounded-md bg-primary px-4 py-2 font-semibold text-primary-foreground focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50"
      >
        Skip to main content
      </a>
      <NavigationProgress loading={loading} />
      <header
        data-scrolled={scrolled || undefined}
        className="sticky top-0 z-40 border-b border-transparent transition-colors duration-200 data-scrolled:border-border contrast:border-border"
      >
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-background/80 backdrop-blur-lg contrast:bg-background"
        />
        <div className="mx-auto flex w-full max-w-6xl items-center gap-x-6 px-4 py-3 sm:px-6">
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
            <nav
              ref={navRef}
              aria-label="Main"
              className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg contrast:bg-background md:static md:border-0 md:bg-transparent md:pb-0 md:backdrop-blur-none"
            >
              <div ref={trackRef} className="group/nav relative">
                <span
                  ref={indicatorRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 left-0 hidden rounded-pill bg-primary opacity-0 md:block"
                />
                <ul className="relative flex overflow-x-auto [scrollbar-width:none] md:gap-1 md:overflow-visible">
                  {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
                    <li key={to} className="min-w-fit flex-1 md:flex-none">
                      <NavLink
                        to={to}
                        end={to === '/'}
                        className="flex min-h-16 flex-col items-center justify-center gap-1 px-0.5 text-[0.75rem] tracking-tight font-semibold text-muted-foreground no-underline transition-colors duration-150 ease-out hover:text-foreground aria-[current=page]:text-primary-ink md:inline-flex md:min-h-11 md:flex-row md:rounded-pill md:px-4 md:text-label md:hover:bg-muted md:aria-[current=page]:bg-primary md:aria-[current=page]:text-primary-foreground md:group-data-[indicator=ready]/nav:aria-[current=page]:bg-transparent md:group-data-[indicator=ready]/nav:hover:aria-[current=page]:bg-transparent"
                      >
                        <Icon aria-hidden="true" className="size-6 shrink-0 md:hidden" />
                        {label}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </div>
            </nav>
          )}
        </div>
      </header>
      <main
        id="main"
        tabIndex={-1}
        aria-busy={loading || undefined}
        className={
          session
            ? 'mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 pt-6 pb-28 outline-none sm:px-6 sm:pt-8 md:pb-8'
            : 'mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-6 outline-none sm:px-6 sm:py-8'
        }
      >
        <div ref={pageRef} className="flex flex-1 flex-col gap-6">
          <Outlet />
        </div>
      </main>
      {session && <MovieDialog />}
      <Toaster position="bottom-center" mobileOffset={{ bottom: session ? 96 : 16 }} />
    </div>
  );
}
