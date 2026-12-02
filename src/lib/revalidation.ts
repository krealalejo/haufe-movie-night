const kept = new WeakSet<object>();

export function keepPageData<T extends object>(result: T): T {
  kept.add(result);
  return result;
}

export function keepsPageData(result: unknown): boolean {
  return typeof result === 'object' && result !== null && kept.has(result);
}
