import { useId } from 'react';
import {
  Form,
  Link,
  redirect,
  useActionData,
  useLoaderData,
  useNavigation,
  type ActionFunctionArgs,
  type LoaderFunctionArgs,
} from 'react-router';
import type { ListSummary } from '../../../shared/types';
import { ApiError } from '@/api/client';
import { api } from '@/api/endpoints';
import { PageHeading } from '@/components/PageHeading';
import { EmptyState } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { announce } from '@/hooks/useAnnouncer';
import { usePageTitle } from '@/hooks/usePageTitle';

export const MAX_LIST_NAME_LENGTH = 60;

interface CreateListError {
  error: string;
}

export function listsLoader({ request }: LoaderFunctionArgs): Promise<ListSummary[]> {
  return api.getLists(request.signal);
}

export function listHref(listId: string): string {
  return `/lists/${encodeURIComponent(listId)}`;
}

export async function listsAction({
  request,
}: ActionFunctionArgs): Promise<CreateListError | Response> {
  const form = await request.formData();
  const rawName = form.get('name');
  const name = typeof rawName === 'string' ? rawName.trim() : '';
  if (!name) {
    return { error: 'Enter a name for the list.' };
  }
  try {
    const list = await api.createList(name);
    announce(`Created ${list.name}`);
    return redirect(listHref(list.id));
  } catch (error) {
    if (error instanceof ApiError) {
      return { error: error.message };
    }
    throw error;
  }
}

function plural(count: number, one: string, many: string): string {
  return count === 1 ? `1 ${one}` : `${count} ${many}`;
}

function ListCard({ list }: Readonly<{ list: ListSummary }>) {
  return (
    <article className="flex h-full flex-col gap-2 rounded-lg border-2 bg-card p-4 text-card-foreground">
      <h3 className="text-xl leading-snug font-semibold">
        <Link to={listHref(list.id)} className="underline-offset-4 hover:underline">
          {list.name}
        </Link>
      </h3>
      <p>
        {plural(list.pendingCount, 'movie to watch', 'movies to watch')},{' '}
        {plural(list.watchedCount, 'watched', 'watched')}
      </p>
      <p className="text-muted-foreground">{plural(list.memberCount, 'member', 'members')}</p>
    </article>
  );
}

function CreateListForm() {
  const error = useActionData<CreateListError>()?.error;
  const navigation = useNavigation();
  const hintId = useId();
  const errorId = useId();
  const creating = navigation.state === 'submitting';

  return (
    <Form method="post" className="flex max-w-2xl flex-col gap-2" noValidate>
      <Label htmlFor="list-name">List name</Label>
      <p id={hintId} className="text-muted-foreground">
        For example “With Sam” or “Rainy Sundays”. You can invite friends once it exists.
      </p>
      <div className="flex flex-wrap gap-3">
        <Input
          id="list-name"
          name="name"
          maxLength={MAX_LIST_NAME_LENGTH}
          required
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${hintId} ${errorId}` : hintId}
          className="max-w-md"
        />
        <Button type="submit" disabled={creating}>
          {creating ? 'Creating…' : 'Create list'}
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

export function ListsPage() {
  const lists = useLoaderData<ListSummary[]>();
  usePageTitle('My lists');

  return (
    <div className="flex flex-col gap-10">
      <PageHeading>My lists</PageHeading>

      {lists.length === 0 ? (
        <EmptyState title="No lists yet">
          <p>Create your first list below, then invite a friend and start adding movies.</p>
        </EmptyState>
      ) : (
        <section aria-labelledby="lists-heading" className="flex flex-col gap-4">
          <h2 id="lists-heading" className="sr-only">
            Your lists
          </h2>
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {lists.map((list) => (
              <li key={list.id}>
                <ListCard list={list} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="create-heading" className="flex flex-col gap-3">
        <h2 id="create-heading" className="text-2xl font-semibold">
          Create a list
        </h2>
        <CreateListForm />
      </section>
    </div>
  );
}
