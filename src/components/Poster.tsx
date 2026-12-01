import { cn } from '@/lib/utils';

export const POSTER_TONES = ['amber', 'red', 'teal', 'night'] as const;
export type PosterTone = (typeof POSTER_TONES)[number];

const TONE_CLASSES: Record<PosterTone, string> = {
  amber: 'bg-primary text-primary-foreground',
  red: 'bg-accent text-accent-foreground',
  teal: 'bg-spotlight-soft text-spotlight',
  night: 'bg-muted text-primary-ink',
};

export function toneAt(index: number): PosterTone {
  return POSTER_TONES[index % POSTER_TONES.length] ?? 'amber';
}

export function toneFor(title: string): PosterTone {
  return toneAt([...title].reduce((sum, char) => sum + (char.codePointAt(0) ?? 0), 0));
}

interface PosterProps {
  title: string;
  posterUrl: string | null;
  width: number;
  height: number;
  tone?: PosterTone;
  className?: string;
}

export function Poster({
  title,
  posterUrl,
  width,
  height,
  tone = toneFor(title),
  className,
}: Readonly<PosterProps>) {
  if (posterUrl) {
    return (
      <img
        src={posterUrl}
        alt=""
        width={width}
        height={height}
        loading="lazy"
        className={cn('block aspect-2/3 h-auto w-full object-cover', className)}
      />
    );
  }
  return (
    <div
      aria-hidden="true"
      data-tone={tone}
      className={cn(
        '@container relative flex aspect-2/3 w-full items-end overflow-hidden',
        TONE_CLASSES[tone],
        className,
      )}
    >
      <span className="absolute -top-[8%] -right-[6%] font-heading text-[90cqw] leading-none font-extrabold tracking-tighter opacity-90">
        {[...title.trim()][0]?.toUpperCase() ?? '?'}
      </span>
      <span className="relative h-[22%] w-full bg-scrim" />
    </div>
  );
}
