import { useId } from 'react';
import { Form, redirect, useActionData, useNavigation } from 'react-router';
import { ApiError } from '@/api/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { announce } from '@/hooks/useAnnouncer';

export const MAX_NAME_LENGTH = 60;

export interface CreateByNameError {
  error: string;
}

interface CreateByNameFormProps {
  inputId: string;
  label: string;
  hint: string;
  submitLabel: string;
}

interface CreateByNameOptions<T> {
  request: Request;
  emptyMessage: string;
  create: (name: string) => Promise<T>;
  href: (created: T) => string;
}

export async function createByName<T extends { name: string }>({
  request,
  emptyMessage,
  create,
  href,
}: CreateByNameOptions<T>): Promise<CreateByNameError | Response> {
  const rawName = (await request.formData()).get('name');
  const name = typeof rawName === 'string' ? rawName.trim() : '';
  if (!name) {
    return { error: emptyMessage };
  }
  try {
    const created = await create(name);
    announce(`Created ${created.name}`);
    return redirect(href(created));
  } catch (error) {
    if (error instanceof ApiError) {
      return { error: error.message };
    }
    throw error;
  }
}

export function CreateByNameForm({
  inputId,
  label,
  hint,
  submitLabel,
}: Readonly<CreateByNameFormProps>) {
  const error = useActionData<CreateByNameError>()?.error;
  const navigation = useNavigation();
  const hintId = useId();
  const errorId = useId();
  const creating = navigation.state === 'submitting';

  return (
    <Form method="post" className="flex flex-col gap-2" noValidate>
      <Label htmlFor={inputId}>{label}</Label>
      <p id={hintId} className="text-meta text-muted-foreground">
        {hint}
      </p>
      <div className="flex flex-wrap gap-3">
        <Input
          id={inputId}
          name="name"
          maxLength={MAX_NAME_LENGTH}
          required
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${hintId} ${errorId}` : hintId}
          className="min-w-0 flex-1 basis-56 sm:max-w-md"
        />
        <Button type="submit" className="grow sm:grow-0" disabled={creating}>
          {creating ? 'Creating…' : submitLabel}
        </Button>
      </div>
      {error && (
        <p id={errorId} role="alert" className="font-medium text-destructive">
          {error}
        </p>
      )}
    </Form>
  );
}
