import { createBrowserRouter, type RouteObject, type ShouldRevalidateFunction } from 'react-router';
import { AppShell } from '@/components/AppShell';
import { RouteError } from '@/components/RouteError';
import { onlyMovieParamChanged } from '@/components/MovieLink';
import { LoadingState } from '@/components/states';
import { keepsPageData } from '@/lib/revalidation';
import { NotFoundPage } from '@/pages/not-found/NotFoundPage';
import { requireSession } from '@/session/guard';
import {
  authLoader,
  LoginPage,
  loginAction,
  RegisterPage,
  registerAction,
} from '@/session/AuthPage';

const appRoutes: RouteObject[] = [
  {
    element: <AppShell />,
    HydrateFallback: () => <LoadingState />,
    children: [
      {
        errorElement: <RouteError />,
        children: [
          {
            path: 'login',
            element: <LoginPage />,
            loader: authLoader,
            action: loginAction,
          },
          {
            path: 'register',
            element: <RegisterPage />,
            loader: authLoader,
            action: registerAction,
          },
          {
            middleware: [requireSession],
            children: [
              {
                index: true,
                lazy: async () => {
                  const page = await import('@/pages/catalog/CatalogPage');
                  return { Component: page.CatalogPage, loader: page.catalogLoader };
                },
              },
              {
                path: 'lists',
                lazy: async () => {
                  const page = await import('@/pages/lists/ListsPage');
                  return {
                    Component: page.ListsPage,
                    loader: page.listsLoader,
                    action: page.listsAction,
                  };
                },
              },
              {
                path: 'lists/:id',
                lazy: async () => {
                  const page = await import('@/pages/list/ListPage');
                  return {
                    Component: page.ListPage,
                    loader: page.listLoader,
                    action: page.listAction,
                  };
                },
              },
              {
                path: 'join/list/:code',
                lazy: async () => {
                  const page = await import('@/pages/join/JoinListPage');
                  return {
                    Component: page.JoinListPage,
                    loader: page.joinListLoader,
                    action: page.joinListAction,
                  };
                },
              },
              {
                path: 'tonight',
                lazy: async () => {
                  const page = await import('@/pages/tonight/TonightPage');
                  return { Component: page.TonightPage, loader: page.tonightLoader };
                },
              },
              {
                path: 'tonight/surprise',
                shouldRevalidate: () => false,
                lazy: async () => {
                  const page = await import('@/pages/tonight/TonightPage');
                  return { loader: page.surpriseLoader };
                },
              },
              {
                path: 'search',
                lazy: async () => {
                  const page = await import('@/pages/search/SearchPage');
                  return { Component: page.SearchPage, loader: page.searchLoader };
                },
              },
              {
                path: 'movies/:tmdbId',
                lazy: async () => {
                  const page = await import('@/pages/movie/MoviePage');
                  return {
                    Component: page.MoviePage,
                    loader: page.movieLoader,
                    action: page.movieAction,
                  };
                },
              },
              {
                path: 'groups',
                lazy: async () => {
                  const page = await import('@/pages/groups/GroupsPage');
                  return {
                    Component: page.GroupsPage,
                    loader: page.groupsLoader,
                    action: page.groupsAction,
                  };
                },
              },
              {
                path: 'groups/:id',
                lazy: async () => {
                  const page = await import('@/pages/group/GroupPage');
                  return {
                    Component: page.GroupPage,
                    loader: page.groupLoader,
                    action: page.groupAction,
                  };
                },
              },
              {
                path: 'groups/:id/feed',
                shouldRevalidate: () => false,
                lazy: async () => {
                  const page = await import('@/pages/group/GroupPage');
                  return { loader: page.groupFeedLoader };
                },
              },
              {
                path: 'join/group/:code',
                lazy: async () => {
                  const page = await import('@/pages/join/JoinGroupPage');
                  return {
                    Component: page.JoinGroupPage,
                    loader: page.joinGroupLoader,
                    action: page.joinGroupAction,
                  };
                },
              },
              {
                path: 'account',
                lazy: async () => {
                  const page = await import('@/pages/account/AccountPage');
                  return { Component: page.AccountPage, action: page.accountAction };
                },
              },
            ],
          },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
];

/**
 * Opening or closing the movie dialog only changes the `movie` search params, and some actions
 * change nothing the page shows; in both cases the page keeps its data instead of reloading.
 */
function withKeptPageData(route: RouteObject): RouteObject {
  const own = route.shouldRevalidate;
  const shouldRevalidate: ShouldRevalidateFunction = (args) => {
    if (!args.formMethod && onlyMovieParamChanged(args.currentUrl, args.nextUrl)) {
      return false;
    }
    if (keepsPageData(args.actionResult)) {
      return false;
    }
    return own ? own(args) : args.defaultShouldRevalidate;
  };
  if (route.index) {
    return { ...route, shouldRevalidate };
  }
  return { ...route, shouldRevalidate, children: route.children?.map(withKeptPageData) };
}

export const routes: RouteObject[] = appRoutes.map(withKeptPageData);

export function createAppRouter() {
  return createBrowserRouter(routes);
}
