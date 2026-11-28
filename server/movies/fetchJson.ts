export type FetchFn = typeof fetch;

export class UpstreamError extends Error {
  constructor(
    readonly status: number,
    readonly service: string,
  ) {
    super(`${service} responded with ${status}`);
    this.name = 'UpstreamError';
  }
}

export async function fetchJson<T>(
  fetchFn: FetchFn,
  service: string,
  url: URL,
  init?: RequestInit,
): Promise<T> {
  const res = await fetchFn(url, { ...init, signal: AbortSignal.timeout(8000) });
  if (!res.ok) {
    throw new UpstreamError(res.status, service);
  }
  return (await res.json()) as T;
}
