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
import { LogOutIcon } from 'lucide-react';
import { Avatar, CARD, PageHeader } from '@/components/layout';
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
import { cn } from '@/lib/utils';
import { useSession, sessionStore } from '@/session/store';

interface AccountActionData {
  error: string;
}

export async function accountAction({
  request,
}: ActionFunctionArgs): Promise<AccountActionData | Response> {
  const form = await request.formData();
  const intent = form.get('intent');
  if (intent === 'logout') {
    sessionStore.clear();
    announce('You are logged out.');
    return redirect('/login');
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
    return redirect('/login');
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

  const name = session?.member.name ?? '';

  return (
    <div className="flex flex-col gap-8">
      <PageHeader eyebrow="Settings" title="Account" />
      <div className="grid gap-6 md:grid-cols-2">
        <section
          aria-labelledby="name-heading"
          className={cn(CARD, 'flex flex-col gap-4 p-5 sm:p-6 md:col-span-2')}
        >
          <h2 id="name-heading" className="text-h3">
            Your username
          </h2>
          <div className="flex min-w-0 items-center gap-4">
            <Avatar name={name} className="size-16 text-[2rem]" />
            <p className="min-w-0 font-heading text-h2 break-words">{name}</p>
          </div>
          <p className="text-muted-foreground">
            Friends see this name on the lists and groups you share with them.
          </p>
        </section>

        <section
          aria-labelledby="logout-heading"
          className={cn(CARD, 'flex flex-col items-start gap-4 p-5 sm:p-6')}
        >
          <h2 id="logout-heading" className="text-h3">
            Log out
          </h2>
          <p className="flex-1">
            This browser stops remembering you. Your lists and groups stay; log in again with your
            username and password.
          </p>
          <Form method="post" className="w-full sm:w-auto">
            <input type="hidden" name="intent" value="logout" />
            <Button type="submit" variant="outline" className="w-full">
              <LogOutIcon aria-hidden="true" />
              Log out
            </Button>
          </Form>
        </section>

        <section
          aria-labelledby="delete-heading"
          className={cn(
            CARD,
            'flex flex-col items-start gap-4 border-destructive/50 p-5 sm:p-6 contrast:border-destructive',
          )}
        >
          <h2 id="delete-heading" className="text-h3 text-destructive">
            Delete my account
          </h2>
          <p className="flex-1">This removes your account everywhere. It cannot be undone.</p>
          {actionData?.error && (
            <p role="alert" className="font-medium text-destructive">
              {actionData.error}
            </p>
          )}
          <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
            <AlertDialogTrigger
              render={<Button variant="destructive" className="w-full sm:w-auto" />}
            >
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
    </div>
  );
}
