import { createBrowserRouter, redirect, type RouteObject } from 'react-router';
import { AppShell } from '@/components/AppShell';
import { RouteError } from '@/components/RouteError';
import { LoadingState } from '@/components/states';
import { AccountPage, accountAction } from '@/pages/account/AccountPage';
import { NotFoundPage } from '@/pages/not-found/NotFoundPage';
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
              { index: true, loader: () => redirect('/account') },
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
