import { Menu } from '@base-ui/react/menu';
import { CheckIcon, ListPlusIcon, PlusIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import type { ListSummary, MovieSummary } from '../../shared/types';
import { ApiError } from '@/api/client';
import { api } from '@/api/endpoints';
import { buttonVariants } from '@/components/ui/button';
import { announce, announceError } from '@/hooks/useAnnouncer';
import { gsap, motionAllowed, useGSAP } from '@/lib/motion';
import { cn } from '@/lib/utils';

type ListsState =
  { status: 'loading' } | { status: 'ready'; lists: ListSummary[] } | { status: 'error' };

const ITEM =
  'flex min-h-11 w-full cursor-default items-center gap-3 rounded-sm px-3 py-2 text-left text-label outline-none select-none data-disabled:opacity-60 data-highlighted:bg-muted data-highlighted:outline-2 data-highlighted:-outline-offset-2 data-highlighted:outline-ring';

function useLists(open: boolean): ListsState {
  const [state, setState] = useState<ListsState>({ status: 'loading' });
  useEffect(() => {
    if (!open) {
      return;
    }
    const controller = new AbortController();
    api.getLists(controller.signal).then(
      (lists) => setState({ status: 'ready', lists }),
      () => {
        if (!controller.signal.aborted) {
          setState({ status: 'error' });
        }
      },
    );
    return () => controller.abort();
  }, [open]);
  return state;
}

const CONFIRM_MS = 1500;

function useConfirmation(): [boolean, () => void] {
  const [confirmed, setConfirmed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  function confirm() {
    clearTimeout(timer.current);
    setConfirmed(true);
    timer.current = setTimeout(() => setConfirmed(false), CONFIRM_MS);
  }
  return [confirmed, confirm];
}

interface QuickAddProps {
  movie: Pick<MovieSummary, 'tmdbId' | 'title'>;
  className?: string;
}

/** A "+" button that adds the movie to one of my lists, with no tags or note. */
export function QuickAdd({ movie, className }: Readonly<QuickAddProps>) {
  const [open, setOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const [addedTo, setAddedTo] = useState<string[]>([]);
  const lists = useLists(open);
  const [confirmed, confirm] = useConfirmation();
  const iconRef = useRef<HTMLSpanElement>(null);

  useGSAP(
    () => {
      if (!confirmed || !iconRef.current || !motionAllowed()) {
        return;
      }
      gsap.from(iconRef.current, {
        scale: 0,
        rotate: -90,
        duration: 0.4,
        ease: 'back.out(2)',
        clearProps: 'transform',
      });
    },
    { dependencies: [confirmed] },
  );

  async function add(list: ListSummary) {
    setAdding(true);
    try {
      await api.addListItem(list.id, { tmdbId: movie.tmdbId, tags: [], note: '' });
      setAddedTo((current) => [...current, list.id]);
      confirm();
      announce(`Added ${movie.title} to ${list.name}`);
    } catch (error) {
      announceError(
        error instanceof ApiError
          ? `${movie.title}: ${error.message}`
          : `${movie.title} could not be added right now. Try again.`,
      );
    } finally {
      setAdding(false);
    }
  }

  return (
    <Menu.Root open={open} onOpenChange={setOpen} modal={false}>
      <Menu.Trigger
        aria-label={`Add ${movie.title} to a list`}
        className={cn(
          buttonVariants({ variant: 'secondary', size: 'icon' }),
          'relative z-10 rounded-pill border-border shadow-card contrast:border-foreground',
          confirmed && 'border-spotlight bg-spotlight-soft text-spotlight',
          className,
        )}
      >
        <span ref={iconRef} data-confirmed={confirmed || undefined} className="inline-flex">
          {confirmed ? <CheckIcon aria-hidden="true" /> : <PlusIcon aria-hidden="true" />}
        </span>
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner sideOffset={8} align="end" collisionPadding={12} className="z-50">
          <Menu.Popup className="max-h-(--available-height) w-[min(20rem,calc(100vw-1.5rem))] origin-(--transform-origin) overflow-y-auto rounded-md border bg-popover p-1 text-popover-foreground shadow-lift outline-none contrast:border-2 contrast:border-foreground">
            <Menu.Group>
              <Menu.GroupLabel className="px-3 pt-2 pb-1 text-eyebrow text-primary-ink uppercase">
                Add to list
              </Menu.GroupLabel>
              {lists.status === 'loading' && (
                <Menu.Item disabled className={ITEM}>
                  Loading your lists…
                </Menu.Item>
              )}
              {lists.status === 'error' && (
                <Menu.Item disabled className={ITEM}>
                  Your lists could not be loaded. Close and try again.
                </Menu.Item>
              )}
              {lists.status === 'ready' && lists.lists.length === 0 && (
                <Menu.LinkItem render={<Link to="/lists" />} className={ITEM}>
                  <ListPlusIcon aria-hidden="true" className="size-5 shrink-0" />
                  Create a list
                </Menu.LinkItem>
              )}
              {lists.status === 'ready' &&
                lists.lists.map((list) => {
                  const added = addedTo.includes(list.id);
                  return (
                    <Menu.Item
                      key={list.id}
                      disabled={adding || added}
                      className={ITEM}
                      onClick={() => void add(list)}
                    >
                      <span className="min-w-0 flex-1 break-words">{list.name}</span>
                      {added && (
                        <>
                          <CheckIcon
                            aria-hidden="true"
                            className="size-5 shrink-0 text-spotlight"
                          />
                          <span className="sr-only">(added)</span>
                        </>
                      )}
                    </Menu.Item>
                  );
                })}
            </Menu.Group>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
