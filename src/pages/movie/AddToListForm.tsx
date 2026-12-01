import { useId, useState } from 'react';
import { Link, useFetcher } from 'react-router';
import type { ListSummary } from '../../../shared/types';
import { TagInput } from '@/components/TagInput';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import type { AddToListResult } from './MoviePage';

interface AddToListFormProps {
  lists: ListSummary[];
  preselectedListId: string | null;
  /** The movie route to post to; defaults to the current route. */
  action?: string;
}

export const MAX_NOTE_LENGTH = 280;

export function AddToListForm({ lists, preselectedListId, action }: Readonly<AddToListFormProps>) {
  const fetcher = useFetcher<AddToListResult>();
  const initialList =
    lists.find((list) => list.id === preselectedListId)?.id ?? lists[0]?.id ?? null;
  const [listId, setListId] = useState<string | null>(initialList);
  const [tags, setTags] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const noteId = useId();
  const noteHintId = useId();
  const listTriggerId = useId();
  const saving = fetcher.state !== 'idle';
  const result = fetcher.data;

  const [handledResult, setHandledResult] = useState<AddToListResult | undefined>();
  if (fetcher.state === 'idle' && result !== handledResult) {
    setHandledResult(result);
    if (result && 'added' in result) {
      setTags([]);
      setNote('');
    }
  }

  if (lists.length === 0) {
    return (
      <p>
        You don’t have any lists yet.{' '}
        <Link to="/lists" className="font-semibold text-primary-ink underline">
          Create a list
        </Link>{' '}
        first, then come back to add this movie.
      </p>
    );
  }

  const items = lists.map((list) => ({ value: list.id, label: list.name }));

  return (
    <fetcher.Form method="post" action={action} className="flex max-w-2xl flex-col gap-6">
      <input type="hidden" name="intent" value="add" />
      <div className="flex flex-col gap-2">
        <Label htmlFor={listTriggerId}>List</Label>
        <Select
          name="listId"
          items={items}
          value={listId}
          onValueChange={(value) => setListId(value)}
        >
          <SelectTrigger id={listTriggerId} className="w-full sm:w-auto sm:min-w-64">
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

      <TagInput name="tags" label="Mood tags" tags={tags} onChange={setTags} />

      <div className="flex flex-col gap-2">
        <Label htmlFor={noteId}>Note (optional)</Label>
        <p id={noteHintId} className="text-muted-foreground">
          Why you want to watch it, or who suggested it. {note.length}/{MAX_NOTE_LENGTH}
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

      {result && 'error' in result && (
        <p role="alert" className="font-medium text-destructive">
          {result.error}
        </p>
      )}

      <Button type="submit" className="w-full sm:w-auto sm:self-start" disabled={saving}>
        {saving ? 'Adding…' : 'Add to list'}
      </Button>
    </fetcher.Form>
  );
}
