import { useLoaderData, type ActionFunctionArgs, type LoaderFunctionArgs } from 'react-router';
import type { GroupSummary } from '../../../shared/types';
import { api } from '@/api/endpoints';
import { CreateByNameForm, createByName } from '@/components/CreateByNameForm';
import { CollectionCard } from '@/components/CollectionCard';
import { CARD, PageHeader, STAT_CHIP } from '@/components/layout';
import { EmptyState } from '@/components/states';
import { usePageTitle } from '@/hooks/usePageTitle';
import { plural } from '@/lib/format';
import { useEntrance } from '@/lib/motion';
import { cn } from '@/lib/utils';

export function groupsLoader({ request }: LoaderFunctionArgs): Promise<GroupSummary[]> {
  return api.getGroups(request.signal);
}

export function groupHref(groupId: string): string {
  return `/groups/${encodeURIComponent(groupId)}`;
}

export function groupsAction({ request }: ActionFunctionArgs) {
  return createByName({
    request,
    emptyMessage: 'Enter a name for the group.',
    create: (name) => api.createGroup(name),
    href: (group) => groupHref(group.id),
  });
}

function GroupCard({ group }: Readonly<{ group: GroupSummary }>) {
  return (
    <CollectionCard name={group.name} href={groupHref(group.id)}>
      <p className="flex">
        <span className={STAT_CHIP}>{plural(group.memberCount, 'member', 'members')}</span>
      </p>
    </CollectionCard>
  );
}

export function GroupsPage() {
  const groups = useLoaderData<GroupSummary[]>();
  const listRef = useEntrance<HTMLUListElement>(groups.map((group) => group.id));
  usePageTitle('My groups');

  return (
    <div className="flex flex-col gap-10">
      <PageHeader
        eyebrow="Friends"
        title="My groups"
        meta={groups.length > 0 ? plural(groups.length, 'group', 'groups') : undefined}
      />

      {groups.length === 0 ? (
        <EmptyState title="No groups yet">
          <p>
            A group is where friends share the movies they watched. Create one below and send the
            invite link.
          </p>
        </EmptyState>
      ) : (
        <section aria-labelledby="groups-heading" className="flex flex-col gap-4">
          <h2 id="groups-heading" className="sr-only">
            Your groups
          </h2>
          <ul ref={listRef} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {groups.map((group) => (
              <li key={group.id} data-key={group.id}>
                <GroupCard group={group} />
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
          Create a group
        </h2>
        <CreateByNameForm
          inputId="group-name"
          label="Group name"
          hint="For example “Office film club” or “Family”. You can invite friends once it exists."
          submitLabel="Create group"
        />
      </section>
    </div>
  );
}
