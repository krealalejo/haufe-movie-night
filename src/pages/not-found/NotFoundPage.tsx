import { Link } from 'react-router';
import { PageHeading } from '@/components/PageHeading';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { usePageTitle } from '@/hooks/usePageTitle';

export function NotFoundContent({ message }: Readonly<{ message?: string }>) {
  usePageTitle('Page not found');
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col items-center gap-5 py-8 text-center sm:py-16">
      <p
        aria-hidden="true"
        className="font-heading text-[6rem] leading-none font-extrabold tracking-tighter text-primary-ink sm:text-[9rem]"
      >
        404
      </p>
      <PageHeading>Page not found</PageHeading>
      <p className="text-body-lg">
        {message ?? 'There is nothing at this address. The link may be old or mistyped.'}
      </p>
      <Link to="/" className={cn(buttonVariants({ size: 'lg' }), 'mt-2 no-underline')}>
        Go to the start page
      </Link>
    </div>
  );
}

export function NotFoundPage() {
  return <NotFoundContent />;
}
