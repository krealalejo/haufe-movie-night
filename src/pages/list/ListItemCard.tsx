import { useEffect, useId, useRef, useState, type RefObject } from 'react';
import { CheckCircle2Icon } from 'lucide-react';
import { useFetcher } from 'react-router';
import type { ListItem } from '../../../shared/types';
import { StarRating, starsLabel } from '@/components/StarRating';
import { TagInput } from '@/components/TagInput';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { CARD, TAG_PILL } from '@/components/layout';
import { MovieLink } from '@/components/MovieLink';
import { Poster } from '@/components/Poster';
import { formatDate, formatRuntime } from '@/lib/format';
import { cn } from '@/lib/utils';
import { MAX_NOTE_LENGTH } from '@/pages/movie/AddToListForm';
import type { ListItemResult } from './ListPage';
import { ShareDialog } from './ShareDialog';

type Mode = 'view' | 'edit' | 'watch';

const FIRST_FIELD = 'input:not([type=hidden]), textarea, [role=radio]';

function useModeFocus(mode: Mode, cardRef: RefObject<HTMLElement | null>) {
  const previous = useRef(mode);
  useEffect(() => {
    const left = previous.current;
    previous.current = mode;
    if (mode === left) {
      return;
    }
    const selector = mode === 'view' ? `[data-opens="${left}"]` : FIRST_FIELD;
    cardRef.current?.querySelector<HTMLElement>(selector)?.focus();
  }, [mode, cardRef]);
}

function ForTitle({ title }: Readonly<{ title: string }>) {
  return <span className="sr-only">: {title}</span>;
}

interface ListItemCardProps {
  item: ListItem;
  listId: string;
}

function ItemFields({ item }: Readonly<{ item: ListItem }>) {
  return (
    <>
      <input type="hidden" name="tmdbId" value={item.tmdbId} />
      <input type="hidden" name="title" value={item.title} />
    </>
  );
}

function facts(item: ListItem): string {
  const parts = [
    item.year === null ? 'Year unknown' : String(item.year),
    formatRuntime(item.runtime),
    item.tmdbRating === null ? null : `TMDB ${item.tmdbRating}/10`,
  ];
  return parts.filter(Boolean).join(' · ');
}

function WatchedLine({ watched }: Readonly<{ watched: NonNullable<ListItem['watched']> }>) {
  const rating = watched.rating === null ? 'no rating' : starsLabel(watched.rating);
  return (
    <p className="inline-flex items-start gap-2 self-start rounded-md bg-spotlight-soft px-3 py-1.5 font-semibold text-spotlight contrast:border">
      <CheckCircle2Icon aria-hidden="true" className="mt-1 size-5 shrink-0" />
      <span>
        Watched on {formatDate(watched.at)} by {watched.by.name}, {rating}.
      </span>
    </p>
  );
}

interface EditFormProps {
  item: ListItem;
  fetcher: ReturnType<typeof useFetcher<ListItemResult>>;
  onCancel: () => void;
}

function EditForm({ item, fetcher, onCancel }: Readonly<EditFormProps>) {
  const [tags, setTags] = useState(item.tags);
  const [note, setNote] = useState(item.note);
  const noteId = useId();
  const noteHintId = useId();
  const saving = fetcher.state !== 'idle';

  return (
    <fetcher.Form method="post" className="flex flex-col gap-4">
      <input type="hidden" name="intent" value="update" />
      <ItemFields item={item} />
      <TagInput name="tags" label="Mood tags" tags={tags} onChange={setTags} />
      <div className="flex flex-col gap-2">
        <Label htmlFor={noteId}>Note (optional)</Label>
        <p id={noteHintId} className="text-muted-foreground">
          {note.length}/{MAX_NOTE_LENGTH} characters
        </p>
        <Textarea
          id={noteId}
          name="note"
          value={note}
          maxLength={MAX_NOTE_LENGTH}
          onChange={(event) => setNote(event.target.value)}
          aria-describedby={noteHintId}
        />
      </div>
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={saving}>
          {saving ? 'Saving…' : 'Save changes'}
        </Button>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </fetcher.Form>
  );
}

