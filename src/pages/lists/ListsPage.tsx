import { useLoaderData, type ActionFunctionArgs, type LoaderFunctionArgs } from 'react-router';
import type { ListSummary } from '../../../shared/types';
import { api } from '@/api/endpoints';
import { CreateByNameForm, createByName } from '@/components/CreateByNameForm';
import { CollectionCard } from '@/components/CollectionCard';
import { CARD, PageHeader, STAT_CHIP } from '@/components/layout';
import { EmptyState } from '@/components/states';
import { usePageTitle } from '@/hooks/usePageTitle';
import { plural } from '@/lib/format';
import { useEntrance } from '@/lib/motion';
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
      <ul aria-label="Counts" className="flex flex-wrap gap-2">
        <li className={cn(STAT_CHIP, 'bg-primary-soft font-semibold text-primary-ink')}>
          {plural(list.pendingCount, 'to watch', 'to watch')}
        </li>
        <li className={STAT_CHIP}>{plural(list.watchedCount, 'watched', 'watched')}</li>
        <li className={STAT_CHIP}>{plural(list.memberCount, 'member', 'members')}</li>
      </ul>
    </CollectionCard>
  );
}

export function ListsPage() {
  const lists = useLoaderData<ListSummary[]>();
  const listRef = useEntrance<HTMLUListElement>(lists.map((list) => list.id));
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
          <ul ref={listRef} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {lists.map((list) => (
              <li key={list.id} data-key={list.id}>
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
