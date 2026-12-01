import { Link } from 'react-router';
import type { MovieSummary } from '../../shared/types';
import { movieHref } from '@/lib/format';

interface MovieCardProps {
  movie: MovieSummary;
  listId?: string | null;
}

export function MovieCard({ movie, listId }: Readonly<MovieCardProps>) {
  return (
    <article className="flex h-full gap-4 rounded-lg border-2 bg-card p-4 text-card-foreground">
      {movie.posterUrl ? (
        <img
          src={movie.posterUrl}
          alt=""
          width={92}
          height={138}
          loading="lazy"
          className="h-auto w-24 shrink-0 self-start rounded-md"
        />
      ) : (
        <div aria-hidden="true" className="h-36 w-24 shrink-0 rounded-md bg-muted" />
      )}
      <div className="flex min-w-0 flex-col gap-1">
        <h3 className="text-xl leading-snug font-semibold">
          <Link to={movieHref(movie.tmdbId, listId)} className="underline-offset-4 hover:underline">
            {movie.title}
          </Link>
        </h3>
        <p>{movie.year ?? 'Year unknown'}</p>
        <p>{movie.tmdbRating === null ? 'No TMDB rating' : `TMDB ${movie.tmdbRating}/10`}</p>
      </div>
    </article>
  );
}
