import { useUser } from "@clerk/react";
import { Link } from "@tanstack/react-router";
import {
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  Copy,
  FileText,
  Link2,
  Loader2,
  Plus,
  RadioTower,
  Share2,
  Sparkles,
  Vote,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  getOptionVotes,
  getPoll,
  getMyPolls,
  getPublicPolls,
  normalizePoll,
} from "@/features/polls/poll-api";
import type { Poll, VoteUpdatedPayload } from "@/features/polls/poll-types";
import { useAllVoteUpdates } from "@/features/polls/use-vote-updates";
import { useBackendClient } from "@/hooks/use-backend-client";
import { getErrorMessage } from "@/lib/api";
import { cn } from "@/lib/utils";

type PollStatus = "Live" | "Draft" | "Closed";

const OPTION_BAR_COLORS = [
  "bg-primary",
  "bg-sky-500",
  "bg-amber-500",
  "bg-rose-500",
] as const;

const DASHBOARD_BAR_COLORS = [
  "bg-emerald-500",
  "bg-sky-500",
  "bg-violet-500",
  "bg-amber-500",
] as const;

function pollTotalVotes(poll: Poll): number {
  return poll.options?.reduce((sum, o) => sum + (o.votesCount ?? 0), 0) ?? 0;
}

function pollStatus(poll: Poll): PollStatus {
  if (poll.isClosed) {
    return "Closed";
  }

  if (poll.isPublished) {
    return "Live";
  }

  return "Draft";
}

function formatUpdated(iso?: string | null): string {
  if (!iso) {
    return "—";
  }

  const date = new Date(iso);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  const diffMs = Date.now() - date.getTime();
  const sec = Math.floor(diffMs / 1000);

  if (sec < 45) {
    return "Just now";
  }

  const min = Math.floor(sec / 60);

  if (min < 60) {
    return `${min}m ago`;
  }

  const hr = Math.floor(min / 60);

  if (hr < 24) {
    return `${hr}h ago`;
  }

  const days = Math.floor(hr / 24);

  if (days < 7) {
    return `${days}d ago`;
  }

  return date.toLocaleDateString();
}

function formatVoteCount(n: number): string {
  return n.toLocaleString();
}

function pickSpotlightPoll(polls: Poll[]): Poll | null {
  const live = polls.filter(
    (p) => p.isPublished && !p.isClosed && (p.options?.length ?? 0) > 0,
  );

  if (live.length > 0) {
    return (
      [...live].sort((a, b) => pollTotalVotes(b) - pollTotalVotes(a))[0] ?? null
    );
  }

  const withOptions = polls.filter((p) => (p.options?.length ?? 0) > 0);

  if (withOptions.length > 0) {
    return (
      [...withOptions].sort(
        (a, b) =>
          new Date(b.updatedAt ?? b.createdAt ?? 0).getTime() -
          new Date(a.updatedAt ?? a.createdAt ?? 0).getTime(),
      )[0] ?? null
    );
  }

  return (
    [...polls].sort(
      (a, b) =>
        new Date(b.updatedAt ?? b.createdAt ?? 0).getTime() -
        new Date(a.updatedAt ?? a.createdAt ?? 0).getTime(),
    )[0] ?? null
  );
}

