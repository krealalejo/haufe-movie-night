import { useState } from 'react';
import {
  Form,
  redirect,
  useActionData,
  useNavigation,
  type ActionFunctionArgs,
} from 'react-router';
import { ApiError } from '@/api/client';
import { api } from '@/api/endpoints';
import { PageHeading } from '@/components/PageHeading';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { announce } from '@/hooks/useAnnouncer';
import { usePageTitle } from '@/hooks/usePageTitle';
import { useSession, sessionStore } from '@/session/store';

interface AccountActionData {
  error: string;
}

export async function accountAction({
  request,
}: ActionFunctionArgs): Promise<AccountActionData | Response> {
  const form = await request.formData();
  const intent = form.get('intent');
  if (intent === 'forget') {
    sessionStore.clear();
    announce('This browser no longer remembers you.');
    return redirect('/welcome');
  }
  if (intent === 'delete') {
    try {
      await api.deleteMe();
    } catch (error) {
      if (error instanceof ApiError) {
        return { error: error.message };
      }
      throw error;
    }
    sessionStore.clear();
    announce('Your account was deleted.');
    return redirect('/welcome');
  }
  throw new Response('Unknown action', { status: 400 });
}

export function AccountPage() {
  usePageTitle('Account');
  const session = useSession();
  const actionData = useActionData<AccountActionData>();
  const navigation = useNavigation();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const deleting = navigation.formData?.get('intent') === 'delete';

  return (
    <div className="flex flex-col gap-8">
      <PageHeading>Account</PageHeading>
      <section aria-labelledby="name-heading" className="flex flex-col gap-2">
        <h2 id="name-heading" className="text-2xl font-semibold">
          Your name
        </h2>
        <p className="text-xl">{session?.member.name}</p>
        <p className="text-muted-foreground">
          Friends see this name on the lists and groups you share with them.
        </p>
      </section>

      <section aria-labelledby="forget-heading" className="flex flex-col gap-3">
        <h2 id="forget-heading" className="text-2xl font-semibold">
          Forget me on this browser
        </h2>
        <p>
          This browser stops remembering you. Your lists and groups stay, but without a password
          there is no way to get back into this account afterwards.
        </p>
        <Form method="post">
          <input type="hidden" name="intent" value="forget" />
          <Button type="submit" variant="outline">
            Forget me on this browser
          </Button>
        </Form>
      </section>

      <section aria-labelledby="delete-heading" className="flex flex-col gap-3">
        <h2 id="delete-heading" className="text-2xl font-semibold">
          Delete my account
        </h2>
        <p>This removes your account everywhere. It cannot be undone.</p>
        {actionData?.error && (
          <p role="alert" className="font-medium text-destructive">
            {actionData.error}
          </p>
        )}
        <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
          <AlertDialogTrigger render={<Button variant="destructive" className="self-start" />}>
            Delete my account
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete your account?</AlertDialogTitle>
              <AlertDialogDescription render={<div />}>
                <p>This will:</p>
                <ul className="list-disc pl-6">
                  <li>remove your name and take you out of every list and group;</li>
                  <li>delete lists and groups where you are the only member;</li>
                  <li>delete every movie you shared to a group.</li>
                </ul>
                <p>Movies you added to lists that friends still use stay on those lists.</p>
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Keep my account</AlertDialogCancel>
              <Form method="post" onSubmit={() => setConfirmOpen(false)}>
                <input type="hidden" name="intent" value="delete" />
                <Button type="submit" variant="destructive" disabled={deleting}>
                  Yes, delete my account
                </Button>
              </Form>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </section>
    </div>
  );
}
