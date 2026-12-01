import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useRef } from 'react';
import { Link, useLoaderData, type LoaderFunctionArgs } from 'react-router';
import type { CatalogRow, MovieSummary } from '../../../shared/types';
import { api } from '@/api/endpoints';
import { MovieCard, RatingBadge } from '@/components/MovieCard';
import { Poster, toneAt, type PosterTone } from '@/components/Poster';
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

function PosterCard({ movie, tone }: Readonly<{ movie: MovieSummary; tone: PosterTone }>) {
  return (
    <article className="group relative flex h-full flex-col gap-2 rounded-lg outline-offset-4 has-focus-visible:outline-3 has-focus-visible:outline-ring">
      <div className="relative overflow-hidden rounded-lg bg-muted shadow-card transition-[translate,box-shadow] duration-200 ease-out group-focus-within:-translate-y-1 group-focus-within:shadow-lift group-hover:-translate-y-1 group-hover:shadow-lift contrast:border">
        <Poster
          title={movie.title}
          posterUrl={movie.posterUrl}
          width={342}
          height={513}
          tone={tone}
        />
        <RatingBadge
          rating={movie.tmdbRating}
          className="absolute bottom-2 left-2 bg-popover text-foreground"
        />
      </div>
      <h3 className="mt-1 text-[1.25rem] leading-[1.625rem] font-bold tracking-[-0.01em] break-words">
        <Link
          to={movieHref(movie.tmdbId)}
          className="no-underline underline-offset-4 group-hover:underline after:absolute after:inset-0 focus-visible:outline-none"
        >
          {movie.title}
        </Link>
      </h3>
      <p className="text-meta text-muted-foreground">{movie.year ?? 'Year unknown'}</p>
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
        {row.movies.map((movie, index) => (
          <li
            key={movie.tmdbId}
            className={scrolling ? 'md:w-56 md:shrink-0 md:snap-start md:pt-1' : ''}
          >
            {scrolling ? (
              <PosterCard movie={movie} tone={toneAt(index)} />
            ) : (
              <MovieCard movie={movie} />
            )}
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
