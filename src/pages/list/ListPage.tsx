import {
  Link,
  useLoaderData,
  useSearchParams,
  type ActionFunctionArgs,
  type LoaderFunctionArgs,
} from 'react-router';
import { PlusIcon, PopcornIcon } from 'lucide-react';
import type { ListItem, WatchList } from '../../../shared/types';
import { ApiError } from '@/api/client';
import { api } from '@/api/endpoints';
import { MembersSection } from '@/components/MembersSection';
import { PageHeading } from '@/components/PageHeading';
import { parseRating } from '@/components/StarRating';
import { EmptyState } from '@/components/states';
import { buttonVariants } from '@/components/ui/button';
import { announce } from '@/hooks/useAnnouncer';
import { usePageTitle } from '@/hooks/usePageTitle';
import { plural } from '@/lib/format';
import { uniqueTags } from '@/lib/tags';
import { cn } from '@/lib/utils';
import { ListItemCard } from './ListItemCard';

export type ListItemResult = { done: string } | { error: string };

export function listLoader({ params, request }: LoaderFunctionArgs): Promise<WatchList> {
  return api.getList(params.id ?? '', request.signal);
}

async function shareToGroups(form: FormData, tmdbId: number, title: string): Promise<string> {
  const groupIds = form.getAll('groupIds').filter((id): id is string => typeof id === 'string');
  if (groupIds.length === 0) {
    throw new ApiError(400, 'Pick at least one group.');
  }
  await api.shareMovie({
    tmdbId,
    groupIds,
    comment: String(form.get('comment') ?? '').trim(),
    rating: parseRating(form.get('rating')),
  });
  return `Shared ${title} with ${plural(groupIds.length, 'group', 'groups')}`;
}

async function runIntent(listId: string, form: FormData): Promise<string> {
  const intent = form.get('intent');
  const tmdbId = Number(form.get('tmdbId'));
  const title = String(form.get('title') ?? 'The movie');
  if (!Number.isInteger(tmdbId) || tmdbId <= 0) {
    throw new Response('Unknown movie', { status: 400 });
  }
  switch (intent) {
    case 'update': {
      const tags = form.getAll('tags').filter((tag): tag is string => typeof tag === 'string');
      const note = String(form.get('note') ?? '').trim();
      await api.updateListItem(listId, tmdbId, { tags, note });
      return `Saved changes to ${title}`;
    }
    case 'watch':
      await api.markWatched(listId, tmdbId, parseRating(form.get('rating')));
      return `${title} marked as watched`;
    case 'unwatch':
      await api.unmarkWatched(listId, tmdbId);
      return `${title} moved back to watch`;
    case 'share':
      return shareToGroups(form, tmdbId, title);
    case 'remove':
      await api.removeListItem(listId, tmdbId);
      return `${title} removed from the list`;
    default:
      throw new Response('Unknown action', { status: 400 });
  }
}

export async function listAction({ params, request }: ActionFunctionArgs): Promise<ListItemResult> {
  const form = await request.formData();
  try {
    const message = await runIntent(params.id ?? '', form);
    announce(message);
    return { done: message };
  } catch (error) {
    if (error instanceof ApiError) {
      return { error: error.message };
    }
    throw error;
  }
}

export function inviteUrl(inviteCode: string): string {
  return `${window.location.origin}/join/list/${inviteCode}`;
}

function countLabel(count: number): string {
  return count === 1 ? '1 movie' : `${count} movies`;
}

const chipClass =
  'inline-flex min-h-11 items-center rounded-full border-2 px-4 font-medium no-underline hover:bg-muted aria-[current=true]:border-primary aria-[current=true]:bg-primary aria-[current=true]:text-primary-foreground';

function TagFilter({ tags, active }: Readonly<{ tags: string[]; active: string | null }>) {
  return (
    <nav aria-label="Filter by mood" className="flex flex-col gap-2">
      <p className="font-medium">Filter by mood</p>
      <ul className="flex flex-wrap gap-2">
        <li>
          <Link
            to={{ search: '' }}
            className={chipClass}
            aria-current={active === null ? 'true' : undefined}
          >
            All moods
          </Link>
        </li>
        {tags.map((tag) => (
          <li key={tag}>
            <Link
              to={{ search: `?tag=${encodeURIComponent(tag)}` }}
              className={chipClass}
              aria-current={active === tag ? 'true' : undefined}
            >
              {tag}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

interface ItemSectionProps {
  id: string;
  title: string;
  items: ListItem[];
  listId: string;
  empty: string;
}

function ItemSection({ id, title, items, listId, empty }: Readonly<ItemSectionProps>) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-4">
      <h2 id={id} className="text-2xl font-semibold">
        {title}{' '}
        <span className="font-normal text-muted-foreground">({countLabel(items.length)})</span>
      </h2>
      {items.length === 0 ? (
        <p>{empty}</p>
      ) : (
        <ul className="flex flex-col gap-4">
          {items.map((item) => (
            <li key={item.tmdbId}>
              <ListItemCard item={item} listId={listId} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function ListPage() {
  const list = useLoaderData<WatchList>();
  const [searchParams] = useSearchParams();
  usePageTitle(list.name);

  const tags = uniqueTags(list.items);
  const requestedTag = searchParams.get('tag');
  const activeTag = requestedTag && tags.includes(requestedTag) ? requestedTag : null;
  const shown = activeTag ? list.items.filter((item) => item.tags.includes(activeTag)) : list.items;
  const pending = shown.filter((item) => item.watched === null);
  const watched = shown.filter((item) => item.watched !== null);
  const filterNote = activeTag ? ` tagged “${activeTag}”` : '';

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-4">
        <PageHeading>{list.name}</PageHeading>
        <div className="flex flex-wrap gap-3">
          <Link
            to={`/search?list=${encodeURIComponent(list.id)}`}
            className={cn(buttonVariants(), 'no-underline')}
          >
            <PlusIcon aria-hidden="true" />
            Add a movie
          </Link>
          {list.items.some((item) => item.watched === null) && (
            <Link
              to={`/tonight?list=${encodeURIComponent(list.id)}`}
              className={cn(buttonVariants({ variant: 'outline' }), 'no-underline')}
            >
              <PopcornIcon aria-hidden="true" />
              Pick for tonight
            </Link>
          )}
        </div>
      </div>

      {list.items.length === 0 ? (
        <EmptyState title="No movies yet">
          <p>Search for a movie to add it here, or invite a friend to add theirs.</p>
        </EmptyState>
      ) : (
        <>
          {tags.length > 0 && <TagFilter tags={tags} active={activeTag} />}
          <ItemSection
            id="pending-heading"
            title="To watch"
            items={pending}
            listId={list.id}
            empty={`Nothing left to watch${filterNote}.`}
          />
          <ItemSection
            id="watched-heading"
            title="Watched"
            items={watched}
            listId={list.id}
            empty={`Nothing watched yet${filterNote}.`}
          />
        </>
      )}

      <MembersSection
        members={list.members}
        inviteUrl={inviteUrl(list.inviteCode)}
        inviteHint="Anyone with this link can join the list and add movies."
      />
    </div>
  );
}
