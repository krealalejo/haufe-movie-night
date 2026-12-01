import { useEffect, useId, useRef } from 'react';
import {
  Form,
  Link,
  redirect,
  useActionData,
  useNavigation,
  useSearchParams,
  type ActionFunctionArgs,
  type LoaderFunctionArgs,
} from 'react-router';
import type { Session } from '../../shared/types';
import { ApiError } from '@/api/client';
import { api } from '@/api/endpoints';
import { CARD, Eyebrow } from '@/components/layout';
import { PageHeading } from '@/components/PageHeading';
import { Poster } from '@/components/Poster';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { usePageTitle } from '@/hooks/usePageTitle';
import { cn } from '@/lib/utils';
import { authUrl, safeNext } from './guard';
import { sessionStore } from './store';

type Field = 'username' | 'password';
type Mode = 'login' | 'register';

export interface AuthActionData {
  fields: Partial<Record<Field, string>>;
  form?: string;
  focus?: Field;
}

const USERNAME_PATTERN = /^[\p{L}\p{N}._-]+$/u;
const PASSWORD_LENGTH_PROBLEM = 'Use 8 to 128 characters.';
const PASSWORD_MISSING_PROBLEM = 'Enter your password.';

function text(form: FormData, name: Field): string {
  const value = form.get(name);
  return typeof value === 'string' ? value : '';
}

function nextFrom(request: Request): string {
  return safeNext(new URL(request.url).searchParams.get('next'));
}

export function registerProblems(username: string, password: string): AuthActionData['fields'] {
  const fields: AuthActionData['fields'] = {};
  if (username.length < 3 || username.length > 30) {
    fields.username = 'Use 3 to 30 characters.';
  } else if (!USERNAME_PATTERN.test(username)) {
    fields.username = 'Use only letters, numbers, dots, dashes and underscores.';
  }
  if (password.length < 8 || password.length > 128) {
    fields.password = PASSWORD_LENGTH_PROBLEM;
  }
  return fields;
}

function loginProblems(username: string, password: string): AuthActionData['fields'] {
  const fields: AuthActionData['fields'] = {};
  if (!username) {
    fields.username = 'Enter your username.';
  }
  if (!password) {
    fields.password = PASSWORD_MISSING_PROBLEM;
  }
  return fields;
}

async function submit(
  request: Request,
  problems: typeof loginProblems,
  call: (username: string, password: string) => Promise<Session>,
): Promise<AuthActionData | Response> {
  const form = await request.formData();
  const username = text(form, 'username').trim();
  const password = text(form, 'password');
  const fields = problems(username, password);
  const invalid = (Object.keys(fields) as Field[])[0];
  if (invalid) {
    return { fields, focus: invalid };
  }
  try {
    sessionStore.set(await call(username, password));
  } catch (error) {
    if (error instanceof ApiError) {
      return {
        fields: {},
        form: error.message,
        focus: error.status === 409 ? 'username' : undefined,
      };
    }
    throw error;
  }
  return redirect(nextFrom(request));
}

export function authLoader({ request }: LoaderFunctionArgs) {
  if (sessionStore.get()) {
    throw redirect(nextFrom(request));
  }
  return null;
}

export function loginAction({ request }: ActionFunctionArgs) {
  return submit(request, loginProblems, api.logIn);
}

export function registerAction({ request }: ActionFunctionArgs) {
  return submit(request, registerProblems, api.register);
}

const COPY: Record<
  Mode,
  {
    title: string;
    heading: string;
    submit: string;
    pending: string;
    passwordAutoComplete: string;
    switchText: string;
    switchLink: string;
    switchTo: '/login' | '/register';
  }
> = {
  login: {
    title: 'Log in',
    heading: 'Log in to Movie Night',
    submit: 'Log in',
    pending: 'Logging in…',
    passwordAutoComplete: 'current-password',
    switchText: 'New to Movie Night?',
    switchLink: 'Create an account',
    switchTo: '/register',
  },
  register: {
    title: 'Create an account',
    heading: 'Create your Movie Night account',
    submit: 'Create account',
    pending: 'Creating account…',
    passwordAutoComplete: 'new-password',
    switchText: 'Already have an account?',
    switchLink: 'Log in',
    switchTo: '/login',
  },
};

