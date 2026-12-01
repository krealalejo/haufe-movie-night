import { useId } from 'react';
import type { ProviderKind, WatchProvider } from '../../shared/types';

const KINDS: { kind: ProviderKind; label: string }[] = [
  { kind: 'stream', label: 'Stream' },
  { kind: 'rent', label: 'Rent' },
  { kind: 'buy', label: 'Buy' },
];

interface ProvidersProps {
  providers: WatchProvider[];
  link: string | null;
  region: string;
  headingLevel?: 'h3' | 'h4' | 'h5';
  movieTitle?: string;
}

export function Providers({
  providers,
  link,
  region,
  headingLevel: Heading = 'h3',
  movieTitle,
}: Readonly<ProvidersProps>) {
  const idPrefix = useId();
  return (
    <div className="flex flex-col gap-4">
      {providers.length === 0 ? (
        <p className="text-muted-foreground">
          Not available to stream, rent or buy in {region} right now.
        </p>
      ) : (
        KINDS.map(({ kind, label }) => {
          const group = providers.filter((provider) => provider.kind === kind);
          if (group.length === 0) {
            return null;
          }
          return (
            <section
              key={kind}
              aria-labelledby={movieTitle ? undefined : `${idPrefix}-${kind}`}
              aria-label={movieTitle ? `${label} for ${movieTitle}` : undefined}
              className="flex flex-col gap-2"
            >
              <Heading
                id={`${idPrefix}-${kind}`}
                className="font-sans text-eyebrow text-primary-ink uppercase"
              >
                {label}
              </Heading>
              <ul className="flex flex-wrap gap-2">
                {group.map((provider) => (
                  <li
                    key={provider.name}
                    className="flex min-h-11 items-center gap-2 rounded-pill border border-border bg-secondary py-1 pr-4 pl-2 font-medium text-secondary-foreground contrast:border-foreground [&:not(:has(img))]:pl-4"
                  >
                    {provider.logoUrl && (
                      <img
                        src={provider.logoUrl}
                        alt=""
                        width={32}
                        height={32}
                        className="size-8 rounded-full"
                      />
                    )}
                    {provider.name}
                  </li>
                ))}
              </ul>
            </section>
          );
        })
      )}
      {link && (
        <p>
          <a
            href={link}
            target="_blank"
            rel="noreferrer"
            className="font-semibold text-primary-ink underline"
          >
            See every option on TMDB <span className="sr-only">(opens in a new tab)</span>
          </a>
        </p>
      )}
      <p className="text-meta text-muted-foreground">
        Where to watch in {region} comes from JustWatch through TMDB. This product uses the TMDB API
        but is not endorsed or certified by TMDB.
      </p>
    </div>
  );
}
