import type { ListItem } from '../../shared/types';

export function uniqueTags(items: ListItem[]): string[] {
  return [...new Set(items.flatMap((item) => item.tags))].sort((a, b) => a.localeCompare(b));
}
