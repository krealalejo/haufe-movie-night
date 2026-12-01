import { useId, useState, type KeyboardEvent } from 'react';
import { XIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export const MAX_TAGS = 8;
export const MAX_TAG_LENGTH = 24;

interface TagInputProps {
  name: string;
  label: string;
  tags: string[];
  onChange: (tags: string[]) => void;
}

function validate(tag: string, tags: string[]): string | null {
  if (!tag) {
    return 'Type a tag first.';
  }
  if (tag.length > MAX_TAG_LENGTH) {
    return `Tags must be ${MAX_TAG_LENGTH} characters or fewer.`;
  }
  if (tags.includes(tag)) {
    return `“${tag}” is already added.`;
  }
  if (tags.length >= MAX_TAGS) {
    return `Use at most ${MAX_TAGS} tags.`;
  }
  return null;
}

export function TagInput({ name, label, tags, onChange }: Readonly<TagInputProps>) {
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);
  const inputId = useId();
  const hintId = useId();
  const errorId = useId();

  function addDraft() {
    const tag = draft.trim().toLowerCase().replace(/,+$/, '').trim();
    const problem = validate(tag, tags);
    setError(problem);
    if (!problem) {
      onChange([...tags, tag]);
      setDraft('');
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault();
      addDraft();
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={inputId}>{label}</Label>
      <p id={hintId} className="text-muted-foreground">
        For example thriller, light or rewatch. Press Enter to add. Up to {MAX_TAGS} tags.
      </p>
      <div className="flex flex-wrap gap-2">
        <Input
          id={inputId}
          value={draft}
          maxLength={MAX_TAG_LENGTH + 1}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={onKeyDown}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${hintId} ${errorId}` : hintId}
          className="min-w-0 flex-1 basis-48 sm:max-w-xs sm:flex-none"
        />
        <Button type="button" variant="outline" onClick={addDraft}>
          Add tag
        </Button>
      </div>
      {error && (
        <p id={errorId} role="alert" className="font-medium text-destructive">
          {error}
        </p>
      )}
      {tags.length > 0 && (
        <ul aria-label={`${label} added`} className="flex flex-wrap gap-2">
          {tags.map((tag) => (
            <li
              key={tag}
              className="flex min-h-11 items-center gap-1 rounded-pill border border-border bg-primary-soft pr-1 pl-4 font-semibold text-primary-ink contrast:border-foreground"
            >
              {tag}
              <input type="hidden" name={name} value={tag} />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="rounded-full"
                aria-label={`Remove tag ${tag}`}
                onClick={() => onChange(tags.filter((current) => current !== tag))}
              >
                <XIcon aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
