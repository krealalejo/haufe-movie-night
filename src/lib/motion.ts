import { useRef } from 'react';
import { gsap } from 'gsap';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(useGSAP);

export { gsap, useGSAP };

export const EASE = 'power3.out';
export const DURATION = { fast: 0.2, base: 0.35, slow: 0.6 } as const;

const ENTRANCE_PROPS = 'opacity,transform';

export function motionAllowed(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function staggerFor(count: number): number {
  return Math.min(0.06, 0.5 / Math.max(count, 1));
}

export function useEntrance<T extends HTMLElement>(keys: readonly (string | number)[]) {
  const scope = useRef<T>(null);
  const seen = useRef<Set<string> | null>(null);
  const signature = keys.join('|');

  useGSAP(
    () => {
      const element = scope.current;
      if (!element) {
        return;
      }
      const current = signature === '' ? [] : signature.split('|');
      const children = Array.from(element.children) as HTMLElement[];
      if (seen.current === null) {
        seen.current = new Set(current);
        if (motionAllowed() && children.length > 0) {
          gsap.from(children, {
            opacity: 0,
            y: 16,
            duration: DURATION.base,
            ease: EASE,
            stagger: staggerFor(children.length),
            clearProps: ENTRANCE_PROPS,
          });
        }
        return;
      }
      const known = seen.current;
      const fresh = children.filter((child) => !known.has(child.dataset.key ?? ''));
      current.forEach((key) => known.add(key));
      if (motionAllowed() && fresh.length > 0) {
        gsap.from(fresh, {
          opacity: 0,
          scale: 0.96,
          duration: 0.45,
          ease: 'back.out(1.6)',
          stagger: staggerFor(fresh.length),
          clearProps: ENTRANCE_PROPS,
        });
      }
    },
    { scope, dependencies: [signature] },
  );

  return scope;
}
