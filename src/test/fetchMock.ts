import { vi } from 'vitest';

export interface MockResponse {
  status?: number;
  body?: unknown;
}

type Handler = MockResponse | ((request: { url: URL; body: unknown }) => MockResponse);

export interface RecordedRequest {
  method: string;
  url: URL;
  headers: Record<string, string>;
  body: unknown;
}

export function mockApi(handlers: Record<string, Handler> = {}) {
  const requests: RecordedRequest[] = [];
  const fetchMock = vi.fn((input: RequestInfo | URL, init: RequestInit = {}) => {
    const href = input instanceof Request ? input.url : input.toString();
    const url = new URL(href, 'http://localhost');
    const method = init.method ?? 'GET';
    const body = typeof init.body === 'string' ? (JSON.parse(init.body) as unknown) : undefined;
    requests.push({ method, url, headers: (init.headers ?? {}) as Record<string, string>, body });
    const handler = handlers[`${method} ${url.pathname}`];
    if (!handler) {
      return Promise.reject(new TypeError(`No mock for ${method} ${url.pathname}`));
    }
    const { status = 200, body: responseBody } =
      typeof handler === 'function' ? handler({ url, body }) : handler;
    return Promise.resolve(
      new Response(
        status === 204 || responseBody === undefined ? null : JSON.stringify(responseBody),
        { status, headers: { 'Content-Type': 'application/json' } },
      ),
    );
  });
  vi.stubGlobal('fetch', fetchMock);
  return { fetchMock, requests };
}
