export function formatRuntime(minutes: number | null): string | null {
  if (!minutes || minutes <= 0) {
    return null;
  }
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) {
    return `${rest} min`;
  }
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
}

export function movieHref(tmdbId: number, listId?: string | null): string {
  return listId ? `/movies/${tmdbId}?list=${encodeURIComponent(listId)}` : `/movies/${tmdbId}`;
}
