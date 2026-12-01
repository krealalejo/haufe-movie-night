import {
  Link,
  useLoaderData,
  type ActionFunctionArgs,
  type LoaderFunctionArgs,
} from 'react-router';
import type { GroupSummary } from '../../../shared/types';
import { api } from '@/api/endpoints';
import { CreateByNameForm, createByName } from '@/components/CreateByNameForm';
import { PageHeading } from '@/components/PageHeading';
import { EmptyState } from '@/components/states';
import { usePageTitle } from '@/hooks/usePageTitle';
import { plural } from '@/lib/format';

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
    <article className="flex h-full flex-col gap-2 rounded-lg border-2 bg-card p-4 text-card-foreground">
      <h3 className="text-xl leading-snug font-semibold">
        <Link to={groupHref(group.id)} className="underline-offset-4 hover:underline">
          {group.name}
        </Link>
      </h3>
      <p className="text-muted-foreground">{plural(group.memberCount, 'member', 'members')}</p>
    </article>
  );
}

export function GroupsPage() {
  const groups = useLoaderData<GroupSummary[]>();
  usePageTitle('My groups');

  return (
    <div className="flex flex-col gap-10">
      <PageHeading>My groups</PageHeading>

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
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {groups.map((group) => (
              <li key={group.id}>
                <GroupCard group={group} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="create-heading" className="flex flex-col gap-3">
        <h2 id="create-heading" className="text-2xl font-semibold">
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
