import { useUser } from "@clerk/react";
import { Link } from "@tanstack/react-router";
import {
  ArrowDownUp,
  BarChart3,
  ChevronDown,
  ExternalLink,
  Loader2,
  RadioTower,
  RefreshCw,
  Trophy,
  Vote,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  getOptionVotes,
  getMyPolls,
  getPoll,
  getPublicPolls,
  normalizePoll,
} from "@/features/polls/poll-api";
import type { Poll, VoteUpdatedPayload } from "@/features/polls/poll-types";
import { useAllVoteUpdates } from "@/features/polls/use-vote-updates";
import { useBackendClient } from "@/hooks/use-backend-client";
import { getErrorMessage } from "@/lib/api";
import { cn } from "@/lib/utils";

type SortMode = "votes" | "original";
type DisplayMode = "percent" | "votes";

const RESULT_BAR_STYLES = [
  "bg-emerald-500",
  "bg-sky-500",
  "bg-violet-500",
  "bg-amber-500",
  "bg-rose-500",
  "bg-teal-500",
] as const;

function pollTotalVotes(poll: Poll) {
  return (
    poll.options?.reduce((sum, option) => sum + getOptionVotes(option), 0) ?? 0
  );
}

async function hydratePolls(polls: Poll[]) {
  return Promise.all(
    polls.map(async (poll) => {
      try {
        const response = await getPoll(poll.slug);

        return normalizePoll({
          ...poll,
          ...response.poll,
        });
      } catch {
        return normalizePoll(poll);
      }
    }),
  );
}

