import type { ComponentProps, MouseEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { movieHref } from '@/lib/format';

export const MOVIE_PARAM = 'movie';
export const MOVIE_LIST_PARAM = 'movieList';

export interface MovieModalState {
  movieModal?: boolean;
}

type MovieLinkProps = Omit<ComponentProps<typeof Link>, 'to'> & {
  tmdbId: number;
  listId?: string | null;
};

function isPlainClick(event: MouseEvent<HTMLAnchorElement>): boolean {
  return (
    !event.defaultPrevented &&
    event.button === 0 &&
    !event.metaKey &&
    !event.altKey &&
    !event.ctrlKey &&
    !event.shiftKey
  );
}

/**
 * A link to the movie page that opens the movie in a dialog over the current page on a plain
 * click. Its href stays `/movies/:id`, so a new tab or a copied link opens the full page.
 */
export function MovieLink({ tmdbId, listId, onClick, ...props }: Readonly<MovieLinkProps>) {
  const location = useLocation();
  const navigate = useNavigate();

  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    onClick?.(event);
    if (!isPlainClick(event)) {
      return;
    }
    event.preventDefault();
    const params = new URLSearchParams(location.search);
    params.set(MOVIE_PARAM, String(tmdbId));
    if (listId) {
      params.set(MOVIE_LIST_PARAM, listId);
    } else {
      params.delete(MOVIE_LIST_PARAM);
    }
    const state: MovieModalState = { movieModal: true };
    void navigate(
      { pathname: location.pathname, search: `?${params.toString()}`, hash: location.hash },
      { preventScrollReset: true, state },
    );
  }

  return <Link to={movieHref(tmdbId, listId)} onClick={handleClick} {...props} />;
}

/** True when the only difference between the two URLs is the movie dialog's search params. */
export function onlyMovieParamChanged(current: URL, next: URL): boolean {
  if (current.pathname !== next.pathname) {
    return false;
  }
  const strip = (url: URL) => {
    const params = new URLSearchParams(url.search);
    params.delete(MOVIE_PARAM);
    params.delete(MOVIE_LIST_PARAM);
    params.sort();
    return params.toString();
  };
  return strip(current) === strip(next) && current.search !== next.search;
}