function AuthPage({ mode }: Readonly<{ mode: Mode }>) {
  const copy = COPY[mode];
  usePageTitle(copy.title);
  const actionData = useActionData<AuthActionData>();
  const navigation = useNavigation();
  const [searchParams] = useSearchParams();
  const next = searchParams.get('next');
  const goingToInvite = safeNext(next).startsWith('/join/');
  const submitting = navigation.state === 'submitting';
  const usernameRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const ids = {
    usernameHint: useId(),
    usernameError: useId(),
    passwordHint: useId(),
    passwordError: useId(),
    form: useId(),
  };
  const fields = actionData?.fields ?? {};

  useEffect(() => {
    if (actionData?.focus === 'username') {
      usernameRef.current?.focus();
    } else if (actionData?.focus === 'password') {
      passwordRef.current?.focus();
    }
  }, [actionData]);

  function describedBy(...candidates: (string | false | undefined)[]) {
    return candidates.filter(Boolean).join(' ') || undefined;
  }

  return (
    <div className="grid items-center gap-10 py-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)] lg:gap-16 lg:py-8">
      <div className="flex flex-col gap-5">
        <Eyebrow>Your movie nights, sorted</Eyebrow>
        <PageHeading>{copy.heading}</PageHeading>
        <p className="text-body-lg">
          Collect movies with friends, pick one for tonight in a minute, and share the ones you
          loved with the right group.
        </p>
        <PosterFan />
      </div>
      <div className={cn(CARD, 'flex flex-col gap-6 p-5 sm:p-8')}>
        {goingToInvite && (
          <p className="rounded-md bg-primary-soft px-4 py-3 font-medium text-primary-ink">
            Log in or create an account first, then you will join the invite you opened.
          </p>
        )}
        <Form method="post" className="flex flex-col gap-5" noValidate>
          <div className="flex flex-col gap-2">
            <Label htmlFor="auth-username">Username</Label>
            {mode === 'register' && (
              <p id={ids.usernameHint} className="text-meta text-muted-foreground">
                Friends see it on the lists and groups you share. 3 to 30 letters, numbers, dots,
                dashes or underscores.
              </p>
            )}
            <Input
              ref={usernameRef}
              id="auth-username"
              name="username"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={30}
              required
              aria-invalid={fields.username ? true : undefined}
              aria-describedby={describedBy(
                mode === 'register' && ids.usernameHint,
                fields.username && ids.usernameError,
              )}
            />
            {fields.username && (
              <p id={ids.usernameError} className="font-medium text-destructive">
                {fields.username}
              </p>
            )}
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="auth-password">Password</Label>
            {mode === 'register' && (
              <p id={ids.passwordHint} className="text-meta text-muted-foreground">
                At least 8 characters.
              </p>
            )}
            <Input
              ref={passwordRef}
              id="auth-password"
              name="password"
              type="password"
              autoComplete={copy.passwordAutoComplete}
              maxLength={128}
              required
              aria-invalid={fields.password ? true : undefined}
              aria-describedby={describedBy(
                mode === 'register' && ids.passwordHint,
                fields.password && ids.passwordError,
              )}
            />
            {fields.password && (
              <p id={ids.passwordError} className="font-medium text-destructive">
                {fields.password}
              </p>
            )}
          </div>
          {actionData?.form && (
            <p id={ids.form} role="alert" className="font-medium text-destructive">
              {actionData.form}
            </p>
          )}
          <Button type="submit" size="lg" className="w-full" disabled={submitting}>
            {submitting ? copy.pending : copy.submit}
          </Button>
        </Form>
        <p className="border-t pt-5 text-center">
          {copy.switchText}{' '}
          <Link
            to={authUrl(copy.switchTo, next)}
            className="font-semibold whitespace-nowrap text-primary-ink underline"
          >
            {copy.switchLink}
          </Link>
        </p>
      </div>
    </div>
  );
}

function PosterFan() {
  const posters = [
    { title: 'Matinee', tone: 'teal', className: 'motion-safe:-rotate-6 translate-y-3' },
    { title: 'Night', tone: 'amber', className: 'z-10 motion-safe:rotate-0 -mx-4 shadow-glow' },
    { title: 'Premiere', tone: 'red', className: 'motion-safe:rotate-6 translate-y-3' },
  ] as const;
  return (
    <div aria-hidden="true" className="mt-4 hidden justify-center sm:flex lg:justify-start">
      {posters.map((poster) => (
        <Poster
          key={poster.title}
          title={poster.title}
          posterUrl={null}
          width={160}
          height={240}
          tone={poster.tone}
          className={cn(
            'w-28 overflow-hidden rounded-lg shadow-lift lg:w-36 contrast:border',
            poster.className,
          )}
        />
      ))}
    </div>
  );
}

export function LoginPage() {
  return <AuthPage mode="login" />;
}

export function RegisterPage() {
  return <AuthPage mode="register" />;
}
