import type { ReactNode } from 'react';
import { PageHeading } from '@/components/PageHeading';
import { toneFor } from '@/components/Poster';
import { cn } from '@/lib/utils';

/** A resting card: `card` ground, `shadow-card`, `radius-lg`. */
export const CARD =
  'rounded-lg border bg-card text-card-foreground shadow-card contrast:border-foreground';

/** Section headings inside a page (`h2`). */
export const SECTION_HEADING = 'text-h3 sm:text-h2';

/** A read-only tag pill. */
export const TAG_PILL =
  'inline-flex min-h-8 items-center rounded-pill border border-border bg-secondary px-3 text-[0.9375rem] font-semibold text-secondary-foreground contrast:border-foreground';

/** A small count shown on a card, such as "2 to watch". */
export const STAT_CHIP =
  'inline-flex min-h-8 items-center rounded-pill bg-secondary px-3 text-meta text-secondary-foreground contrast:border contrast:border-foreground';

/** A selectable filter pill (link or button) with the current one filled amber. */
export const FILTER_PILL =
  'inline-flex min-h-11 items-center rounded-pill border-2 border-input px-4 font-semibold text-foreground no-underline transition-colors duration-150 ease-out hover:border-foreground aria-[current=true]:border-primary aria-[current=true]:bg-primary aria-[current=true]:text-primary-foreground';

export function Eyebrow({
  children,
  className,
}: Readonly<{ children: ReactNode; className?: string }>) {
  return <p className={cn('text-eyebrow text-primary-ink uppercase', className)}>{children}</p>;
}

interface PageHeaderProps {
  eyebrow?: ReactNode;
  title: ReactNode;
  /** One meta line under the title, facts joined with middle dots. */
  meta?: ReactNode;
  /** Actions shown beside the title on wide screens and under it on narrow ones. */
  children?: ReactNode;
}

export function PageHeader({ eyebrow, title, meta, children }: Readonly<PageHeaderProps>) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
      <div className="flex min-w-0 flex-col gap-2">
        {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
        <PageHeading>{title}</PageHeading>
        {meta && <p className="text-meta text-muted-foreground">{meta}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-3">{children}</div>}
    </div>
  );
}

/** A round initial in one of the poster tones, for members. */
export function Avatar({ name, className }: Readonly<{ name: string; className?: string }>) {
  const tone = toneFor(name);
  const tones = {
    amber: 'bg-primary text-primary-foreground',
    red: 'bg-accent text-accent-foreground',
    teal: 'bg-spotlight-soft text-spotlight',
    night: 'bg-muted text-primary-ink',
  } as const;
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex size-10 shrink-0 items-center justify-center rounded-pill font-heading text-[1.125rem] font-extrabold contrast:border',
        tones[tone],
        className,
      )}
    >
      {[...name.trim()][0]?.toUpperCase() ?? '?'}
    </span>
  );
}
