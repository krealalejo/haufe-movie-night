import { useId, useRef, useState, type ReactNode } from 'react';
import {
  Form,
  Link,
  useFetcher,
  useLoaderData,
  useNavigation,
  type LoaderFunctionArgs,
} from 'react-router';
import { CheckIcon, ShuffleIcon } from 'lucide-react';
import type { ListItem, ListSummary, MovieDetail } from '../../../shared/types';
import { api } from '@/api/endpoints';
import { PageHeading } from '@/components/PageHeading';
import { Poster } from '@/components/Poster';
import { EmptyState } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { usePageTitle } from '@/hooks/usePageTitle';
import { gsap, motionAllowed, useGSAP } from '@/lib/motion';
import { uniqueTags } from '@/lib/tags';
import { TonightCard, type TonightPick } from './TonightCard';

export const ANY = 'any';

export const RUNTIMES = [
  { value: '90', label: 'Up to 90 min' },
  { value: '120', label: 'Up to 2 h' },
  { value: '150', label: 'Up to 2 h 30 min' },
  { value: ANY, label: 'Any length' },
] as const;

interface TonightResult {
  picks: TonightPick[];
  surprise: TonightPick | null;
  candidates: number;
}

interface TonightData {
  lists: ListSummary[];
  listId: string | null;
  tags: string[];
  tag: string;
  runtime: string;
  result: TonightResult | null;
}

async function loadDetails(items: ListItem[], signal: AbortSignal) {
  const ids = [...new Set(items.map((item) => item.tmdbId))];
  const settled = await Promise.allSettled(ids.map((id) => api.getMovie(id, signal)));
  const details = new Map<number, MovieDetail>();
  settled.forEach((outcome, index) => {
    const id = ids[index];
    if (outcome.status === 'fulfilled' && id !== undefined) {
      details.set(id, outcome.value);
    }
  });
  return (item: ListItem): TonightPick => ({ item, detail: details.get(item.tmdbId) ?? null });
}

function pickerFilters(tag: string, runtime: string) {
  return {
    tag: tag === ANY ? undefined : tag,
    maxRuntime: runtime === ANY ? undefined : Number(runtime),
  };
}

function surpriseUrl(listId: string, tag: string, runtime: string): string {
  return `/tonight/surprise?${new URLSearchParams({ list: listId, tag, runtime })}`;
}

export async function surpriseLoader({ request }: LoaderFunctionArgs): Promise<TonightPick | null> {
  const params = new URL(request.url).searchParams;
  const { surprise } = await api.getTonight(
    params.get('list') ?? '',
    pickerFilters(params.get('tag') ?? ANY, params.get('runtime') ?? ANY),
    request.signal,
  );
  return surprise && (await loadDetails([surprise], request.signal))(surprise);
}

export async function tonightLoader({ request }: LoaderFunctionArgs): Promise<TonightData> {
  const params = new URL(request.url).searchParams;
  const lists = await api.getLists(request.signal);
  const listId = lists.find((list) => list.id === params.get('list'))?.id ?? lists[0]?.id ?? null;
  if (listId === null) {
    return { lists, listId, tags: [], tag: ANY, runtime: ANY, result: null };
  }

  const list = await api.getList(listId, request.signal);
  const tags = uniqueTags(list.items.filter((item) => item.watched === null));
  const requestedTag = params.get('tag') ?? '';
  const tag = tags.includes(requestedTag) ? requestedTag : ANY;
  const requestedRuntime = params.get('runtime') ?? '';
  const runtime = RUNTIMES.some((option) => option.value === requestedRuntime)
    ? requestedRuntime
    : ANY;

  const picks = await api.getTonight(listId, pickerFilters(tag, runtime), request.signal);
  const toPick = await loadDetails(
    picks.surprise ? [...picks.picks, picks.surprise] : picks.picks,
    request.signal,
  );
  return {
    lists,
    listId,
    tags,
    tag,
    runtime,
    result: {
      picks: picks.picks.map(toPick),
      surprise: picks.surprise ? toPick(picks.surprise) : null,
      candidates: picks.candidates,
    },
  };
}

interface ChipGroupProps {
  label: string;
  name: string;
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
}

