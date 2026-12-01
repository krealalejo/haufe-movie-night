import type { ReactNode } from 'react';
import { ChevronRightIcon } from 'lucide-react';
import { Link } from 'react-router';
import { Avatar, CARD } from '@/components/layout';
import { cn } from '@/lib/utils';

interface CollectionCardProps {
  name: string;
  href: string;
  children: ReactNode;
}

/** A list or group in a grid: initial tile, name as one stretched link, meta lines. */
export function CollectionCard({ name, href, children }: Readonly<CollectionCardProps>) {
  return (
    <article
      className={cn(
        CARD,
        'group relative flex h-full items-start gap-4 p-4 transition-[translate,box-shadow] duration-200 ease-out outline-offset-4 hover:-translate-y-1 hover:shadow-lift has-[a:focus-visible]:outline-3 has-[a:focus-visible]:outline-ring sm:p-5',
      )}
    >
      <Avatar name={name} className="size-14 rounded-md text-[1.75rem]" />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <h3 className="text-h3 break-words">
          <Link
            to={href}
            className="no-underline underline-offset-4 group-hover:underline after:absolute after:inset-0 focus-visible:outline-none"
          >
            {name}
          </Link>
        </h3>
        {children}
      </div>
      <ChevronRightIcon
        aria-hidden="true"
        className="mt-1 size-6 shrink-0 text-muted-foreground transition-[translate] duration-200 group-hover:translate-x-1"
      />
    </article>
  );
}
