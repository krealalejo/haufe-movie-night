import type { Rating } from '../../shared/types';

export function Ratings({ ratings }: Readonly<{ ratings: Rating[] }>) {
  if (ratings.length === 0) {
    return <p>No ratings yet.</p>;
  }
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
      {ratings.map((rating) => (
        <div key={rating.source} className="contents">
          <dt className="font-semibold">{rating.source}</dt>
          <dd>{rating.value}</dd>
        </div>
      ))}
    </dl>
  );
}
