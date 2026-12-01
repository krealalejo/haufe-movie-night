import { useLoaderData, type ActionFunctionArgs, type LoaderFunctionArgs } from 'react-router';
import type { ListSummary, MovieDetail as MovieDetailData } from '../../../shared/types';
import { ApiError } from '@/api/client';
import { api } from '@/api/endpoints';
import { PageHeading } from '@/components/PageHeading';
import { announce } from '@/hooks/useAnnouncer';
import { usePageTitle } from '@/hooks/usePageTitle';
import { MovieDetail } from './MovieDetail';

export interface MovieData {
  movie: MovieDetailData;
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
    const title = list.items.find((item) => item.tmdbId === tmdbId)?.title;
    announce(title ? `Added ${title} to ${list.name}` : `Added to ${list.name}`);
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

  return (
    <MovieDetail
      movie={movie}
      lists={lists}
      preselectedListId={preselectedListId}
      title={<PageHeading>{movie.title}</PageHeading>}
    />
  );
}
