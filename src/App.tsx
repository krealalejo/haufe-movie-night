import { RouterProvider, type createBrowserRouter } from 'react-router';
import { DisplaySettingsProvider } from '@/settings/DisplaySettingsContext';

type AppRouter = ReturnType<typeof createBrowserRouter>;

export function App({ router }: { router: AppRouter }) {
  return (
    <DisplaySettingsProvider>
      <RouterProvider router={router} />
    </DisplaySettingsProvider>
  );
}
