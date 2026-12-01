import { useId, useRef, useState } from 'react';
import { StarIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

const STARS = [1, 2, 3, 4, 5] as const;

interface StarRatingProps {
  name: string;
  label: string;
  defaultValue?: number | null;
}

export function parseRating(value: FormDataEntryValue | null): number | null {
  const rating = Number(value);
  return Number.isInteger(rating) && rating >= 1 && rating <= 5 ? rating : null;
}

export function starsLabel(rating: number): string {
  return rating === 1 ? '1 star' : `${rating} stars`;
}

export function StarRating({ name, label, defaultValue = null }: Readonly<StarRatingProps>) {
  const labelId = useId();
  const [value, setValue] = useState<number | null>(defaultValue);
  const [hovered, setHovered] = useState<number | null>(null);
  const firstStar = useRef<HTMLInputElement>(null);
  const shown = hovered ?? value ?? 0;

  function clear() {
    setValue(null);
    firstStar.current?.focus();
  }

  return (
    <div className="flex flex-col gap-2">
      <span id={labelId} className="text-label">
        {label}
      </span>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <div
          role="radiogroup"
          aria-labelledby={labelId}
          className="flex flex-wrap items-center gap-0.5"
          onMouseLeave={() => setHovered(null)}
        >
          {STARS.map((stars) => (
            <label
              key={stars}
              className="relative flex size-11 cursor-pointer items-center justify-center rounded-sm has-focus-visible:outline-3 has-focus-visible:outline-ring"
              onMouseEnter={() => setHovered(stars)}
            >
              <input
                ref={stars === 1 ? firstStar : undefined}
                type="radio"
                name={name}
                value={stars}
                checked={value === stars}
                onChange={() => {
                  setValue(stars);
                  setHovered(null);
                }}
                className="sr-only"
              />
              <span className="sr-only">{starsLabel(stars)}</span>
              <StarIcon
                aria-hidden="true"
                strokeWidth={1.6}
                className={cn(
                  'size-7 transition-transform duration-150 ease-out',
                  stars <= shown ? 'fill-primary stroke-primary' : 'fill-none stroke-input',
                  hovered === stars && 'scale-110',
                )}
              />
            </label>
          ))}
        </div>
        <span className="text-meta font-semibold text-muted-foreground">
          {value === null ? 'No rating' : starsLabel(value)}
        </span>
        {value !== null && (
          <button
            type="button"
            onClick={clear}
            className="min-h-11 text-meta text-primary-ink underline underline-offset-4"
          >
            Clear rating
          </button>
        )}
      </div>
    </div>
  );
}
