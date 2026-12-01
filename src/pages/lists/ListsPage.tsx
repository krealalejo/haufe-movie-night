import { useLoaderData, type ActionFunctionArgs, type LoaderFunctionArgs } from 'react-router';
import type { ListSummary } from '../../../shared/types';
import { api } from '@/api/endpoints';
import { CreateByNameForm, createByName } from '@/components/CreateByNameForm';
import { CollectionCard } from '@/components/CollectionCard';
import { CARD, PageHeader } from '@/components/layout';
import { EmptyState } from '@/components/states';
import { usePageTitle } from '@/hooks/usePageTitle';
import { plural } from '@/lib/format';
import { cn } from '@/lib/utils';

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
    <CollectionCard name={list.name} href={listHref(list.id)}>
      <p>
        {plural(list.pendingCount, 'movie to watch', 'movies to watch')},{' '}
        {plural(list.watchedCount, 'watched', 'watched')}
      </p>
      <p className="text-meta text-muted-foreground">
        {plural(list.memberCount, 'member', 'members')}
      </p>
    </CollectionCard>
  );
}

export function ListsPage() {
  const lists = useLoaderData<ListSummary[]>();
  usePageTitle('My lists');

  return (
    <div className="flex flex-col gap-10">
      <PageHeader
        eyebrow="Watchlists"
        title="My lists"
        meta={lists.length > 0 ? plural(lists.length, 'list', 'lists') : undefined}
      />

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

      <section
        aria-labelledby="create-heading"
        className={cn(CARD, 'flex max-w-3xl flex-col gap-4 p-4 sm:p-6')}
      >
        <h2 id="create-heading" className="text-h3">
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
