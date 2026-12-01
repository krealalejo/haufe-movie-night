import { StarIcon } from 'lucide-react';
import type { MovieSummary } from '../../shared/types';
import { Poster } from '@/components/Poster';
import { QuickAdd } from '@/components/QuickAdd';
import { MovieLink } from '@/components/MovieLink';
import { cn } from '@/lib/utils';

interface RatingBadgeProps {
  rating: number | null;
  className?: string;
}

export function RatingBadge({ rating, className }: Readonly<RatingBadgeProps>) {
  const base = 'inline-flex items-center gap-1 rounded-pill py-0.5 text-sm leading-5 font-bold';
  if (rating === null) {
    return (
      <span className={cn(base, 'px-2.5 font-semibold text-muted-foreground', className)}>
        No TMDB rating
      </span>
    );
  }
  return (
    <span className={cn(base, 'pr-2.5 pl-2', className)}>
      <StarIcon aria-hidden="true" className="size-4 fill-current" />
      <span className="sr-only">TMDB rating </span>
      {rating}
      <span className="sr-only"> out of 10</span>
    </span>
  );
}

interface MovieCardProps {
  movie: MovieSummary;
  listId?: string | null;
}

export function MovieCard({ movie, listId }: Readonly<MovieCardProps>) {
  return (
    <article className="relative flex h-full flex-wrap gap-4 rounded-lg border bg-card p-4 text-card-foreground shadow-card">
      <Poster
        title={movie.title}
        posterUrl={movie.posterUrl}
        width={92}
        height={138}
        className="w-24 shrink-0 self-start overflow-hidden rounded-sm"
      />
      <div className="flex min-w-0 flex-1 basis-40 flex-col gap-2 pr-12">
        <h3 className="text-h3 break-words">
          <MovieLink
            tmdbId={movie.tmdbId}
            listId={listId}
            className="no-underline underline-offset-4 hover:underline"
          >
            {movie.title}
          </MovieLink>
        </h3>
        <p className="text-meta text-muted-foreground">{movie.year ?? 'Year unknown'}</p>
        <div className="flex flex-wrap items-center gap-2">
          <RatingBadge
            rating={movie.tmdbRating}
            className={movie.tmdbRating === null ? 'bg-muted' : 'bg-primary-soft text-primary-ink'}
          />
        </div>
      </div>
      <QuickAdd movie={movie} className="absolute top-3 right-3" />
    </article>
  );
}
