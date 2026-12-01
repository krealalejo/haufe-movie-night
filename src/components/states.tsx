import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';

export function LoadingState({ label = 'Loading…' }: Readonly<{ label?: string }>) {
  return <output className="block text-muted-foreground">{label}</output>;
}

export function EmptyState({ title, children }: Readonly<{ title: string; children?: ReactNode }>) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border-2 border-dashed bg-card px-6 py-12 text-center text-card-foreground">
      <div aria-hidden="true" className="mb-2 flex gap-1.5">
        <span className="h-10.5 w-7 rounded-[0.375rem] bg-muted contrast:border" />
        <span className="h-10.5 w-7 rounded-[0.375rem] bg-primary motion-safe:-translate-y-1.5 motion-safe:rotate-4" />
        <span className="h-10.5 w-7 rounded-[0.375rem] bg-accent" />
      </div>
      <h2 className="text-h2 break-words">{title}</h2>
      <div className="flex max-w-[44ch] flex-col items-center gap-3 text-muted-foreground">
        {children}
      </div>
    </div>
  );
}

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  retrying?: boolean;
}

export function ErrorState({
  title = 'Something went wrong',
  message,
  onRetry,
  retrying = false,
}: Readonly<ErrorStateProps>) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-lg border-2 border-destructive bg-destructive-soft p-6 text-foreground"
    >
      <h2 className="text-[1.625rem] leading-8 font-bold text-destructive">{title}</h2>
      <p>{message}</p>
      {onRetry && (
        <Button
          type="button"
          variant="outline"
          className="self-start"
          onClick={onRetry}
          disabled={retrying}
        >
          {retrying ? 'Trying again…' : 'Try again'}
        </Button>
      )}
    </div>
  );
}
