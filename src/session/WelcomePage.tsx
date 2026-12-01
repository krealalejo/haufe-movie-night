import { useId } from 'react';
import {
  Form,
  redirect,
  useActionData,
  useNavigation,
  useSearchParams,
  type ActionFunctionArgs,
  type LoaderFunctionArgs,
} from 'react-router';
import { ApiError } from '@/api/client';
import { api } from '@/api/endpoints';
import { PageHeading } from '@/components/PageHeading';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { usePageTitle } from '@/hooks/usePageTitle';
import { safeNext } from './guard';
import { sessionStore } from './store';

interface WelcomeActionData {
  error: string;
}

function nextFrom(request: Request): string {
  return safeNext(new URL(request.url).searchParams.get('next'));
}

export function welcomeLoader({ request }: LoaderFunctionArgs) {
  if (sessionStore.get()) {
    throw redirect(nextFrom(request));
  }
  return null;
}

export async function welcomeAction({
  request,
}: ActionFunctionArgs): Promise<WelcomeActionData | Response> {
  const form = await request.formData();
  const rawName = form.get('name');
  const name = typeof rawName === 'string' ? rawName.trim() : '';
  if (!name) {
    return { error: 'Enter a display name to continue.' };
  }
  try {
    sessionStore.set(await api.createMember(name));
  } catch (error) {
    if (error instanceof ApiError) {
      return { error: error.message };
    }
    throw error;
  }
  return redirect(nextFrom(request));
}

export function WelcomePage() {
  usePageTitle('Welcome');
  const actionData = useActionData<WelcomeActionData>();
  const navigation = useNavigation();
  const [searchParams] = useSearchParams();
  const errorId = useId();
  const hintId = useId();
  const submitting = navigation.state === 'submitting';
  const goingToInvite = safeNext(searchParams.get('next')).startsWith('/join/');

  return (
    <div className="flex flex-col gap-6">
      <PageHeading>Welcome to Movie Night</PageHeading>
      <p>
        Collect movies with friends, pick one for tonight in a minute, and share the ones you loved
        with the right group.
      </p>
      {goingToInvite && <p>Choose a name first, then you will join the invite you opened.</p>}
      <Form method="post" className="flex max-w-xl flex-col gap-3" noValidate>
        <Label htmlFor="display-name">Your display name</Label>
        <p id={hintId} className="text-muted-foreground">
          Friends see this name on lists and groups you share. There is no password: this browser
          remembers you.
        </p>
        <Input
          id="display-name"
          name="name"
          autoComplete="nickname"
          maxLength={40}
          required
          aria-invalid={actionData?.error ? true : undefined}
          aria-describedby={actionData?.error ? `${hintId} ${errorId}` : hintId}
        />
        {actionData?.error && (
          <p id={errorId} role="alert" className="font-medium text-destructive">
            {actionData.error}
          </p>
        )}
        <Button type="submit" className="self-start" disabled={submitting}>
          {submitting ? 'Saving…' : 'Continue'}
        </Button>
      </Form>
    </div>
  );
}
