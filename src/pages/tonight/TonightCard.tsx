import { Link } from 'react-router';
import type { ListItem, MovieDetail } from '../../../shared/types';
import { Providers } from '@/components/Providers';
import { Ratings } from '@/components/Ratings';
import { formatRuntime, movieHref } from '@/lib/format';

export interface TonightPick {
  item: ListItem;
  detail: MovieDetail | null;
}

interface TonightCardProps {
  pick: TonightPick;
  listId: string;
  surprise?: boolean;
}

function facts(item: ListItem): string {
  return [item.year, formatRuntime(item.runtime), item.genres.join(', ')]
    .filter(Boolean)
    .join(' · ');
}

export function TonightCard({ pick, listId, surprise = false }: Readonly<TonightCardProps>) {
  const { item, detail } = pick;
  const subject = surprise ? `${item.title}, surprise pick` : item.title;

  return (
    <article className="flex flex-col gap-6 rounded-lg border-2 bg-card p-6 text-card-foreground">
      <div className="flex flex-col gap-6 sm:flex-row">
        {item.posterUrl ? (
          <img
            src={item.posterUrl}
            alt=""
            width={185}
            height={278}
            loading="lazy"
            className="h-auto w-40 shrink-0 self-start rounded-md"
          />
        ) : (
          <div aria-hidden="true" className="h-60 w-40 shrink-0 rounded-md bg-muted" />
        )}
        <div className="flex min-w-0 flex-col gap-3">
          <h3 className="text-3xl leading-tight font-bold">
            <Link
              to={movieHref(item.tmdbId, listId)}
              className="underline-offset-4 hover:underline"
            >
              {item.title}
            </Link>
          </h3>
          <p className="text-lg">{facts(item) || 'Year and runtime unknown'}</p>
          {item.tags.length > 0 && (
            <ul aria-label="Tags" className="flex flex-wrap gap-2">
              {item.tags.map((tag) => (
                <li key={tag} className="rounded-full border-2 px-3">
                  {tag}
                </li>
              ))}
            </ul>
          )}
          {item.note && <p className="max-w-prose italic">“{item.note}”</p>}
          <p className="text-muted-foreground">Added by {item.addedBy.name}</p>
        </div>
      </div>

      {detail ? (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
          <section aria-label={`Ratings for ${subject}`} className="flex flex-col gap-3">
            <h4 className="text-2xl font-semibold">Ratings</h4>
            <Ratings ratings={detail.ratings} />
          </section>
          <section
            aria-label={`Where to watch in ${detail.region} for ${subject}`}
            className="flex flex-col gap-3"
          >
            <h4 className="text-2xl font-semibold">Where to watch in {detail.region}</h4>
            <Providers
              providers={detail.providers}
              link={detail.providersLink}
              region={detail.region}
              headingLevel="h5"
              movieTitle={subject}
            />
          </section>
        </div>
      ) : (
        <p>
          Ratings and where to watch could not be loaded right now. Open the movie page to try
          again.
        </p>
      )}
    </article>
  );
}
