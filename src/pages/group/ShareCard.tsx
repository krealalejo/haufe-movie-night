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
import { StarIcon } from 'lucide-react';
import { Avatar, CARD } from '@/components/layout';
import { MovieLink } from '@/components/MovieLink';
import { Poster } from '@/components/Poster';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';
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
        <Link to="/lists" className="font-semibold text-primary-ink underline">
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
        <div className="flex min-w-0 flex-1 basis-56 flex-col gap-2 sm:flex-none">
          <Label htmlFor={triggerId}>My list</Label>
          <Select name="listId" items={items} value={listId} onValueChange={setListId}>
            <SelectTrigger id={triggerId} className="min-h-11 w-full sm:w-auto sm:min-w-56">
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
        <Button type="submit" variant="outline" className="grow sm:grow-0" disabled={adding}>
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
    <article data-share={share.id} className={cn(CARD, 'flex flex-col gap-4 p-4 sm:p-5')}>
      <div className="flex items-center gap-3">
        <Avatar name={share.sharedBy.name} className="size-8 text-base" />
        <p className="text-meta text-muted-foreground">{sharedLine(share)}</p>
      </div>
      <div className="flex flex-wrap gap-4 sm:gap-5">
        <Poster
          title={share.title}
          posterUrl={share.posterUrl}
          width={92}
          height={138}
          className="w-20 shrink-0 self-start overflow-hidden rounded-sm sm:w-28 contrast:border"
        />
        <div className="flex min-w-0 flex-1 basis-56 flex-col gap-2">
          <h3 className="text-h3 break-words">
            <MovieLink
              tmdbId={share.tmdbId}
              className="no-underline underline-offset-4 hover:underline"
            >
              {share.title}
            </MovieLink>
          </h3>
          <p className="text-meta text-muted-foreground">
            {share.year === null ? 'Year unknown' : share.year}
          </p>
          {share.rating !== null && <Stars rating={share.rating} />}
          {share.comment && (
            <p className="max-w-prose border-l-3 border-primary pl-3 italic">“{share.comment}”</p>
          )}
        </div>
      </div>
      <div className="border-t pt-4">
        <AddToMyList share={share} lists={lists} />
      </div>
    </article>
  );
}

function Stars({ rating }: Readonly<{ rating: number }>) {
  return (
    <p aria-hidden="true" className="flex gap-0.5 text-primary">
      {[1, 2, 3, 4, 5].map((value) => (
        <StarIcon
          key={value}
          className={cn('size-5', value <= rating ? 'fill-current' : 'text-input')}
        />
      ))}
    </p>
  );
}
