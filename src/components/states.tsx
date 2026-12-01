import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';

export function LoadingState({ label = 'Loading…' }: Readonly<{ label?: string }>) {
  return <output className="block text-muted-foreground">{label}</output>;
}

export function EmptyState({ title, children }: Readonly<{ title: string; children?: ReactNode }>) {
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-dashed p-6">
      <h2 className="text-2xl font-semibold">{title}</h2>
      {children}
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
    <div role="alert" className="flex flex-col gap-3 rounded-lg border-2 border-destructive p-6">
      <h2 className="text-2xl font-semibold">{title}</h2>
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