function ChipGroup({ label, name, options, value, onChange }: Readonly<ChipGroupProps>) {
  const labelId = useId();
  return (
    <div className="flex flex-col gap-2">
      <span id={labelId} className="font-medium">
        {label}
      </span>
      <input type="hidden" name={name} value={value} />
      <ToggleGroup
        aria-labelledby={labelId}
        variant="outline"
        className="flex-wrap"
        value={[value]}
        onValueChange={(values: string[]) => onChange(values[0] ?? ANY)}
      >
        {options.map((option) => (
          <ToggleGroupItem key={option.value} value={option.value}>
            {option.value === value && <CheckIcon aria-hidden="true" />}
            {option.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  );
}

function FilterForm({ data }: Readonly<{ data: TonightData }>) {
  const navigation = useNavigation();
  const [listId, setListId] = useState(data.listId);
  const [tag, setTag] = useState(data.tag);
  const [runtime, setRuntime] = useState(data.runtime);
  const listTriggerId = useId();
  const searching = navigation.state === 'loading' && navigation.location.pathname === '/tonight';
  const listItems = data.lists.map((list) => ({ value: list.id, label: list.name }));
  const moods = [
    { value: ANY, label: 'Any mood' },
    ...data.tags.map((t) => ({ value: t, label: t })),
  ];

  return (
    <Form method="get" className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Label htmlFor={listTriggerId}>List</Label>
        <Select
          name="list"
          items={listItems}
          value={listId}
          onValueChange={(value) => setListId(value)}
        >
          <SelectTrigger id={listTriggerId} className="min-w-64 self-start">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {listItems.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {listId !== data.listId ? (
        <p>Show picks to see the moods used in this list.</p>
      ) : (
        data.tags.length > 0 && (
          <ChipGroup label="Mood" name="tag" options={moods} value={tag} onChange={setTag} />
        )
      )}

      <ChipGroup
        label="Maximum length"
        name="runtime"
        options={[...RUNTIMES]}
        value={runtime}
        onChange={setRuntime}
      />

      <Button type="submit" className="self-start" disabled={searching}>
        {searching ? 'Finding picks…' : 'Show picks'}
      </Button>
    </Form>
  );
}

function matchSummary(result: TonightResult): string {
  if (result.candidates === 0) {
    return 'No movies match.';
  }
  if (result.candidates === 1) {
    return '1 movie matches.';
  }
  const top = result.picks.length;
  return `${result.candidates} movies match. Here are the top ${top}, by TMDB rating.`;
}

const SHUFFLE_SECONDS = 1.1;
const SHUFFLE_STEP = 0.09;

function Reel({ pool, onDone }: Readonly<{ pool: ListItem[]; onDone: () => void }>) {
  const [index, setIndex] = useState(0);
  const cardRef = useRef<HTMLDivElement>(null);
  const current = pool[index % pool.length];

  useGSAP(
    () => {
      gsap.to(
        {},
        { duration: SHUFFLE_STEP, repeat: -1, onRepeat: () => setIndex((value) => value + 1) },
      );
      gsap.delayedCall(SHUFFLE_SECONDS, onDone);
      gsap.fromTo(
        cardRef.current,
        { rotate: -3 },
        { rotate: 3, duration: SHUFFLE_STEP * 2, ease: 'sine.inOut', yoyo: true, repeat: -1 },
      );
    },
    { scope: cardRef },
  );

  return (
    <div
      ref={cardRef}
      aria-hidden="true"
      className="flex w-fit items-center gap-4 rounded-lg border bg-card p-4 shadow-glow"
    >
      {current && (
        <>
          <Poster
            title={current.title}
            posterUrl={current.posterUrl}
            width={92}
            height={138}
            className="w-20 overflow-hidden rounded-sm"
          />
          <div className="flex flex-col gap-1">
            <span className="text-eyebrow text-primary-ink uppercase">Shuffling…</span>
            <span className="font-heading text-h3">{current.title}</span>
          </div>
        </>
      )}
    </div>
  );
}

function Landing({ children }: Readonly<{ children: ReactNode }>) {
  const ref = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      if (!ref.current || !motionAllowed()) {
        return;
      }
      gsap.from(ref.current, {
        opacity: 0,
        scale: 0.92,
        y: 24,
        duration: 0.55,
        ease: 'back.out(1.5)',
        clearProps: 'opacity,transform',
      });
    },
    { scope: ref },
  );
  return <div ref={ref}>{children}</div>;
}

interface SurpriseProps {
  first: TonightPick;
  pool: ListItem[];
  listId: string;
  rerollUrl: string;
}

function Surprise({ first, pool, listId, rerollUrl }: Readonly<SurpriseProps>) {
  const [shown, setShown] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const reroll = useFetcher<TonightPick | null>();
  const pick = reroll.data ?? first;
  const loading = reroll.state !== 'idle';
  const shuffling = spinning || loading;
  const showReel = shown && (spinning || (loading && motionAllowed() && pool.length > 1));

  function draw() {
    if (shown) {
      void reroll.load(rerollUrl);
    }
    setShown(true);
    if (motionAllowed() && pool.length > 1) {
      setSpinning(true);
    }
  }

  return (
    <section aria-labelledby="surprise-heading" className="flex flex-col gap-4">
      <h2 id="surprise-heading" className="text-2xl font-semibold">
        Can’t decide?
      </h2>
      <p>Let chance choose any movie that matches.</p>
      <Button
        type="button"
        variant="accent"
        className="self-start"
        disabled={shuffling}
        onClick={draw}
      >
        <ShuffleIcon aria-hidden="true" />
        {shown ? 'Surprise me again' : 'Surprise me'}
      </Button>
      <p aria-live="polite" className="sr-only">
        {shown && !shuffling ? `Surprise pick: ${pick.item.title}` : ''}
      </p>
      {showReel && <Reel pool={pool} onDone={() => setSpinning(false)} />}
      {shown && !showReel && (
        <Landing>
          <TonightCard pick={pick} listId={listId} surprise />
        </Landing>
      )}
    </section>
  );
}

function uniqueItems(picks: TonightPick[]): ListItem[] {
  const seen = new Map<number, ListItem>();
  picks.forEach((pick) => seen.set(pick.item.tmdbId, pick.item));
  return [...seen.values()];
}

interface ResultsProps {
  result: TonightResult;
  listId: string;
  rerollUrl: string;
}

function Results({ result, listId, rerollUrl }: Readonly<ResultsProps>) {
  return (
    <>
      <section aria-labelledby="picks-heading" className="flex flex-col gap-4">
        <h2 id="picks-heading" className="text-2xl font-semibold">
          Tonight’s picks
        </h2>
        <output className="block text-lg font-medium">{matchSummary(result)}</output>
        {result.picks.length === 0 ? (
          <EmptyState title="Nothing matches tonight">
            <ul className="list-disc pl-6">
              <li>Try “Any mood” or a longer maximum length.</li>
              <li>Movies already watched are never picked.</li>
              <li>
                <Link to={`/search?list=${encodeURIComponent(listId)}`} className="underline">
                  Add more movies to this list
                </Link>
                .
              </li>
            </ul>
          </EmptyState>
        ) : (
          <ol className="flex flex-col gap-6">
            {result.picks.map((pick) => (
              <li key={pick.item.tmdbId}>
                <TonightCard pick={pick} listId={listId} />
              </li>
            ))}
          </ol>
        )}
      </section>
      {result.surprise && (
        <Surprise
          first={result.surprise}
          pool={uniqueItems([...result.picks, result.surprise])}
          listId={listId}
          rerollUrl={rerollUrl}
        />
      )}
    </>
  );
}

export function TonightPage() {
  const data = useLoaderData<TonightData>();
  usePageTitle('Tonight');

  if (data.listId === null || data.result === null) {
    return (
      <div className="flex flex-col gap-8">
        <PageHeading>What to watch tonight</PageHeading>
        <EmptyState title="No lists yet">
          <p>
            <Link to="/lists" className="font-medium underline">
              Create a list
            </Link>{' '}
            and add a few movies, then come back to pick one for tonight.
          </p>
        </EmptyState>
      </div>
    );
  }

  const filtersKey = `${data.listId}|${data.tag}|${data.runtime}`;
  return (
    <div className="flex flex-col gap-10">
      <PageHeading>What to watch tonight</PageHeading>
      <FilterForm key={filtersKey} data={data} />
      <Results
        key={filtersKey}
        result={data.result}
        listId={data.listId}
        rerollUrl={surpriseUrl(data.listId, data.tag, data.runtime)}
      />
    </div>
  );
}
