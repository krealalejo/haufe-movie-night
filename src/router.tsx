import { createBrowserRouter, type RouteObject } from 'react-router';
import { AppShell } from '@/components/AppShell';
import { RouteError } from '@/components/RouteError';
import { LoadingState } from '@/components/states';
import { AccountPage, accountAction } from '@/pages/account/AccountPage';
import { GroupPage, groupAction, groupFeedLoader, groupLoader } from '@/pages/group/GroupPage';
import { GroupsPage, groupsAction, groupsLoader } from '@/pages/groups/GroupsPage';
import { JoinGroupPage, joinGroupAction, joinGroupLoader } from '@/pages/join/JoinGroupPage';
import { JoinListPage, joinListAction, joinListLoader } from '@/pages/join/JoinListPage';
import { ListPage, listAction, listLoader } from '@/pages/list/ListPage';
import { ListsPage, listsAction, listsLoader } from '@/pages/lists/ListsPage';
import { MoviePage, movieAction, movieLoader } from '@/pages/movie/MoviePage';
import { NotFoundPage } from '@/pages/not-found/NotFoundPage';
import { SearchPage, searchLoader } from '@/pages/search/SearchPage';
import { TonightPage, tonightLoader } from '@/pages/tonight/TonightPage';
import { requireSession } from '@/session/guard';
import { WelcomePage, welcomeAction, welcomeLoader } from '@/session/WelcomePage';

export const routes: RouteObject[] = [
  {
    element: <AppShell />,
    HydrateFallback: () => <LoadingState />,
    children: [
      {
        errorElement: <RouteError />,
        children: [
          {
            path: 'welcome',
            element: <WelcomePage />,
            loader: welcomeLoader,
            action: welcomeAction,
          },
          {
            loader: requireSession,
            children: [
              { index: true, element: <ListsPage />, loader: listsLoader, action: listsAction },
              { path: 'lists/:id', element: <ListPage />, loader: listLoader, action: listAction },
              {
                path: 'join/list/:code',
                element: <JoinListPage />,
                loader: joinListLoader,
                action: joinListAction,
              },
              { path: 'tonight', element: <TonightPage />, loader: tonightLoader },
              { path: 'search', element: <SearchPage />, loader: searchLoader },
              {
                path: 'movies/:tmdbId',
                element: <MoviePage />,
                loader: movieLoader,
                action: movieAction,
              },
              {
                path: 'groups',
                element: <GroupsPage />,
                loader: groupsLoader,
                action: groupsAction,
              },
              {
                path: 'groups/:id',
                element: <GroupPage />,
                loader: groupLoader,
                action: groupAction,
              },
              {
                path: 'groups/:id/feed',
                loader: groupFeedLoader,
                shouldRevalidate: () => false,
              },
              {
                path: 'join/group/:code',
                element: <JoinGroupPage />,
                loader: joinGroupLoader,
                action: joinGroupAction,
              },
              { path: 'account', element: <AccountPage />, action: accountAction },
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