function WatchForm({ item, fetcher, onCancel }: Readonly<EditFormProps>) {
  const saving = fetcher.state !== 'idle';
  return (
    <fetcher.Form method="post" className="flex flex-col gap-4">
      <input type="hidden" name="intent" value="watch" />
      <ItemFields item={item} />
      <StarRating name="rating" label={`How was ${item.title}?`} />
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={saving}>
          {saving ? 'Saving…' : 'Mark as watched'}
        </Button>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </fetcher.Form>
  );
}

function RemoveButton({ item, fetcher }: Readonly<Omit<EditFormProps, 'onCancel'>>) {
  const [open, setOpen] = useState(false);
  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger render={<Button variant="destructive" />}>
        Remove
        <ForTitle title={item.title} />
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Remove {item.title}?</AlertDialogTitle>
          <AlertDialogDescription>
            It disappears from this list for every member, with its tags, note and rating.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep it</AlertDialogCancel>
          <fetcher.Form method="post" onSubmit={() => setOpen(false)}>
            <input type="hidden" name="intent" value="remove" />
            <ItemFields item={item} />
            <Button type="submit" variant="destructive">
              Yes, remove it
            </Button>
          </fetcher.Form>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function ListItemCard({ item, listId }: Readonly<ListItemCardProps>) {
  const fetcher = useFetcher<ListItemResult>();
  const [mode, setMode] = useState<Mode>('view');
  const result = fetcher.data;
  const busy = fetcher.state !== 'idle';

  const [handledResult, setHandledResult] = useState<ListItemResult | undefined>();
  if (fetcher.state === 'idle' && result !== handledResult) {
    setHandledResult(result);
    if (result && 'done' in result) {
      setMode('view');
    }
  }

  const close = () => setMode('view');
  const cardRef = useRef<HTMLElement>(null);
  useModeFocus(mode, cardRef);

  return (
    <article ref={cardRef} className={cn(CARD, 'flex flex-col gap-4 p-4 sm:p-5')}>
      <div className="flex flex-wrap gap-4 sm:gap-5">
        <Poster
          title={item.title}
          posterUrl={item.posterUrl}
          width={92}
          height={138}
          className="w-20 shrink-0 self-start overflow-hidden rounded-sm sm:w-28 contrast:border"
        />
        <div className="flex min-w-0 flex-1 basis-56 flex-col gap-2">
          <h3 className="text-h3 break-words">
            <MovieLink
              tmdbId={item.tmdbId}
              listId={listId}
              className="no-underline underline-offset-4 hover:underline"
            >
              {item.title}
            </MovieLink>
          </h3>
          <p className="text-meta text-muted-foreground">{facts(item)}</p>
          {item.tags.length > 0 && (
            <ul aria-label="Tags" className="flex flex-wrap gap-2">
              {item.tags.map((tag) => (
                <li key={tag} className={TAG_PILL}>
                  {tag}
                </li>
              ))}
            </ul>
          )}
          {item.note && (
            <p className="max-w-prose border-l-3 border-primary pl-3 italic">“{item.note}”</p>
          )}
          <p className="text-meta text-muted-foreground">Added by {item.addedBy.name}</p>
          {item.watched && <WatchedLine watched={item.watched} />}
        </div>
      </div>

      {result && 'error' in result && (
        <p role="alert" className="font-medium text-destructive">
          {result.error}
        </p>
      )}

      {mode === 'edit' && <EditForm item={item} fetcher={fetcher} onCancel={close} />}
      {mode === 'watch' && <WatchForm item={item} fetcher={fetcher} onCancel={close} />}

      {mode === 'view' && (
        <div className="flex flex-wrap gap-2 border-t pt-4 *:grow sm:*:grow-0 [&>form>button]:w-full">
          {item.watched ? (
            <fetcher.Form method="post">
              <input type="hidden" name="intent" value="unwatch" />
              <ItemFields item={item} />
              <Button type="submit" variant="outline" disabled={busy}>
                Mark as not watched
                <ForTitle title={item.title} />
              </Button>
            </fetcher.Form>
          ) : (
            <Button type="button" data-opens="watch" onClick={() => setMode('watch')}>
              Mark as watched
              <ForTitle title={item.title} />
            </Button>
          )}
          <Button type="button" variant="outline" data-opens="edit" onClick={() => setMode('edit')}>
            Edit tags and note
            <ForTitle title={item.title} />
          </Button>
          {item.watched && <ShareDialog item={item} />}
          <RemoveButton item={item} fetcher={fetcher} />
        </div>
      )}
    </article>
  );
}
