import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useRef } from 'react';
import { Link, useLoaderData, type LoaderFunctionArgs } from 'react-router';
import type { CatalogRow, MovieSummary } from '../../../shared/types';
import { api } from '@/api/endpoints';
import { MovieCard } from '@/components/MovieCard';
import { PageHeading } from '@/components/PageHeading';
import { EmptyState } from '@/components/states';
import { Button } from '@/components/ui/button';
import { usePageTitle } from '@/hooks/usePageTitle';
import { movieHref } from '@/lib/format';
import { useDisplaySettings } from '@/settings/DisplaySettingsContext';

export function catalogLoader({ request }: LoaderFunctionArgs): Promise<CatalogRow[]> {
  return api.getCatalog(request.signal);
}

function genreAnchor(row: CatalogRow): string {
  return `genre-${row.genreId}`;
}

function PosterCard({ movie }: Readonly<{ movie: MovieSummary }>) {
  return (
    <article className="flex h-full flex-col gap-2 rounded-lg border-2 bg-card p-3 text-card-foreground">
      {movie.posterUrl ? (
        <img
          src={movie.posterUrl}
          alt=""
          width={342}
          height={513}
          loading="lazy"
          className="aspect-2/3 h-auto w-full rounded-md object-cover"
        />
      ) : (
        <div aria-hidden="true" className="aspect-2/3 w-full rounded-md bg-muted" />
      )}
      <h3 className="text-xl leading-snug font-semibold">
        <Link to={movieHref(movie.tmdbId)} className="underline-offset-4 hover:underline">
          {movie.title}
        </Link>
      </h3>
      <p>{movie.year ?? 'Year unknown'}</p>
      <p>{movie.tmdbRating === null ? 'No TMDB rating' : `TMDB ${movie.tmdbRating}/10`}</p>
    </article>
  );
}

function GenreRow({ row, scrolling }: Readonly<{ row: CatalogRow; scrolling: boolean }>) {
  const listRef = useRef<HTMLUListElement>(null);
  const headingId = genreAnchor(row);

  function scroll(direction: 1 | -1) {
    const list = listRef.current;
    list?.scrollBy({ left: direction * list.clientWidth * 0.8 });
  }

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <h2 id={headingId} tabIndex={-1} className="scroll-mt-4 text-2xl font-semibold">
          {row.genre}
        </h2>
        {scrolling && (
          <div className="ml-auto hidden gap-2 md:flex">
            <Button
              variant="outline"
              aria-label={`Previous ${row.genre} movies`}
              onClick={() => scroll(-1)}
            >
              <ChevronLeft aria-hidden="true" />
              Previous
            </Button>
            <Button
              variant="outline"
              aria-label={`Next ${row.genre} movies`}
              onClick={() => scroll(1)}
            >
              Next
              <ChevronRight aria-hidden="true" />
            </Button>
          </div>
        )}
      </div>
      <ul
        ref={listRef}
        className={
          scrolling
            ? 'grid gap-4 sm:grid-cols-2 md:flex md:snap-x md:overflow-x-auto md:pb-3 motion-safe:md:scroll-smooth'
            : 'grid gap-4 sm:grid-cols-2 xl:grid-cols-3'
        }
      >
        {row.movies.map((movie) => (
          <li key={movie.tmdbId} className={scrolling ? 'md:w-56 md:shrink-0 md:snap-start' : ''}>
            {scrolling ? <PosterCard movie={movie} /> : <MovieCard movie={movie} />}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function CatalogPage() {
  usePageTitle('Browse');
  const rows = useLoaderData<CatalogRow[]>();
  const { textSize } = useDisplaySettings();
  const scrolling = textSize < 150;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <PageHeading>Browse movies</PageHeading>
        <p>
          Popular movies by genre. Open one to see its ratings, where to stream it and to add it to
          a list.
        </p>
      </div>
      {rows.length === 0 ? (
        <EmptyState title="Nothing to browse right now">
          <p>The movie database returned no movies. Try again later, or search for a title.</p>
        </EmptyState>
      ) : (
        <>
          <nav aria-label="Genres">
            <ul className="flex flex-wrap gap-2">
              {rows.map((row) => (
                <li key={row.genreId}>
                  <a
                    href={`#${genreAnchor(row)}`}
                    className="inline-flex min-h-11 items-center rounded-md border-2 px-3 font-medium hover:bg-muted"
                  >
                    {row.genre}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          {rows.map((row) => (
            <GenreRow key={row.genreId} row={row} scrolling={scrolling} />
          ))}
        </>
      )}
    </div>
  );
}
