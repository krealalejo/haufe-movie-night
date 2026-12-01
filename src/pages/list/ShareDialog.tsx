import { useEffect, useId, useState } from 'react';
import { Link, useFetcher } from 'react-router';
import type { GroupSummary, ListItem } from '../../../shared/types';
import { StarRating } from '@/components/StarRating';
import { LoadingState } from '@/components/states';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { ListItemResult } from './ListPage';

export const MAX_COMMENT_LENGTH = 280;

interface ShareFormProps {
  item: ListItem;
  groups: GroupSummary[];
  fetcher: ReturnType<typeof useFetcher<ListItemResult>>;
}

function ShareForm({ item, groups, fetcher }: Readonly<ShareFormProps>) {
  const [comment, setComment] = useState('');
  const commentId = useId();
  const commentHintId = useId();
  const sharing = fetcher.state !== 'idle';
  const result = fetcher.data;

  return (
    <fetcher.Form method="post" className="flex flex-col gap-6">
      <input type="hidden" name="intent" value="share" />
      <input type="hidden" name="tmdbId" value={item.tmdbId} />
      <input type="hidden" name="title" value={item.title} />
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 font-medium">Groups</legend>
        {groups.map((group) => (
          <label
            key={group.id}
            className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md border-2 px-3 has-checked:border-primary has-checked:font-semibold"
          >
            <input
              type="checkbox"
              name="groupIds"
              value={group.id}
              defaultChecked={groups.length === 1}
              className="size-5 accent-primary"
            />
            {group.name}
          </label>
        ))}
      </fieldset>
      <div className="flex flex-col gap-2">
        <Label htmlFor={commentId}>Comment (optional)</Label>
        <p id={commentHintId} className="text-muted-foreground">
          {comment.length}/{MAX_COMMENT_LENGTH} characters
        </p>
        <Textarea
          id={commentId}
          name="comment"
          value={comment}
          maxLength={MAX_COMMENT_LENGTH}
          onChange={(event) => setComment(event.target.value)}
          aria-describedby={commentHintId}
        />
      </div>
      <StarRating name="rating" label="Your rating" defaultValue={item.watched?.rating ?? null} />
      {result && 'error' in result && (
        <p role="alert" className="font-medium text-destructive">
          {result.error}
        </p>
      )}
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
        <Button type="submit" disabled={sharing}>
          {sharing ? 'Sharing…' : 'Share'}
        </Button>
      </DialogFooter>
    </fetcher.Form>
  );
}

function ShareBody({ item, fetcher }: Readonly<Omit<ShareFormProps, 'groups'>>) {
  const groupsFetcher = useFetcher<GroupSummary[]>();
  const groups = groupsFetcher.data;
  const { load } = groupsFetcher;

  useEffect(() => {
    void load('/groups');
  }, [load]);

  if (groups === undefined) {
    return <LoadingState label="Loading your groups…" />;
  }
  if (groups.length === 0) {
    return (
      <>
        <p>
          You are not in any group yet.{' '}
          <Link to="/groups" className="font-medium underline">
            Create or join a group
          </Link>{' '}
          first, then share this movie.
        </p>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>Close</DialogClose>
        </DialogFooter>
      </>
    );
  }
  return <ShareForm item={item} groups={groups} fetcher={fetcher} />;
}

export function ShareDialog({ item }: Readonly<{ item: ListItem }>) {
  const fetcher = useFetcher<ListItemResult>();
  const [open, setOpen] = useState(false);

  const [handledResult, setHandledResult] = useState<ListItemResult | undefined>();
  if (fetcher.state === 'idle' && fetcher.data !== handledResult) {
    setHandledResult(fetcher.data);
    if (fetcher.data && 'done' in fetcher.data) {
      setOpen(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="outline" />}>
        Share to groups
        <span className="sr-only">: {item.title}</span>
      </DialogTrigger>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>Share {item.title}</DialogTitle>
          <DialogDescription>
            Friends in the groups you pick will see it in their feed, with your comment and rating.
          </DialogDescription>
        </DialogHeader>
        {open && <ShareBody item={item} fetcher={fetcher} />}
      </DialogContent>
    </Dialog>
  );
}
