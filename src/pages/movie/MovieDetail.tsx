import type { ReactNode } from 'react';
import type { ListSummary, MovieDetail as MovieDetailData } from '../../../shared/types';
import { RatingBadge } from '@/components/MovieCard';
import { Poster } from '@/components/Poster';
import { Providers } from '@/components/Providers';
import { Ratings } from '@/components/Ratings';
import { formatRuntime, movieHref } from '@/lib/format';
import { cn } from '@/lib/utils';
import { AddToListForm } from './AddToListForm';

interface MovieDetailProps {
  movie: MovieDetailData;
  lists: ListSummary[];
  preselectedListId: string | null;
  /** The movie's title as the page or dialog heading. */
  title: ReactNode;
  /** Heading level of the sections: `h2` on the page, `h3` in the dialog. */
  sectionHeading?: 'h2' | 'h3';
  className?: string;
}

export function movieFacts(movie: MovieDetailData): string {
  return [
    movie.year === null ? 'Year unknown' : String(movie.year),
    formatRuntime(movie.runtime) ?? 'Runtime unknown',
    movie.genres.length > 0 ? movie.genres.join(', ') : null,
  ]
    .filter(Boolean)
    .join(' · ');
}

export function MovieDetail({
  movie,
  lists,
  preselectedListId,
  title,
  sectionHeading: Section = 'h2',
  className,
}: Readonly<MovieDetailProps>) {
  const sectionTitle = 'text-h3 sm:text-h2';
  return (
    <div className={cn('@container flex flex-col gap-10', className)}>
      <div className="grid gap-6 @xl:grid-cols-[minmax(0,12rem)_minmax(0,1fr)] @3xl:grid-cols-[minmax(0,16rem)_minmax(0,1fr)] @3xl:gap-8">
        <Poster
          title={movie.title}
          posterUrl={movie.posterUrl}
          width={342}
          height={513}
          className="w-40 self-start overflow-hidden rounded-lg shadow-lift @xl:w-full contrast:border"
        />
        <div className="flex min-w-0 flex-col gap-4">
          {title}
          <p className="text-meta text-muted-foreground">{movieFacts(movie)}</p>
          <div>
            <RatingBadge
              rating={movie.tmdbRating}
              className={
                movie.tmdbRating === null ? 'bg-muted' : 'bg-primary-soft text-primary-ink'
              }
            />
          </div>
          <p className="text-body-lg">{movie.overview || 'No synopsis available.'}</p>
        </div>
      </div>

      <div className="grid gap-10 @4xl:grid-cols-2">
        <section aria-label={`Ratings for ${movie.title}`} className="flex flex-col gap-4">
          <Section className={sectionTitle}>Ratings</Section>
          <Ratings ratings={movie.ratings} />
        </section>
        <section
          aria-label={`Where to watch ${movie.title} in ${movie.region}`}
          className="flex flex-col gap-4"
        >
          <Section className={sectionTitle}>Where to watch in {movie.region}</Section>
          <Providers
            providers={movie.providers}
            link={movie.providersLink}
            region={movie.region}
            headingLevel={Section === 'h2' ? 'h3' : 'h4'}
            movieTitle={movie.title}
          />
        </section>
      </div>

      <section
        aria-label={`Add ${movie.title} to a list`}
        className="flex flex-col gap-4 rounded-lg border bg-card p-4 text-card-foreground shadow-card sm:p-6 contrast:border-foreground"
      >
        <Section className={sectionTitle}>Add to a list</Section>
        <AddToListForm
          lists={lists}
          preselectedListId={preselectedListId}
          action={movieHref(movie.tmdbId)}
        />
      </section>
    </div>
  );
}
