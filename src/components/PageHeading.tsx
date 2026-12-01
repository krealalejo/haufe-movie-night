import type { ReactNode } from 'react';

export function PageHeading({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <h1 tabIndex={-1} className="text-4xl leading-tight font-bold">
      {children}
    </h1>
  );
}
