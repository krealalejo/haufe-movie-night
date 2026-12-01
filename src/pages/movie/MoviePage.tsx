import { useLoaderData, type ActionFunctionArgs, type LoaderFunctionArgs } from 'react-router';
import type { ListSummary, MovieDetail } from '../../../shared/types';
import { ApiError } from '@/api/client';
import { api } from '@/api/endpoints';
import { PageHeading } from '@/components/PageHeading';
import { Providers } from '@/components/Providers';
import { Ratings } from '@/components/Ratings';
import { announce } from '@/hooks/useAnnouncer';
import { usePageTitle } from '@/hooks/usePageTitle';
import { formatRuntime } from '@/lib/format';
import { AddToListForm } from './AddToListForm';

interface MovieData {
  movie: MovieDetail;
  lists: ListSummary[];
  preselectedListId: string | null;
}

export type AddToListResult = { added: string } | { error: string };

function parseTmdbId(value: string | undefined): number {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw new Response('Movie not found', { status: 404 });
  }
  return id;
}

export async function movieLoader({ params, request }: LoaderFunctionArgs): Promise<MovieData> {
  const tmdbId = parseTmdbId(params.tmdbId);
  const [movie, lists] = await Promise.all([
    api.getMovie(tmdbId, request.signal),
    api.getLists(request.signal),
  ]);
  return { movie, lists, preselectedListId: new URL(request.url).searchParams.get('list') };
}

export async function movieAction({
  params,
  request,
}: ActionFunctionArgs): Promise<AddToListResult> {
  const tmdbId = parseTmdbId(params.tmdbId);
  const form = await request.formData();
  const listId = form.get('listId');
  const note = form.get('note');
  if (typeof listId !== 'string' || !listId) {
    return { error: 'Choose a list.' };
  }
  const tags = form.getAll('tags').filter((tag): tag is string => typeof tag === 'string');
  try {
    const list = await api.addListItem(listId, {
      tmdbId,
      tags,
      note: typeof note === 'string' ? note.trim() : '',
    });
    announce(`Added to ${list.name}`);
    return { added: list.name };
  } catch (error) {
    if (error instanceof ApiError) {
      return { error: error.message };
    }
    throw error;
  }
}

export function MoviePage() {
  const { movie, lists, preselectedListId } = useLoaderData<MovieData>();
  usePageTitle(movie.title);
  const runtime = formatRuntime(movie.runtime);

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-8 md:flex-row">
        {movie.posterUrl && (
          <img
            src={movie.posterUrl}
            alt={`Poster for ${movie.title}`}
            width={342}
            height={513}
            className="h-auto w-full max-w-64 self-start rounded-lg"
          />
        )}
        <div className="flex flex-col gap-6">
          <PageHeading>{movie.title}</PageHeading>
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
            <dt className="font-semibold">Year</dt>
            <dd>{movie.year ?? 'Unknown'}</dd>
            <dt className="font-semibold">Runtime</dt>
            <dd>{runtime ?? 'Unknown'}</dd>
            <dt className="font-semibold">Genres</dt>
            <dd>{movie.genres.length > 0 ? movie.genres.join(', ') : 'Unknown'}</dd>
          </dl>
          <section aria-labelledby="synopsis-heading" className="flex flex-col gap-2">
            <h2 id="synopsis-heading" className="text-2xl font-semibold">
              Synopsis
            </h2>
            <p>{movie.overview || 'No synopsis available.'}</p>
          </section>
        </div>
      </div>

      <section aria-labelledby="ratings-heading" className="flex flex-col gap-3">
        <h2 id="ratings-heading" className="text-2xl font-semibold">
          Ratings
        </h2>
        <Ratings ratings={movie.ratings} />
      </section>

      <section aria-labelledby="watch-heading" className="flex flex-col gap-3">
        <h2 id="watch-heading" className="text-2xl font-semibold">
          Where to watch in {movie.region}
        </h2>
        <Providers providers={movie.providers} link={movie.providersLink} region={movie.region} />
      </section>

      <section aria-labelledby="add-heading" className="flex flex-col gap-3">
        <h2 id="add-heading" className="text-2xl font-semibold">
          Add to a list
        </h2>
        <AddToListForm lists={lists} preselectedListId={preselectedListId} />
      </section>
    </div>
  );
}
