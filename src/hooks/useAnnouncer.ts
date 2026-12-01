import { toast } from 'sonner';

export function announce(message: string): void {
  toast.success(message);
}

export function announceError(message: string): void {
  toast.error(message);
}

export function useAnnouncer() {
  return { announce, announceError };
}
