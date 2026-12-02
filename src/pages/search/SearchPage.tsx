import { Form, useLoaderData, useNavigation, type LoaderFunctionArgs } from 'react-router';
import type { MovieSummary } from '../../../shared/types';
import { api } from '@/api/endpoints';
import { MovieCard } from '@/components/MovieCard';
import { PageHeading } from '@/components/PageHeading';
import { EmptyState } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { usePageTitle } from '@/hooks/usePageTitle';
import { useEntrance } from '@/lib/motion';

function ResultList({
  results,
  listId,
}: Readonly<{ results: MovieSummary[]; listId: string | null }>) {
  const listRef = useEntrance<HTMLUListElement>(results.map((movie) => movie.tmdbId));
  return (
    <ul ref={listRef} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {results.map((movie) => (
        <li key={movie.tmdbId} data-key={movie.tmdbId}>
          <MovieCard movie={movie} listId={listId} />
        </li>
      ))}
    </ul>
  );
}

interface SearchData {
  query: string;
  listId: string | null;
  results: MovieSummary[] | null;
}

export async function searchLoader({ request }: LoaderFunctionArgs): Promise<SearchData> {
  const params = new URL(request.url).searchParams;
  const query = (params.get('q') ?? '').trim();
  const listId = params.get('list');
  if (!query) {
    return { query, listId, results: null };
  }
  return { query, listId, results: await api.searchMovies(query, request.signal) };
}

function resultCount(count: number): string {
  return count === 1 ? '1 movie found' : `${count} movies found`;
}

export function SearchPage() {
  const { query, listId, results } = useLoaderData<SearchData>();
  const navigation = useNavigation();
  const searching = navigation.state === 'loading' && navigation.location.pathname === '/search';
  usePageTitle(query ? `Search: ${query}` : 'Search');

  return (
    <div className="flex flex-col gap-8">
      <PageHeading>Search movies</PageHeading>
      <Form method="get" role="search" className="flex flex-col gap-2">
        <Label htmlFor="search-query">Movie title</Label>
        <div className="flex flex-wrap gap-3">
          <Input
            key={query}
            id="search-query"
            type="search"
            name="q"
            defaultValue={query}
            maxLength={100}
            required
            className="min-w-0 flex-1 basis-56 sm:max-w-xl"
          />
          {listId && <input type="hidden" name="list" value={listId} />}
          <Button type="submit" className="grow sm:grow-0" disabled={searching}>
            {searching ? 'Searching…' : 'Search'}
          </Button>
        </div>
      </Form>

      {results === null && (
        <p className="text-muted-foreground">
          Type a title to find a movie, its ratings and where to watch it.
        </p>
      )}

      {results !== null && (
        <section aria-labelledby="results-heading" className="flex flex-col gap-4">
          <h2 id="results-heading" className="text-h3 break-words sm:text-h2">
            Results for “{query}”
          </h2>
          <output className="text-meta text-muted-foreground">{resultCount(results.length)}</output>
          {results.length === 0 ? (
            <EmptyState title="No movies match">
              <p>Check the spelling or try a shorter title.</p>
            </EmptyState>
          ) : (
            <ResultList results={results} listId={listId} />
          )}
        </section>
      )}
    </div>
  );
}
