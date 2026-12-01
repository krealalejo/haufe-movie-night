import { useId } from 'react';
import { StarIcon } from 'lucide-react';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';

export const NO_RATING = 'none';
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

const optionClass =
  'flex min-h-11 cursor-pointer items-center gap-2 rounded-md border-2 px-3 has-data-checked:border-primary has-data-checked:font-semibold';

export function StarRating({ name, label, defaultValue = null }: Readonly<StarRatingProps>) {
  const labelId = useId();
  const optionId = useId();

  return (
    <div className="flex flex-col gap-2">
      <span id={labelId} className="font-medium">
        {label}
      </span>
      <RadioGroup
        name={name}
        aria-labelledby={labelId}
        defaultValue={defaultValue === null ? NO_RATING : String(defaultValue)}
        className="flex flex-wrap gap-2"
      >
        <label htmlFor={`${optionId}-none`} className={optionClass}>
          <RadioGroupItem id={`${optionId}-none`} value={NO_RATING} />
          No rating
        </label>
        {STARS.map((stars) => (
          <label key={stars} htmlFor={`${optionId}-${stars}`} className={optionClass}>
            <RadioGroupItem id={`${optionId}-${stars}`} value={String(stars)} />
            <span aria-hidden="true" className="flex">
              {STARS.slice(0, stars).map((star) => (
                <StarIcon key={star} className="size-5 fill-current" />
              ))}
            </span>
            {starsLabel(stars)}
          </label>
        ))}
      </RadioGroup>
    </div>
  );
}
