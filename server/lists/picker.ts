import type { ListItem, TonightPicks } from '../../shared/types.js';

export interface PickerFilters {
  tag?: string | undefined;
  maxRuntime?: number | undefined;
}

export const PICK_COUNT = 3;

function matches(item: ListItem, { tag, maxRuntime }: PickerFilters): boolean {
  if (item.watched) {
    return false;
  }
  if (tag && !item.tags.includes(tag)) {
    return false;
  }
  if (maxRuntime !== undefined && (item.runtime === null || item.runtime > maxRuntime)) {
    return false;
  }
  return true;
}

export function rankItems(a: ListItem, b: ListItem): number {
  const ratingA = a.tmdbRating ?? -1;
  const ratingB = b.tmdbRating ?? -1;
  if (ratingA !== ratingB) {
    return ratingB - ratingA;
  }
  return a.addedAt.localeCompare(b.addedAt);
}

export function pickTonight(
  items: ListItem[],
  filters: PickerFilters,
  random: () => number = Math.random,
): TonightPicks {
  const candidates = items.filter((item) => matches(item, filters)).sort(rankItems);
  const surprise =
    candidates.length > 0 ? (candidates[Math.floor(random() * candidates.length)] ?? null) : null;
  return {
    picks: candidates.slice(0, PICK_COUNT),
    surprise,
    candidates: candidates.length,
  };
}