export function ResultsPage() {
  const client = useBackendClient();
  const { isLoaded, isSignedIn } = useUser();
  const [polls, setPolls] = useState<Poll[]>([]);
  const [selectedSlug, setSelectedSlug] = useState("");
  const [sortMode, setSortMode] = useState<SortMode>("votes");
  const [displayMode, setDisplayMode] = useState<DisplayMode>("percent");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadPolls = useCallback(
    async ({ silent = false }: { silent?: boolean } = {}) => {
      try {
        if (silent) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }

        setError(null);

        const list = isSignedIn
          ? (await getMyPolls(client)).polls
          : await getPublicPolls();
        const nextPolls = await hydratePolls(Array.isArray(list) ? list : []);

        setPolls(nextPolls);
        setSelectedSlug((current) => {
          if (current && nextPolls.some((poll) => poll.slug === current)) {
            return current;
          }

          const sorted = [...nextPolls].sort(
            (a, b) => pollTotalVotes(b) - pollTotalVotes(a),
          );

          return sorted[0]?.slug ?? "";
        });
      } catch (loadError) {
        setError(getErrorMessage(loadError, "Failed to load results."));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [client, isSignedIn],
  );

  useEffect(() => {
    if (isLoaded) {
      queueMicrotask(() => {
        void loadPolls();
      });
    }
  }, [isLoaded, loadPolls]);

  const handleVoteUpdate = useCallback((payload: VoteUpdatedPayload) => {
    setPolls((current) =>
      current.map((poll) => {
        const isUpdatedPoll =
          payload.pollSlug === poll.slug ||
          payload.slug === poll.slug ||
          payload.pollId === poll.id ||
          payload.id === poll.id;

        if (!isUpdatedPoll || !poll.options) {
          return poll;
        }

        return normalizePoll({
          ...poll,
          updatedAt: new Date().toISOString(),
          options: poll.options.map((option) => {
            const updated = payload.options.find(
              (item) => item.id === option.id,
            );

            return updated
              ? { ...option, votesCount: getOptionVotes(updated) }
              : option;
          }),
        });
      }),
    );
  }, []);

  useAllVoteUpdates(handleVoteUpdate);

  const selectedPoll = useMemo(
    () => polls.find((poll) => poll.slug === selectedSlug) ?? polls[0] ?? null,
    [polls, selectedSlug],
  );

  const totalVotes = selectedPoll ? pollTotalVotes(selectedPoll) : 0;

  const resultRows = useMemo(() => {
    if (!selectedPoll?.options?.length) {
      return [];
    }

    const rows = selectedPoll.options.map((option, index) => {
      const votes = getOptionVotes(option);

      return {
        color: RESULT_BAR_STYLES[index % RESULT_BAR_STYLES.length],
        id: option.id,
        pct: totalVotes > 0 ? Math.round((votes / totalVotes) * 100) : 0,
        text: option.text,
        votes,
      };
    });

    return sortMode === "votes"
      ? [...rows].sort((a, b) => b.votes - a.votes)
      : rows;
  }, [selectedPoll, sortMode, totalVotes]);

  const leadingRow = resultRows[0] ?? null;
  const loadedVotes = polls.reduce(
    (sum, poll) => sum + pollTotalVotes(poll),
    0,
  );

  return (
    <section className="space-y-6">
      <div className="rounded-xl border bg-card p-6 shadow-sm">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="flex items-center gap-3">
            <span className="rounded-lg bg-secondary p-3 text-secondary-foreground">
              <BarChart3 className="size-5" />
            </span>
            <div>
              <p className="text-sm font-medium text-primary">Live insights</p>
              <h1 className="text-3xl font-semibold tracking-tight">Results</h1>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              disabled={refreshing || loading}
              onClick={() => void loadPolls({ silent: true })}
              type="button"
              variant="outline"
            >
              <RefreshCw className={cn(refreshing && "animate-spin")} />
              Refresh
            </Button>
            {selectedPoll ? (
              <Button asChild variant="outline">
                <Link
                  params={{ slug: selectedPoll.slug } as never}
                  to="/polls/$slug"
                >
                  <ExternalLink />
                  Open poll
                </Link>
              </Button>
            ) : null}
          </div>
        </div>

        <div className="mt-6 grid gap-3 md:grid-cols-[1fr_180px_180px]">
          <label className="grid gap-2">
            <span className="text-sm font-medium">Poll</span>
            <div className="relative">
              <select
                className="h-10 w-full appearance-none rounded-md border bg-background px-3 pr-9 text-sm outline-none focus:ring-2 focus:ring-ring"
                disabled={loading || polls.length === 0}
                onChange={(event) => setSelectedSlug(event.target.value)}
                value={selectedPoll?.slug ?? ""}
              >
                {polls.map((poll) => (
                  <option key={poll.id} value={poll.slug}>
                    {poll.title}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            </div>
          </label>

          <label className="grid gap-2">
            <span className="text-sm font-medium">Sort</span>
            <div className="relative">
              <select
                className="h-10 w-full appearance-none rounded-md border bg-background px-3 pr-9 text-sm outline-none focus:ring-2 focus:ring-ring"
                onChange={(event) =>
                  setSortMode(event.target.value as SortMode)
                }
                value={sortMode}
              >
                <option value="votes">Most votes</option>
                <option value="original">Original order</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            </div>
          </label>

          <label className="grid gap-2">
            <span className="text-sm font-medium">Show</span>
            <div className="relative">
              <select
                className="h-10 w-full appearance-none rounded-md border bg-background px-3 pr-9 text-sm outline-none focus:ring-2 focus:ring-ring"
                onChange={(event) =>
                  setDisplayMode(event.target.value as DisplayMode)
                }
                value={displayMode}
              >
                <option value="percent">Percent</option>
                <option value="votes">Votes</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            </div>
          </label>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <article className="rounded-xl border bg-card p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <span className="text-sm font-medium text-muted-foreground">
              Selected votes
            </span>
            <Vote className="size-4 text-muted-foreground" />
          </div>
          <strong className="text-3xl font-semibold tracking-tight">
            {totalVotes.toLocaleString()}
          </strong>
        </article>

        <article className="rounded-xl border bg-card p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <span className="text-sm font-medium text-muted-foreground">
              Leading option
            </span>
            <Trophy className="size-4 text-muted-foreground" />
          </div>
          <strong className="line-clamp-1 text-xl font-semibold tracking-tight">
            {leadingRow?.text ?? "—"}
          </strong>
          <p className="mt-1 text-sm text-muted-foreground">
            {leadingRow
              ? `${leadingRow.pct}% · ${leadingRow.votes} votes`
              : "No votes"}
          </p>
        </article>

        <article className="rounded-xl border bg-card p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <span className="text-sm font-medium text-muted-foreground">
              Loaded votes
            </span>
            <RadioTower className="size-4 text-muted-foreground" />
          </div>
          <strong className="text-3xl font-semibold tracking-tight">
            {loadedVotes.toLocaleString()}
          </strong>
        </article>
      </div>

      <article className="rounded-xl border bg-card shadow-sm">
        <div className="flex flex-col gap-2 border-b p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">
              {selectedPoll?.title ?? "Poll results"}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {selectedPoll?.description?.trim() || "Current vote breakdown"}
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-secondary-foreground">
            <ArrowDownUp className="size-3.5" />
            {sortMode === "votes" ? "Sorted by votes" : "Original order"}
          </div>
        </div>

        <div className="grid gap-4 p-6">
          {loading ? (
            <div className="flex min-h-56 items-center justify-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" />
              Loading results
            </div>
          ) : error ? (
            <p className="rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
              {error}
            </p>
          ) : resultRows.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No poll options found.
            </p>
          ) : (
            resultRows.map((row) => (
              <div className="rounded-lg border bg-background p-4" key={row.id}>
                <div className="mb-3 flex items-center justify-between gap-3">
                  <span className="min-w-0 truncate font-medium">
                    {row.text}
                  </span>
                  <span className="shrink-0 text-sm text-muted-foreground">
                    {displayMode === "percent"
                      ? `${row.pct}%`
                      : `${row.votes.toLocaleString()} votes`}
                  </span>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-muted">
                  <span
                    className={cn(
                      "block h-full rounded-full transition-all duration-500",
                      row.color,
                    )}
                    style={{ width: `${row.pct}%` }}
                  />
                </div>
                <div className="mt-2 flex justify-between text-xs text-muted-foreground">
                  <span>{row.votes.toLocaleString()} votes</span>
                  <span>{row.pct}% share</span>
                </div>
              </div>
            ))
          )}
        </div>
      </article>
    </section>
  );
}
