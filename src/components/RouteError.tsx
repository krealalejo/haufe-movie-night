import {
  isRouteErrorResponse,
  Navigate,
  useLocation,
  useRevalidator,
  useRouteError,
} from 'react-router';
import { ApiError } from '@/api/client';
import { NotFoundContent } from '@/pages/not-found/NotFoundPage';
import { usePageTitle } from '@/hooks/usePageTitle';
import { authUrl } from '@/session/guard';
import { ErrorState } from './states';
import { PageHeading } from './PageHeading';

function statusOf(error: unknown): number | null {
  if (error instanceof ApiError) {
    return error.status;
  }
  if (isRouteErrorResponse(error)) {
    return error.status;
  }
  return null;
}

function messageOf(error: unknown): string {
  if (error instanceof ApiError) {
    return error.message;
  }
  return 'The page could not be loaded. Try again in a moment.';
}

function GeneralError({ error }: Readonly<{ error: unknown }>) {
  usePageTitle('Something went wrong');
  const revalidator = useRevalidator();
  return (
    <div className="flex flex-col gap-6">
      <PageHeading>Something went wrong</PageHeading>
      <ErrorState
        title="We could not load this page"
        message={messageOf(error)}
        onRetry={() => void revalidator.revalidate()}
        retrying={revalidator.state === 'loading'}
      />
    </div>
  );
}

export function RouteError() {
  const error = useRouteError();
  const location = useLocation();
  const status = statusOf(error);

  if (status === 401) {
    return <Navigate to={authUrl('/login', location.pathname + location.search)} replace />;
  }
  if (status === 404) {
    return <NotFoundContent message={error instanceof ApiError ? error.message : undefined} />;
  }
  return <GeneralError error={error} />;
}
