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
import type { InvitePreview } from '../../../shared/types';
import { ApiError } from '@/api/client';
import { api } from '@/api/endpoints';
import { PageHeading } from '@/components/PageHeading';
import { Button } from '@/components/ui/button';
import { announce } from '@/hooks/useAnnouncer';
import { usePageTitle } from '@/hooks/usePageTitle';
import { listHref } from '@/pages/lists/ListsPage';

type JoinListData = { preview: InvitePreview } | { invalid: string };

interface JoinListError {
  error: string;
}

function isInvalidInvite(error: unknown): error is ApiError {
  return error instanceof ApiError && (error.status === 400 || error.status === 404);
}

export async function joinListLoader({
  params,
  request,
}: LoaderFunctionArgs): Promise<JoinListData> {
  try {
    return { preview: await api.previewListInvite(params.code ?? '', request.signal) };
  } catch (error) {
    if (isInvalidInvite(error)) {
      return { invalid: error.message };
    }
    throw error;
  }
}

export async function joinListAction({
  params,
}: ActionFunctionArgs): Promise<JoinListError | Response> {
  try {
    const list = await api.joinList(params.code ?? '');
    announce(`You joined ${list.name}`);
    return redirect(listHref(list.id));
  } catch (error) {
    if (error instanceof ApiError) {
      return { error: error.message };
    }
    throw error;
  }
}

function membersLabel(count: number): string {
  return count === 1 ? '1 member' : `${count} members`;
}

function InvalidInvite({ message }: Readonly<{ message: string }>) {
  usePageTitle('Invite not valid');
  return (
    <div className="flex flex-col gap-6">
      <PageHeading>Invite not valid</PageHeading>
      <p>{message}.</p>
      <p>Ask the friend who sent it for a new link. It may have been mistyped or cut short.</p>
      <p>
        <Link to="/" className="font-medium underline">
          Go to my lists
        </Link>
      </p>
    </div>
  );
}

function JoinInvite({ preview }: Readonly<{ preview: InvitePreview }>) {
  usePageTitle(`Join ${preview.name}`);
  const error = useActionData<JoinListError>()?.error;
  const navigation = useNavigation();
  const joining = navigation.state !== 'idle';

  return (
    <div className="flex flex-col gap-6">
      <PageHeading>Join “{preview.name}”</PageHeading>
      <p>
        You were invited to a shared watchlist with {membersLabel(preview.memberCount)}. Once you
        join, you can add movies, tag them and mark them as watched together.
      </p>
      {error && (
        <p role="alert" className="font-medium text-destructive">
          {error}
        </p>
      )}
      <Form method="post">
        <Button type="submit" disabled={joining}>
          {joining ? 'Joining…' : 'Join the list'}
        </Button>
      </Form>
    </div>
  );
}

export function JoinListPage() {
  const data = useLoaderData<JoinListData>();
  if ('invalid' in data) {
    return <InvalidInvite message={data.invalid} />;
  }
  return <JoinInvite preview={data.preview} />;
}
