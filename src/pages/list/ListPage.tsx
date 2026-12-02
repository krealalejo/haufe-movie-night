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
import { Eyebrow, FILTER_PILL, PageHeader, SECTION_HEADING } from '@/components/layout';
import { parseRating } from '@/components/StarRating';
import { EmptyState } from '@/components/states';
import { buttonVariants } from '@/components/ui/button';
import { announce } from '@/hooks/useAnnouncer';
import { usePageTitle } from '@/hooks/usePageTitle';
import { plural } from '@/lib/format';
import { useEntrance } from '@/lib/motion';
import { keepPageData } from '@/lib/revalidation';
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
    const result = { done: message };
    return form.get('intent') === 'share' ? keepPageData(result) : result;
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

function TagFilter({ tags, active }: Readonly<{ tags: string[]; active: string | null }>) {
  return (
    <nav aria-label="Filter by mood" className="flex flex-col gap-3">
      <Eyebrow>Filter by mood</Eyebrow>
      <ul className="flex flex-wrap gap-2">
        <li>
          <Link
            to={{ search: '' }}
            className={FILTER_PILL}
            aria-current={active === null ? 'true' : undefined}
          >
            All moods
          </Link>
        </li>
        {tags.map((tag) => (
          <li key={tag}>
            <Link
              to={{ search: `?tag=${encodeURIComponent(tag)}` }}
              className={FILTER_PILL}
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
  const listRef = useEntrance<HTMLUListElement>(items.map((item) => item.tmdbId));
  return (
    <section aria-labelledby={id} className="flex flex-col gap-4">
      <h2 id={id} className={SECTION_HEADING}>
        {title}{' '}
        <span className="font-sans text-meta text-muted-foreground">
          ({countLabel(items.length)})
        </span>
      </h2>
      {items.length === 0 ? (
        <p className="text-muted-foreground">{empty}</p>
      ) : (
        <ul ref={listRef} className="flex flex-col gap-4">
          {items.map((item) => (
            <li key={item.tmdbId} data-key={item.tmdbId}>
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

  const pendingTotal = list.items.filter((item) => item.watched === null).length;
  const meta = [
    `${pendingTotal} to watch`,
    `${list.items.length - pendingTotal} watched`,
    plural(list.members.length, 'member', 'members'),
  ].join(' · ');

  return (
    <div className="flex flex-col gap-10">
      <PageHeader eyebrow="Watchlist" title={list.name} meta={meta}>
        <Link
          to={`/search?list=${encodeURIComponent(list.id)}`}
          className={cn(buttonVariants(), 'grow no-underline sm:grow-0')}
        >
          <PlusIcon aria-hidden="true" />
          Add a movie
        </Link>
        {pendingTotal > 0 && (
          <Link
            to={`/tonight?list=${encodeURIComponent(list.id)}`}
            className={cn(buttonVariants({ variant: 'outline' }), 'grow no-underline sm:grow-0')}
          >
            <PopcornIcon aria-hidden="true" />
            Pick for tonight
          </Link>
        )}
      </PageHeader>

      <div className="@container">
        <div className="grid items-start gap-10 @5xl:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
          <div className="flex min-w-0 flex-col gap-10">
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
          </div>

          <MembersSection
            className="@5xl:sticky @5xl:top-6"
            members={list.members}
            inviteUrl={inviteUrl(list.inviteCode)}
            inviteHint="Anyone with this link can join the list and add movies."
          />
        </div>
      </div>
    </div>
  );
}
