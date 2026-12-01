import { useId, useState } from 'react';
import { Link, useFetcher } from 'react-router';
import type { ListSummary, Share } from '../../../shared/types';
import { starsLabel } from '@/components/StarRating';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { formatDate, movieHref } from '@/lib/format';
import type { FeedItemResult } from './GroupPage';

interface ShareCardProps {
  share: Share;
  lists: ListSummary[];
}

function AddToMyList({ share, lists }: Readonly<ShareCardProps>) {
  const fetcher = useFetcher<FeedItemResult>();
  const [listId, setListId] = useState<string | null>(lists[0]?.id ?? null);
  const triggerId = useId();
  const result = fetcher.data;
  const adding = fetcher.state !== 'idle';

  if (lists.length === 0) {
    return (
      <p>
        <Link to="/lists" className="font-medium underline">
          Create a list
        </Link>{' '}
        to add movies from the feed.
      </p>
    );
  }

  const items = lists.map((list) => ({ value: list.id, label: list.name }));

  return (
    <div className="flex flex-col gap-2">
      <fetcher.Form method="post" className="flex flex-wrap items-end gap-3">
        <input type="hidden" name="tmdbId" value={share.tmdbId} />
        <input type="hidden" name="title" value={share.title} />
        <div className="flex flex-col gap-2">
          <Label htmlFor={triggerId}>My list</Label>
          <Select name="listId" items={items} value={listId} onValueChange={setListId}>
            <SelectTrigger id={triggerId} className="min-h-11 min-w-56">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {items.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button type="submit" variant="outline" disabled={adding}>
          {adding ? 'Adding…' : 'Add to my list'}
          <span className="sr-only">: {share.title}</span>
        </Button>
      </fetcher.Form>
      {result && 'error' in result && (
        <p role="alert" className="font-medium text-destructive">
          {result.error}
        </p>
      )}
    </div>
  );
}

function sharedLine(share: Share): string {
  const rating = share.rating === null ? '' : `, ${starsLabel(share.rating)}`;
  return `Shared by ${share.sharedBy.name} on ${formatDate(share.sharedAt)}${rating}.`;
}

export function ShareCard({ share, lists }: Readonly<ShareCardProps>) {
  return (
    <article
      data-share={share.id}
      className="flex flex-col gap-4 rounded-lg border-2 bg-card p-4 text-card-foreground"
    >
      <div className="flex gap-4">
        {share.posterUrl ? (
          <img
            src={share.posterUrl}
            alt=""
            width={92}
            height={138}
            loading="lazy"
            className="h-auto w-24 shrink-0 self-start rounded-md"
          />
        ) : (
          <div aria-hidden="true" className="h-36 w-24 shrink-0 rounded-md bg-muted" />
        )}
        <div className="flex min-w-0 flex-col gap-2">
          <h3 className="text-xl leading-snug font-semibold">
            <Link to={movieHref(share.tmdbId)} className="underline-offset-4 hover:underline">
              {share.title}
            </Link>
          </h3>
          <p>{share.year === null ? 'Year unknown' : share.year}</p>
          <p className="font-medium">{sharedLine(share)}</p>
          {share.comment && <p className="max-w-prose italic">“{share.comment}”</p>}
        </div>
      </div>
      <AddToMyList share={share} lists={lists} />
    </article>
  );
}
