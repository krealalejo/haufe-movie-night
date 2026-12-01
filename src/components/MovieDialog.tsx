import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router';
import type { ListSummary, MovieDetail as MovieDetailData } from '../../shared/types';
import { ApiError } from '@/api/client';
import { api } from '@/api/endpoints';
import { ErrorState, LoadingState } from '@/components/states';
import { Dialog as DialogPrimitive } from '@base-ui/react/dialog';
import { XIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogClose, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { MovieDetail } from '@/pages/movie/MovieDetail';
import { MOVIE_LIST_PARAM, MOVIE_PARAM, type MovieModalState } from './MovieLink';

type Loaded =
  { key: string; movie: MovieDetailData; lists: ListSummary[] } | { key: string; error: string };

function parseId(value: string | null): number | null {
  const id = Number(value);
  return value && Number.isInteger(id) && id > 0 ? id : null;
}

function useMovie(tmdbId: number | null, attempt: number) {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const key = `${tmdbId}:${attempt}`;

  useEffect(() => {
    if (tmdbId === null) {
      return;
    }
    const controller = new AbortController();
    Promise.all([api.getMovie(tmdbId, controller.signal), api.getLists(controller.signal)]).then(
      ([movie, lists]) => setLoaded({ key, movie, lists }),
      (error: unknown) => {
        if (controller.signal.aborted) {
          return;
        }
        const message =
          error instanceof ApiError
            ? error.message
            : 'The movie could not be loaded right now. Check your connection and try again.';
        setLoaded({ key, error: message });
      },
    );
    return () => controller.abort();
  }, [tmdbId, key]);

  return loaded?.key === key ? loaded : null;
}

/** The movie detail as a dialog over the current page, opened by `MovieLink` (`?movie=`). */
export function MovieDialog() {
  const [params] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const tmdbId = parseId(params.get(MOVIE_PARAM));
  const preselectedListId = params.get(MOVIE_LIST_PARAM);
  const [attempt, setAttempt] = useState(0);
  const loaded = useMovie(tmdbId, attempt);

  function close() {
    if ((location.state as MovieModalState | null)?.movieModal) {
      void navigate(-1);
      return;
    }
    const next = new URLSearchParams(params);
    next.delete(MOVIE_PARAM);
    next.delete(MOVIE_LIST_PARAM);
    const search = next.toString();
    void navigate(
      { pathname: location.pathname, search: search ? `?${search}` : '', hash: location.hash },
      { replace: true, preventScrollReset: true },
    );
  }

  const title = loaded && 'movie' in loaded ? loaded.movie.title : 'Movie';

  return (
    <Dialog
      open={tmdbId !== null}
      onOpenChange={(open) => {
        if (!open) {
          close();
        }
      }}
    >
      <DialogContent
        showCloseButton={false}
        className="top-0 left-0 h-dvh max-h-dvh w-full max-w-none translate-x-0 translate-y-0 content-start gap-0 rounded-none p-0 sm:top-1/2 sm:left-1/2 sm:h-auto sm:max-h-[calc(100dvh-3rem)] sm:w-[calc(100%-3rem)] sm:max-w-5xl sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-lg sm:shadow-lift contrast:border-2 contrast:border-foreground"
      >
        <div className="sticky top-0 z-10 flex h-0 justify-end overflow-visible">
          <DialogClose
            render={
              <Button
                variant="secondary"
                size="icon"
                className="mt-3 mr-3 rounded-pill border-border shadow-card contrast:border-foreground"
              />
            }
          >
            <XIcon aria-hidden="true" />
            <span className="sr-only">Close</span>
          </DialogClose>
        </div>
        <div className="px-4 pt-16 pb-8 sm:px-8 sm:pt-8">
          {loaded === null && (
            <>
              <DialogTitle className="sr-only">Loading movie</DialogTitle>
              <LoadingState label="Loading movie…" variant="detail" />
            </>
          )}
          {loaded && 'error' in loaded && (
            <>
              <DialogTitle className="sr-only">Movie not loaded</DialogTitle>
              <ErrorState
                title="This movie could not be loaded"
                message={loaded.error}
                onRetry={() => setAttempt((value) => value + 1)}
              />
            </>
          )}
          {loaded && 'movie' in loaded && (
            <MovieDetail
              movie={loaded.movie}
              lists={loaded.lists}
              preselectedListId={preselectedListId}
              sectionHeading="h3"
              title={
                <DialogPrimitive.Title className="font-heading sm:pr-14 text-h2 break-words sm:text-h1">
                  {title}
                </DialogPrimitive.Title>
              }
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
