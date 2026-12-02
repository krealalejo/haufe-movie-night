import { useEffect, useRef, useState } from 'react';
import {
  useFetcher,
  useLoaderData,
  type ActionFunctionArgs,
  type LoaderFunctionArgs,
} from 'react-router';
import type { Group, ListSummary, Share } from '../../../shared/types';
import { ApiError } from '@/api/client';
import { api } from '@/api/endpoints';
import { MembersSection } from '@/components/MembersSection';
import { PageHeader, SECTION_HEADING } from '@/components/layout';
import { EmptyState } from '@/components/states';
import { Button } from '@/components/ui/button';
import { announce } from '@/hooks/useAnnouncer';
import { usePageTitle } from '@/hooks/usePageTitle';
import { plural } from '@/lib/format';
import { keepPageData } from '@/lib/revalidation';
import { ShareCard } from './ShareCard';

export const FEED_PAGE_SIZE = 30;

export interface GroupData {
  group: Group;
  feed: Share[];
  lists: ListSummary[];
}

export type FeedPage = { shares: Share[] } | { error: string };

export type FeedItemResult = { done: string } | { error: string };

export async function groupLoader({ params, request }: LoaderFunctionArgs): Promise<GroupData> {
  const groupId = params.id ?? '';
  const [group, feed, lists] = await Promise.all([
    api.getGroup(groupId, request.signal),
    api.getFeed(groupId, undefined, request.signal),
    api.getLists(request.signal),
  ]);
  return { group, feed, lists };
}

export async function groupFeedLoader({ params, request }: LoaderFunctionArgs): Promise<FeedPage> {
  const before = new URL(request.url).searchParams.get('before') ?? undefined;
  try {
    return { shares: await api.getFeed(params.id ?? '', before, request.signal) };
  } catch (error) {
    if (error instanceof ApiError) {
      return { error: error.message };
    }
    throw error;
  }
}

export async function groupAction({ request }: ActionFunctionArgs): Promise<FeedItemResult> {
  const form = await request.formData();
  const listId = form.get('listId');
  const tmdbId = Number(form.get('tmdbId'));
  const title = String(form.get('title') ?? 'The movie');
  if (!Number.isInteger(tmdbId) || tmdbId <= 0) {
    throw new Response('Unknown movie', { status: 400 });
  }
  if (typeof listId !== 'string' || !listId) {
    return { error: 'Choose a list.' };
  }
  try {
    const list = await api.addListItem(listId, { tmdbId });
    const message = `Added ${title} to ${list.name}`;
    announce(message);
    return keepPageData({ done: message });
  } catch (error) {
    if (error instanceof ApiError) {
      return { error: error.message };
    }
    throw error;
  }
}

export function groupInviteUrl(inviteCode: string): string {
  return `${window.location.origin}/join/group/${inviteCode}`;
}

function feedUrl(groupId: string, before: string): string {
  return `/groups/${encodeURIComponent(groupId)}/feed?before=${encodeURIComponent(before)}`;
}

interface FeedProps {
  groupId: string;
  firstPage: Share[];
  lists: ListSummary[];
}

function Feed({ groupId, firstPage, lists }: Readonly<FeedProps>) {
  const fetcher = useFetcher<FeedPage>();
  const [older, setOlder] = useState<Share[]>([]);
  const [lastOlderSize, setLastOlderSize] = useState<number | null>(null);
  const [focusTarget, setFocusTarget] = useState<string | null>(null);
  const sectionRef = useRef<HTMLElement>(null);

  const [handledPage, setHandledPage] = useState<FeedPage | undefined>();
  const page = fetcher.data;
  if (fetcher.state === 'idle' && page !== handledPage) {
    setHandledPage(page);
    if (page && 'shares' in page) {
      setOlder([...older, ...page.shares]);
      setLastOlderSize(page.shares.length);
      setFocusTarget(page.shares[0]?.id ?? 'heading');
    }
  }

  useEffect(() => {
    if (!focusTarget) {
      return;
    }
    const selector =
      focusTarget === 'heading' ? 'h2' : `[data-share="${CSS.escape(focusTarget)}"] h3 a`;
    sectionRef.current?.querySelector<HTMLElement>(selector)?.focus();
  }, [focusTarget]);

  const firstIds = new Set(firstPage.map((share) => share.id));
  const shares = [...firstPage, ...older.filter((share) => !firstIds.has(share.id))];
  const hasMore = (lastOlderSize ?? firstPage.length) >= FEED_PAGE_SIZE;
  const oldest = shares.at(-1);
  const loading = fetcher.state !== 'idle';

  return (
    <section ref={sectionRef} aria-labelledby="feed-heading" className="flex flex-col gap-4">
      <h2 id="feed-heading" tabIndex={-1} className={SECTION_HEADING}>
        Shared movies
      </h2>
      <ul className="flex flex-col gap-4">
        {shares.map((share) => (
          <li key={share.id}>
            <ShareCard share={share} lists={lists} />
          </li>
        ))}
      </ul>
      {page && 'error' in page && (
        <p role="alert" className="font-medium text-destructive">
          {page.error}
        </p>
      )}
      {hasMore && oldest ? (
        <Button
          type="button"
          variant="outline"
          className="w-full sm:w-auto sm:self-start"
          disabled={loading}
          onClick={() => void fetcher.load(feedUrl(groupId, oldest.sharedAt))}
        >
          {loading ? 'Loading…' : 'Load older'}
        </Button>
      ) : (
        lastOlderSize !== null && (
          <p className="text-muted-foreground">That is everything shared in this group.</p>
        )
      )}
    </section>
  );
}

export function GroupPage() {
  const { group, feed, lists } = useLoaderData<GroupData>();
  usePageTitle(group.name);

  return (
    <div className="flex flex-col gap-10">
      <PageHeader
        eyebrow="Group"
        title={group.name}
        meta={plural(group.members.length, 'member', 'members')}
      />

      <div className="@container">
        <div className="grid items-start gap-10 @5xl:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
          <div className="min-w-0">
            {feed.length === 0 ? (
              <EmptyState title="Nothing shared yet">
                <p>
                  Mark a movie as watched in one of your lists, then use “Share to groups” to post
                  it here.
                </p>
              </EmptyState>
            ) : (
              <Feed key={group.id} groupId={group.id} firstPage={feed} lists={lists} />
            )}
          </div>

          <MembersSection
            className="@5xl:sticky @5xl:top-6"
            members={group.members}
            inviteUrl={groupInviteUrl(group.inviteCode)}
            inviteHint="Anyone with this link can join the group and see what it shares."
          />
        </div>
      </div>
    </div>
  );
}