async function hydratePollVotes(polls: Poll[]) {
  const hydrated = await Promise.all(
    polls.map(async (poll) => {
      if (!poll.slug) {
        return normalizePoll(poll);
      }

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

  return hydrated;
}

export function HomePage() {
  const client = useBackendClient();
  const { isLoaded, isSignedIn } = useUser();
  const [polls, setPolls] = useState<Poll[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copyDone, setCopyDone] = useState(false);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        setLoading(true);
        setError(null);

        const list = isSignedIn
          ? (await getMyPolls(client)).polls
          : await getPublicPolls();
        const hydratedList = await hydratePollVotes(
          Array.isArray(list) ? list : [],
        );

        if (active) {
          setPolls(hydratedList);
        }
      } catch (loadError) {
        if (active) {
          setError(getErrorMessage(loadError, "Failed to load polls."));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    if (isLoaded) {
      void load();
    }

    return () => {
      active = false;
    };
  }, [client, isLoaded, isSignedIn]);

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

  const spotlight = useMemo(() => pickSpotlightPoll(polls), [polls]);

  const spotlightTotalVotes = spotlight ? pollTotalVotes(spotlight) : 0;

  const spotlightOptionRows = useMemo(() => {
    if (!spotlight?.options?.length) {
      return [];
    }

    const total = pollTotalVotes(spotlight);

    return spotlight.options.map((option, index) => ({
      color: OPTION_BAR_COLORS[index % OPTION_BAR_COLORS.length],
      id: option.id,
      pct: total > 0 ? Math.round(((option.votesCount ?? 0) / total) * 100) : 0,
      text: option.text,
      votes: option.votesCount ?? 0,
    }));
  }, [spotlight]);

  const leadingPct = useMemo(() => {
    if (!spotlightOptionRows.length || spotlightTotalVotes === 0) {
      return 0;
    }

    return Math.max(...spotlightOptionRows.map((r) => r.pct));
  }, [spotlightOptionRows, spotlightTotalVotes]);

  const stats = useMemo(() => {
    const totalVotes = polls.reduce((sum, p) => sum + pollTotalVotes(p), 0);
    const live = polls.filter((p) => p.isPublished && !p.isClosed).length;
    const drafts = polls.filter((p) => !p.isPublished && !p.isClosed).length;
    const closed = polls.filter((p) => p.isClosed).length;

    return [
      {
        change: `${polls.length} total`,
        icon: Vote,
        label: "Total votes",
        value: formatVoteCount(totalVotes),
      },
      {
        change: `${live} live`,
        icon: RadioTower,
        label: "Live polls",
        value: formatVoteCount(live),
      },
      {
        change: `${drafts} unpublished`,
        icon: FileText,
        label: "Drafts",
        value: formatVoteCount(drafts),
      },
      {
        change: `${closed} ended`,
        icon: CheckCircle2,
        label: "Closed",
        value: formatVoteCount(closed),
      },
    ];
  }, [polls]);

  const recentSorted = useMemo(
    () =>
      [...polls].sort(
        (a, b) =>
          new Date(b.updatedAt ?? b.createdAt ?? 0).getTime() -
          new Date(a.updatedAt ?? a.createdAt ?? 0).getTime(),
      ),
    [polls],
  );

  const maxVotesInRecent = useMemo(
    () => Math.max(1, ...recentSorted.map((p) => pollTotalVotes(p))),
    [recentSorted],
  );

  const topByVotes = useMemo(() => {
    const sorted = [...polls]
      .sort((a, b) => pollTotalVotes(b) - pollTotalVotes(a))
      .slice(0, 4);
    const max = Math.max(1, ...sorted.map((p) => pollTotalVotes(p)));

    return sorted.map((p, index) => ({
      color: DASHBOARD_BAR_COLORS[index % DASHBOARD_BAR_COLORS.length],
      label: p.title,
      slug: p.slug,
      value: Math.round((pollTotalVotes(p) / max) * 100),
    }));
  }, [polls]);

  const pollPath = spotlight ? `/polls/${spotlight.slug}` : "";
  const fullShareUrl =
    typeof window !== "undefined" && spotlight
      ? `${window.location.origin}${pollPath}`
      : "";

  const copyShareLink = useCallback(async () => {
    if (!fullShareUrl) {
      return;
    }

    try {
      await navigator.clipboard.writeText(fullShareUrl);
      setCopyDone(true);
      window.setTimeout(() => setCopyDone(false), 2000);
    } catch {
      setCopyDone(false);
    }
  }, [fullShareUrl]);

  return (
    <div className="space-y-6">
      <section className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
          <div className="grid gap-8 p-6 sm:p-8 lg:grid-cols-[1fr_330px] lg:items-center">
            <div>
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border bg-background px-3 py-1 text-xs font-medium text-muted-foreground">
                <span className="size-2 rounded-full bg-primary" />
                Live polling dashboard
              </div>
              <h1 className="max-w-3xl text-3xl font-semibold tracking-tight text-card-foreground sm:text-5xl">
                Create, share, and monitor live polls in one focused workspace.
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-7 text-muted-foreground">
                Track votes as they arrive, share public poll links, and keep
                every poll ready for webinars, events, classrooms, and team
                meetings.
              </p>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <Button asChild size="lg">
                  <Link to="/polls/create">
                    <Plus />
                    New poll
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline">
                  <Link to="/polls">
                    <Link2 />
                    My polls
                  </Link>
                </Button>
              </div>
            </div>

            <div className="rounded-xl border bg-background p-4 shadow-sm">
              {loading ? (
                <div className="flex min-h-72 items-center justify-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="size-4 animate-spin" />
                  Loading poll preview
                </div>
              ) : error ? (
                <p className="py-8 text-sm text-destructive">{error}</p>
              ) : spotlight ? (
                <>
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {spotlight.title}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {spotlight.description?.trim() || pollStatus(spotlight)}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
                      {formatVoteCount(spotlightTotalVotes)} votes
                    </span>
                  </div>
                  <div className="mt-5 rounded-lg border bg-card p-4">
                    <p className="text-sm font-semibold">Options</p>
                    <div className="mt-4 space-y-3">
                      {spotlightOptionRows.length > 0 ? (
                        spotlightOptionRows.map((option) => (
                          <div key={option.id}>
                            <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                              <span className="min-w-0 truncate font-medium">
                                {option.text}
                              </span>
                              <span className="shrink-0 text-muted-foreground">
                                {option.pct}% · {formatVoteCount(option.votes)}
                              </span>
                            </div>
                            <div className="h-2 overflow-hidden rounded-full bg-muted">
                              <span
                                className={cn(
                                  "block h-full rounded-full",
                                  option.color,
                                )}
                                style={{ width: `${option.pct}%` }}
                              />
                            </div>
                          </div>
                        ))
                      ) : (
                        <p className="text-xs text-muted-foreground">
                          No options on this poll yet.
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <Button
                      disabled={!fullShareUrl}
                      onClick={() => void copyShareLink()}
                      type="button"
                      variant="secondary"
                    >
                      <Copy />
                      {copyDone ? "Copied" : "Copy link"}
                    </Button>
                    <Button asChild variant="outline">
                      <Link
                        params={{ slug: spotlight.slug } as never}
                        to="/polls/$slug"
                      >
                        <Share2 />
                        Open
                      </Link>
                    </Button>
                  </div>
                </>
              ) : (
                <div className="py-8 text-center text-sm text-muted-foreground">
                  {isSignedIn ? (
                    <>
                      <p>No polls yet.</p>
                      <Button asChild className="mt-4" size="sm">
                        <Link to="/polls/create">Create your first poll</Link>
                      </Button>
                    </>
                  ) : (
                    <p>
                      No public polls loaded. Sign in to create and manage your
                      own.
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        <aside className="rounded-xl border bg-card p-6 shadow-sm">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-sm font-medium text-muted-foreground">
                Share path
              </p>
              <p className="mt-1 truncate font-mono text-lg font-semibold tracking-tight">
                {spotlight ? pollPath : "—"}
              </p>
            </div>
            <div className="rounded-lg bg-primary/10 p-3 text-primary">
              <Sparkles className="size-5" />
            </div>
          </div>
          <div className="mt-6 rounded-lg border bg-background p-4">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium">Top option share</span>
              <span className="text-muted-foreground">
                {spotlightTotalVotes > 0 ? `${leadingPct}%` : "—"}
              </span>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
              <span
                className="block h-full rounded-full bg-primary transition-all duration-300"
                style={{
                  width: spotlightTotalVotes > 0 ? `${leadingPct}%` : "0%",
                }}
              />
            </div>
          </div>
          <div className="mt-6 grid gap-3 text-sm">
            {spotlight ? (
              <>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="size-4 shrink-0 text-primary" />
                  <span>Status: {pollStatus(spotlight)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="size-4 shrink-0 text-primary" />
                  <span>
                    {spotlight.options?.length ?? 0} option
                    {(spotlight.options?.length ?? 0) === 1 ? "" : "s"}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="size-4 shrink-0 text-primary" />
                  <span>
                    {spotlight.allowAnonymous
                      ? "Anonymous votes allowed"
                      : "Signed-in voters"}
                  </span>
                </div>
              </>
            ) : (
              <p className="text-muted-foreground">
                Select a poll with options to see details here.
              </p>
            )}
          </div>
        </aside>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {loading ? (
          <div className="col-span-full flex min-h-32 items-center justify-center gap-2 rounded-xl border bg-card p-6 text-sm text-muted-foreground shadow-sm">
            <Loader2 className="size-4 animate-spin" />
            Loading stats
          </div>
        ) : error ? (
          <p className="col-span-full rounded-xl border border-destructive/30 bg-card p-6 text-sm text-destructive shadow-sm">
            {error}
          </p>
        ) : (
          stats.map((stat) => (
            <article
              className="rounded-xl border bg-card p-5 shadow-sm"
              key={stat.label}
            >
              <div className="mb-5 flex items-center justify-between">
                <span className="text-sm font-medium text-muted-foreground">
                  {stat.label}
                </span>
                <span className="rounded-lg bg-secondary p-2 text-secondary-foreground">
                  <stat.icon className="size-4" />
                </span>
              </div>
              <div className="flex items-end justify-between gap-3">
                <strong className="text-3xl font-semibold tracking-tight">
                  {stat.value}
                </strong>
                <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
                  {stat.change}
                </span>
              </div>
            </article>
          ))
        )}
      </section>

      <section className="grid items-stretch gap-6 xl:grid-cols-[1fr_360px]">
        <article className="rounded-xl border bg-card shadow-sm">
          <div className="flex flex-col gap-4 border-b p-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xl font-semibold tracking-tight">
                Recent polls
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {isSignedIn
                  ? "Your polls, newest first."
                  : "Public polls, newest first."}
              </p>
            </div>
            <Button asChild variant="outline">
              <Link to="/polls">
                View all
                <ArrowUpRight />
              </Link>
            </Button>
          </div>

          <div className="divide-y">
            {loading ? (
              <div className="flex min-h-56 items-center justify-center gap-2 p-5 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" />
                Loading polls
              </div>
            ) : error ? (
              <p className="p-5 text-sm text-destructive">{error}</p>
            ) : recentSorted.length === 0 ? (
              <p className="p-5 text-sm text-muted-foreground">
                {isSignedIn
                  ? "You have no polls yet. Create one to see it here."
                  : "No public polls are available yet."}
              </p>
            ) : (
              recentSorted.map((poll) => {
                const status = pollStatus(poll);
                const votes = pollTotalVotes(poll);
                const voteSharePct =
                  status === "Closed"
                    ? 100
                    : Math.round((votes / maxVotesInRecent) * 100);

                return (
                  <div
                    className="grid gap-4 p-5 md:grid-cols-[1fr_120px_120px_90px] md:items-center"
                    key={poll.id}
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          className="font-medium hover:text-primary hover:underline"
                          params={{ slug: poll.slug } as never}
                          to="/polls/$slug"
                        >
                          {poll.title}
                        </Link>
                        <StatusBadge status={status} />
                      </div>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {poll.description?.trim() || "No description"}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm font-medium">
                        {formatVoteCount(votes)}
                      </p>
                      <p className="text-xs text-muted-foreground">votes</p>
                    </div>
                    <div>
                      <div className="h-2 overflow-hidden rounded-full bg-muted">
                        <span
                          className="block h-full rounded-full bg-primary transition-all duration-300"
                          style={{ width: `${voteSharePct}%` }}
                        />
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {status === "Closed"
                          ? "Closed"
                          : `${voteSharePct}% vs busiest in list`}
                      </p>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {formatUpdated(poll.updatedAt ?? poll.createdAt)}
                    </p>
                  </div>
                );
              })
            )}
          </div>
        </article>

        <aside className="h-full">
          <article className="flex h-full flex-col rounded-xl border bg-card p-6 shadow-sm">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold tracking-tight">
                  Top by votes
                </h2>
                <p className="text-sm text-muted-foreground">
                  Across loaded polls.
                </p>
              </div>
              <BarChart3 className="size-5 text-muted-foreground" />
            </div>
            {loading ? (
              <div className="flex flex-1 items-center justify-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" />
                Loading
              </div>
            ) : topByVotes.length === 0 ? (
              <p className="text-sm text-muted-foreground">No poll data yet.</p>
            ) : (
              <div className="space-y-4">
                {topByVotes.map((row) => (
                  <div key={row.slug}>
                    <div className="mb-1.5 flex items-center justify-between gap-2 text-sm">
                      <Link
                        className="min-w-0 truncate font-medium hover:text-primary hover:underline"
                        params={{ slug: row.slug } as never}
                        to="/polls/$slug"
                      >
                        {row.label}
                      </Link>
                      <span className="shrink-0 text-muted-foreground">
                        {row.value}%
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-muted">
                      <span
                        className={cn(
                          "block h-full rounded-full transition-all duration-300",
                          row.color,
                        )}
                        style={{ width: `${row.value}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </article>
        </aside>
      </section>
    </div>
  );
}

function StatusBadge({ status }: { status: PollStatus }) {
  const styles: Record<PollStatus, string> = {
    Live: "bg-primary/10 text-primary",
    Draft: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    Closed: "bg-muted text-muted-foreground",
  };

  return (
    <span
      className={cn(
        "rounded-full px-2.5 py-1 text-xs font-semibold",
        styles[status],
      )}
    >
      {status}
    </span>
  );
}
