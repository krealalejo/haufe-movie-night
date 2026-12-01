import { Link } from 'react-router';
import { PageHeading } from '@/components/PageHeading';
import { usePageTitle } from '@/hooks/usePageTitle';

export function NotFoundContent({ message }: { message?: string | undefined }) {
  usePageTitle('Page not found');
  return (
    <div className="flex flex-col gap-6">
      <PageHeading>Page not found</PageHeading>
      <p>{message ?? 'There is nothing at this address. The link may be old or mistyped.'}</p>
      <p>
        <Link to="/" className="font-medium underline">
          Go to the start page
        </Link>
      </p>
    </div>
  );
}

export function NotFoundPage() {
  return <NotFoundContent />;
}
