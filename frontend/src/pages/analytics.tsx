import { useUser } from "@clerk/react";
import { Link } from "@tanstack/react-router";
import {
  Activity,
  BarChart3,
  ChevronDown,
  ExternalLink,
  FileText,
  Loader2,
  RefreshCw,
  Target,
  TrendingUp,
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

type StatusFilter = "all" | "live" | "draft" | "closed";
type MetricMode = "votes" | "options" | "share";

const ANALYTICS_BAR_COLORS = [
  "bg-emerald-500",
  "bg-blue-500",
  "bg-fuchsia-500",
  "bg-orange-500",
  "bg-cyan-500",
] as const;

function pollTotalVotes(poll: Poll) {
  return (
    poll.options?.reduce((sum, option) => sum + getOptionVotes(option), 0) ?? 0
  );
}

function pollStatus(poll: Poll): StatusFilter {
  if (poll.isClosed) {
    return "closed";
  }

  if (poll.isPublished) {
    return "live";
  }

  return "draft";
}

function statusLabel(status: StatusFilter) {
  const labels: Record<StatusFilter, string> = {
    all: "All",
    closed: "Closed",
    draft: "Draft",
    live: "Live",
  };

  return labels[status];
}

function metricLabel(metric: MetricMode) {
  const labels: Record<MetricMode, string> = {
    options: "Options",
    share: "Vote share",
    votes: "Votes",
  };

  return labels[metric];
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

export function AnalyticsPage() {
  const client = useBackendClient();
  const { isLoaded, isSignedIn } = useUser();
  const [polls, setPolls] = useState<Poll[]>([]);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [metricMode, setMetricMode] = useState<MetricMode>("votes");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAnalytics = useCallback(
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
      } catch (loadError) {
        setError(getErrorMessage(loadError, "Failed to load analytics."));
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
        void loadAnalytics();
      });
    }
  }, [isLoaded, loadAnalytics]);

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

  const filteredPolls = useMemo(
    () =>
      statusFilter === "all"
        ? polls
        : polls.filter((poll) => pollStatus(poll) === statusFilter),
    [polls, statusFilter],
  );

  const totalVotes = polls.reduce((sum, poll) => sum + pollTotalVotes(poll), 0);
  const livePolls = polls.filter((poll) => pollStatus(poll) === "live").length;
  const averageVotes =
    polls.length > 0 ? Math.round(totalVotes / polls.length) : 0;
  const topPoll =
    [...polls].sort((a, b) => pollTotalVotes(b) - pollTotalVotes(a))[0] ?? null;
  const maxVotes = Math.max(1, ...filteredPolls.map(pollTotalVotes));
  const maxOptions = Math.max(
    1,
    ...filteredPolls.map((poll) => poll.options?.length ?? 0),
  );

  const analyticsRows = useMemo(() => {
    const rows = filteredPolls.map((poll, index) => {
      const votes = pollTotalVotes(poll);
      const options = poll.options?.length ?? 0;
      const share = totalVotes > 0 ? Math.round((votes / totalVotes) * 100) : 0;
      const metricValue =
        metricMode === "votes"
          ? votes
          : metricMode === "options"
            ? options
            : share;
      const width =
        metricMode === "votes"
          ? Math.round((votes / maxVotes) * 100)
          : metricMode === "options"
            ? Math.round((options / maxOptions) * 100)
            : share;

      return {
        color: ANALYTICS_BAR_COLORS[index % ANALYTICS_BAR_COLORS.length],
        id: poll.id,
        metricValue,
        options,
        poll,
        share,
        status: pollStatus(poll),
        votes,
        width,
      };
    });

    return rows.sort((a, b) => b.metricValue - a.metricValue);
  }, [filteredPolls, maxOptions, maxVotes, metricMode, totalVotes]);

  const cards = [
    {
      icon: Vote,
      label: "Total votes",
      value: totalVotes.toLocaleString(),
    },
    {
      icon: Activity,
      label: "Live polls",
      value: livePolls.toLocaleString(),
    },
    {
      icon: TrendingUp,
      label: "Avg votes",
      value: averageVotes.toLocaleString(),
    },
    {
      icon: Target,
      label: "Top poll",
      value: topPoll ? pollTotalVotes(topPoll).toLocaleString() : "0",
    },
  ];

  return (
    <section className="space-y-6">
      <div className="rounded-xl border bg-card p-6 shadow-sm">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div>
            <p className="text-sm font-medium text-primary">Analytics</p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight">
              Poll performance
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Track participation, compare poll activity, and watch vote totals
              update live.
            </p>
          </div>

          <Button
            disabled={refreshing || loading}
            onClick={() => void loadAnalytics({ silent: true })}
            type="button"
            variant="outline"
          >
            <RefreshCw className={cn(refreshing && "animate-spin")} />
            Refresh
          </Button>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <label className="grid gap-2">
            <span className="text-sm font-medium">Poll status</span>
            <div className="relative">
              <select
                className="h-10 w-full appearance-none rounded-md border bg-background px-3 pr-9 text-sm outline-none focus:ring-2 focus:ring-ring"
                onChange={(event) =>
                  setStatusFilter(event.target.value as StatusFilter)
                }
                value={statusFilter}
              >
                <option value="all">All polls</option>
                <option value="live">Live polls</option>
                <option value="draft">Draft polls</option>
                <option value="closed">Closed polls</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            </div>
          </label>

          <label className="grid gap-2">
            <span className="text-sm font-medium">Metric</span>
            <div className="relative">
              <select
                className="h-10 w-full appearance-none rounded-md border bg-background px-3 pr-9 text-sm outline-none focus:ring-2 focus:ring-ring"
                onChange={(event) =>
                  setMetricMode(event.target.value as MetricMode)
                }
                value={metricMode}
              >
                <option value="votes">Votes</option>
                <option value="options">Options</option>
                <option value="share">Vote share</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            </div>
          </label>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <article
            className="rounded-xl border bg-card p-5 shadow-sm"
            key={card.label}
          >
            <span className="mb-5 inline-flex rounded-lg bg-secondary p-2 text-secondary-foreground">
              <card.icon className="size-4" />
            </span>
            <p className="text-sm text-muted-foreground">{card.label}</p>
            <strong className="mt-2 block truncate text-3xl font-semibold tracking-tight">
              {card.value}
            </strong>
          </article>
        ))}
      </div>

      <article className="rounded-xl border bg-card shadow-sm">
        <div className="flex flex-col gap-2 border-b p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">
              Performance breakdown
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {statusLabel(statusFilter)} polls sorted by selected metric.
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-secondary-foreground">
            <BarChart3 className="size-3.5" />
            {metricLabel(metricMode)}
          </div>
        </div>

        <div className="grid gap-4 p-6">
          {loading ? (
            <div className="flex min-h-56 items-center justify-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" />
              Loading analytics
            </div>
          ) : error ? (
            <p className="rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
              {error}
            </p>
          ) : analyticsRows.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No polls match this filter.
            </p>
          ) : (
            analyticsRows.map((row) => (
              <div className="rounded-lg border bg-background p-4" key={row.id}>
                <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <Link
                      className="truncate font-medium hover:text-primary hover:underline"
                      params={{ slug: row.poll.slug } as never}
                      to="/polls/$slug"
                    >
                      {row.poll.title}
                    </Link>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {statusLabel(row.status)} · {row.options} options ·{" "}
                      {row.share}% of loaded votes
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <span>{row.votes.toLocaleString()} votes</span>
                    <Button asChild size="sm" variant="ghost">
                      <Link
                        params={{ slug: row.poll.slug } as never}
                        to="/polls/$slug"
                      >
                        <ExternalLink />
                        Open
                      </Link>
                    </Button>
                  </div>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-muted">
                  <span
                    className={cn(
                      "block h-full rounded-full transition-all duration-500",
                      row.color,
                    )}
                    style={{ width: `${row.width}%` }}
                  />
                </div>
              </div>
            ))
          )}
        </div>
      </article>

      <article className="rounded-xl border bg-card p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <span className="rounded-lg bg-secondary p-3 text-secondary-foreground">
            <FileText className="size-5" />
          </span>
          <div>
            <h2 className="text-lg font-semibold tracking-tight">
              Top performer
            </h2>
            <p className="text-sm text-muted-foreground">
              {topPoll
                ? `${topPoll.title} has ${pollTotalVotes(topPoll).toLocaleString()} votes.`
                : "Create or load polls to see the leader."}
            </p>
          </div>
        </div>
      </article>
    </section>
  );
}
