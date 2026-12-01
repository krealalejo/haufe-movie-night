import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter } from 'react-router';
import type { Session } from '../../shared/types';
import { App } from '@/App';
import { routes } from '@/router';
import { sessionStore } from '@/session/store';
import { TEST_SESSION } from './session';

export { TEST_SESSION };

interface RenderAppOptions {
  session?: Session | null;
}

export function renderApp(path = '/', { session = TEST_SESSION }: RenderAppOptions = {}) {
  if (session) {
    sessionStore.set(session);
  }
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  const user = userEvent.setup();
  const view = render(<App router={router} />);
  return { ...view, router, user };
}
