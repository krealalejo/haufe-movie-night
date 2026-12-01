import type { Rating } from '../../shared/types';

export function Ratings({ ratings }: Readonly<{ ratings: Rating[] }>) {
  if (ratings.length === 0) {
    return <p className="text-muted-foreground">No ratings yet.</p>;
  }
  return (
    <dl className="grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-3">
      {ratings.map((rating) => (
        <div
          key={rating.source}
          className="flex flex-col-reverse justify-end gap-1 rounded-md border bg-muted px-4 py-3 contrast:border-foreground"
        >
          <dt className="text-meta text-muted-foreground">{rating.source}</dt>
          <dd className="font-heading text-h3 text-foreground">{rating.value}</dd>
        </div>
      ))}
    </dl>
  );
}
