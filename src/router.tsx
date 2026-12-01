import { createBrowserRouter, type RouteObject } from 'react-router';
import { AppShell } from '@/components/AppShell';
import { RouteError } from '@/components/RouteError';
import { LoadingState } from '@/components/states';
import { NotFoundPage } from '@/pages/not-found/NotFoundPage';
import { requireSession } from '@/session/guard';
import {
  authLoader,
  LoginPage,
  loginAction,
  RegisterPage,
  registerAction,
} from '@/session/AuthPage';

export const routes: RouteObject[] = [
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
            loader: requireSession,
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

export function createAppRouter() {
  return createBrowserRouter(routes);
}
