import type { ReactNode } from 'react';

export function PageHeading({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <h1 tabIndex={-1} className="text-h2 break-words focus-visible:outline-none sm:text-h1">
      {children}
    </h1>
  );
}
