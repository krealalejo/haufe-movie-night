import {
  Link,
  useLoaderData,
  type ActionFunctionArgs,
  type LoaderFunctionArgs,
} from 'react-router';
import type { ListSummary } from '../../../shared/types';
import { api } from '@/api/endpoints';
import { CreateByNameForm, createByName } from '@/components/CreateByNameForm';
import { PageHeading } from '@/components/PageHeading';
import { EmptyState } from '@/components/states';
import { usePageTitle } from '@/hooks/usePageTitle';
import { plural } from '@/lib/format';

export function listsLoader({ request }: LoaderFunctionArgs): Promise<ListSummary[]> {
  return api.getLists(request.signal);
}

export function listHref(listId: string): string {
  return `/lists/${encodeURIComponent(listId)}`;
}

export function listsAction({ request }: ActionFunctionArgs) {
  return createByName({
    request,
    emptyMessage: 'Enter a name for the list.',
    create: (name) => api.createList(name),
    href: (list) => listHref(list.id),
  });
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
        <CreateByNameForm
          inputId="list-name"
          label="List name"
          hint="For example “With Sam” or “Rainy Sundays”. You can invite friends once it exists."
          submitLabel="Create list"
        />
      </section>
    </div>
  );
}
