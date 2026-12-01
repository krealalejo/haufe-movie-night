import type { ListItem, MovieDetail } from '../../../shared/types';
import { Poster } from '@/components/Poster';
import { Providers } from '@/components/Providers';
import { Ratings } from '@/components/Ratings';
import { MovieLink } from '@/components/MovieLink';
import { formatRuntime } from '@/lib/format';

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
    <article className="flex flex-col gap-6 rounded-lg border bg-card p-6 text-card-foreground shadow-glow">
      <div className="flex flex-col gap-6 sm:flex-row">
        <Poster
          title={item.title}
          posterUrl={item.posterUrl}
          width={185}
          height={278}
          className="w-44 shrink-0 self-start overflow-hidden rounded-md shadow-lift motion-safe:-rotate-2"
        />
        <div className="flex min-w-0 flex-col gap-3">
          <p className="text-eyebrow text-primary-ink uppercase">
            {surprise ? 'Surprise pick' : 'Tonight’s pick'}
          </p>
          <h3 className="text-h2 break-words sm:text-h1">
            <MovieLink
              tmdbId={item.tmdbId}
              listId={listId}
              className="no-underline underline-offset-4 hover:underline"
            >
              {item.title}
            </MovieLink>
          </h3>
          <p className="text-[1.0625rem] text-muted-foreground">
            {facts(item) || 'Year and runtime unknown'}
          </p>
          {item.tags.length > 0 && (
            <ul aria-label="Tags" className="flex flex-wrap gap-2">
              {item.tags.map((tag) => (
                <li
                  key={tag}
                  className="inline-flex min-h-8 items-center rounded-pill border-2 border-border bg-secondary px-3 text-[0.9375rem] font-semibold text-secondary-foreground"
                >
                  {tag}
                </li>
              ))}
            </ul>
          )}
          {item.note && (
            <p className="max-w-prose border-l-3 border-primary pl-4 italic">“{item.note}”</p>
          )}
          <p className="text-meta text-muted-foreground">Added by {item.addedBy.name}</p>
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
