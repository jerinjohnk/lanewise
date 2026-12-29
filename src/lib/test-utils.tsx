// Every screen test renders through this: a fresh QueryClient per test, so cache and
// failures never leak between tests, with retries and the auto-retry interval off so a
// failing test fails fast.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react-native';
import type { ReactElement } from 'react';

import '@/i18n';

const clients: QueryClient[] = [];

const makeTestClient = () => {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity, refetchInterval: false },
      mutations: { retry: false },
    },
  });
  clients.push(client);
  return client;
};

// A persisted query carries its own 24 h gcTime, and that timer would keep the Jest
// worker alive after the last test. Clearing the client cancels every timer it holds.
afterEach(() => {
  clients.splice(0).forEach((client) => client.clear());
});

// React Native Testing Library 14: render returns a Promise. Always `await` it.
const renderWithClient = (ui: ReactElement, client: QueryClient = makeTestClient()) =>
  render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);

const jsonResponse = (body: unknown, status = 200) =>
  ({
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
  }) as Response;

export { jsonResponse, makeTestClient, renderWithClient };
