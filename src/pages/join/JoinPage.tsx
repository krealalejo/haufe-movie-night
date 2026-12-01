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
import { PageHeading } from '@/components/PageHeading';
import { Button } from '@/components/ui/button';
import { announce } from '@/hooks/useAnnouncer';
import { usePageTitle } from '@/hooks/usePageTitle';
import { plural } from '@/lib/format';

export interface InviteKind {
  noun: string;
  preview: (inviteCode: string, signal: AbortSignal) => Promise<InvitePreview>;
  join: (inviteCode: string) => Promise<{ id: string; name: string }>;
  href: (id: string) => string;
  describe: (members: string) => string;
  home: { to: string; label: string };
}

type JoinData = { preview: InvitePreview } | { invalid: string };

interface JoinError {
  error: string;
}

function isInvalidInvite(error: unknown): error is ApiError {
  return error instanceof ApiError && (error.status === 400 || error.status === 404);
}

export function createJoinLoader(kind: InviteKind) {
  return async ({ params, request }: LoaderFunctionArgs): Promise<JoinData> => {
    try {
      return { preview: await kind.preview(params.code ?? '', request.signal) };
    } catch (error) {
      if (isInvalidInvite(error)) {
        return { invalid: error.message };
      }
      throw error;
    }
  };
}

export function createJoinAction(kind: InviteKind) {
  return async ({ params }: ActionFunctionArgs): Promise<JoinError | Response> => {
    try {
      const joined = await kind.join(params.code ?? '');
      announce(`You joined ${joined.name}`);
      return redirect(kind.href(joined.id));
    } catch (error) {
      if (error instanceof ApiError) {
        return { error: error.message };
      }
      throw error;
    }
  };
}

function InvalidInvite({ message, kind }: Readonly<{ message: string; kind: InviteKind }>) {
  usePageTitle('Invite not valid');
  return (
    <div className="flex flex-col gap-6">
      <PageHeading>Invite not valid</PageHeading>
      <p>{message}.</p>
      <p>Ask the friend who sent it for a new link. It may have been mistyped or cut short.</p>
      <p>
        <Link to={kind.home.to} className="font-medium underline">
          {kind.home.label}
        </Link>
      </p>
    </div>
  );
}

function JoinInvite({ preview, kind }: Readonly<{ preview: InvitePreview; kind: InviteKind }>) {
  usePageTitle(`Join ${preview.name}`);
  const error = useActionData<JoinError>()?.error;
  const navigation = useNavigation();
  const joining = navigation.state !== 'idle';

  return (
    <div className="flex flex-col gap-6">
      <PageHeading>Join “{preview.name}”</PageHeading>
      <p>{kind.describe(plural(preview.memberCount, 'member', 'members'))}</p>
      {error && (
        <p role="alert" className="font-medium text-destructive">
          {error}
        </p>
      )}
      <Form method="post">
        <Button type="submit" disabled={joining}>
          {joining ? 'Joining…' : `Join the ${kind.noun}`}
        </Button>
      </Form>
    </div>
  );
}

export function JoinPage({ kind }: Readonly<{ kind: InviteKind }>) {
  const data = useLoaderData<JoinData>();
  if ('invalid' in data) {
    return <InvalidInvite message={data.invalid} kind={kind} />;
  }
  return <JoinInvite preview={data.preview} kind={kind} />;
}
