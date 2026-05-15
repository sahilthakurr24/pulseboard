import { useParams } from "@tanstack/react-router";
import { AlertCircle, Loader2, RadioTower, Send, Share2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  getOptionVotes,
  getPoll,
  normalizePoll,
  publishPoll,
  votePoll,
} from "@/features/polls/poll-api";
import type { Poll, VoteUpdatedPayload } from "@/features/polls/poll-types";
import { useAllVoteUpdates } from "@/features/polls/use-vote-updates";
import { useBackendClient } from "@/hooks/use-backend-client";
import { getErrorMessage, HttpError } from "@/lib/api";

function mergePollWithoutLoweringVotes(current: Poll | null, next: Poll): Poll {
  if (!current?.options || !next.options) {
    return next;
  }

  return normalizePoll({
    ...next,
    options: next.options.map((nextOption) => {
      const currentOption = current.options?.find(
        (option) => option.id === nextOption.id,
      );

      if (!currentOption) {
        return nextOption;
      }

      return {
        ...nextOption,
        votesCount: Math.max(
          getOptionVotes(currentOption),
          getOptionVotes(nextOption),
        ),
      };
    }),
  });
}

export function PollDetailPage() {
  const { slug } = useParams({ from: "/polls/$slug" });
  const client = useBackendClient();
  const [poll, setPoll] = useState<Poll | null>(null);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorStatus, setErrorStatus] = useState<number | null>(null);

  useEffect(() => {
    let active = true;

    async function loadPoll() {
      try {
        setLoading(true);
        setError(null);
        setErrorStatus(null);
        const nextPoll = await getPoll(slug);

        if (active) {
          setPoll(nextPoll.poll);
        }
      } catch (loadError) {
        if (active) {
          setError(getErrorMessage(loadError, "Failed to load poll."));
          setErrorStatus(
            loadError instanceof HttpError ? loadError.status : null,
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadPoll();

    return () => {
      active = false;
    };
  }, [slug]);

  const handleVoteUpdate = useCallback(
    (payload: VoteUpdatedPayload) => {
      const isUpdatedPoll =
        payload.pollSlug === slug ||
        payload.slug === slug ||
        payload.pollId === poll?.id ||
        payload.id === poll?.id;

      if (!isUpdatedPoll) {
        return;
      }

      setPoll((current) => {
        if (!current?.options) {
          return current;
        }

        return normalizePoll({
          ...current,
          options: current.options.map((option) => {
            const updated = payload.options.find(
              (item) => item.id === option.id,
            );

            return updated
              ? { ...option, votesCount: getOptionVotes(updated) }
              : option;
          }),
        });
      });
    },
    [poll?.id, slug],
  );

  useAllVoteUpdates(handleVoteUpdate);

  const totalVotes = useMemo(
    () =>
      poll?.options?.reduce(
        (total, option) => total + (option.votesCount ?? 0),
        0,
      ) ?? 0,
    [poll],
  );

  async function handleVote() {
    if (!selectedOptionId) {
      setError("Select an option before voting.");
      setErrorStatus(null);
      return;
    }

    const previousPoll = poll;

    try {
      setSubmitting(true);
      setError(null);
      setErrorStatus(null);
      setPoll((current) => {
        if (!current?.options) {
          return current;
        }

        return normalizePoll({
          ...current,
          options: current.options.map((option) =>
            option.id === selectedOptionId
              ? {
                  ...option,
                  votesCount: getOptionVotes(option) + 1,
                }
              : option,
          ),
        });
      });
      const updatedPoll = await votePoll(client, slug, selectedOptionId);
      setPoll((current) => mergePollWithoutLoweringVotes(current, updatedPoll));
    } catch (voteError) {
      setPoll(previousPoll);
      setError(getErrorMessage(voteError, "Failed to submit vote."));
      setErrorStatus(voteError instanceof HttpError ? voteError.status : null);
    } finally {
      setSubmitting(false);
    }
  }

  async function handlePublish() {
    try {
      setSubmitting(true);
      setError(null);
      setErrorStatus(null);
      const updatedPoll = await publishPoll(client, slug);
      setPoll(updatedPoll);
    } catch (publishError) {
      setError(getErrorMessage(publishError, "Failed to publish results."));
      setErrorStatus(
        publishError instanceof HttpError ? publishError.status : null,
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" />
        Loading poll
      </div>
    );
  }

  if (!poll) {
    return (
      <p className="text-sm text-destructive">{error ?? "Poll not found."}</p>
    );
  }

  return (
    <section className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <article className="rounded-xl border bg-card shadow-sm">
        <div className="border-b p-6">
          <p className="text-sm font-medium text-primary">Live poll</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">
            {poll.title}
          </h1>
          {poll.description ? (
            <p className="mt-2 text-sm text-muted-foreground">
              {poll.description}
            </p>
          ) : null}
        </div>

        <div className="grid gap-3 p-6">
          {poll.options?.map((option) => {
            const votesCount = option.votesCount ?? 0;
            const percent =
              totalVotes > 0 ? Math.round((votesCount / totalVotes) * 100) : 0;

            return (
              <label
                className="grid gap-3 rounded-lg border bg-background p-4 transition-colors hover:bg-accent/40"
                key={option.id}
              >
                <div className="flex items-center gap-3">
                  <input
                    checked={selectedOptionId === option.id}
                    className="size-4"
                    onChange={() => setSelectedOptionId(option.id)}
                    type="radio"
                  />
                  <span className="flex-1 font-medium">{option.text}</span>
                  <span className="text-sm text-muted-foreground">
                    {votesCount} votes
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <span
                    className="block h-full rounded-full bg-primary"
                    style={{ width: `${percent}%` }}
                  />
                </div>
              </label>
            );
          })}
        </div>

        <div className="flex flex-col gap-3 border-t p-6 sm:flex-row sm:justify-between">
          <Button onClick={handleVote} disabled={submitting}>
            {submitting ? <Loader2 className="animate-spin" /> : <Send />}
            Submit vote
          </Button>
          <Button
            onClick={handlePublish}
            disabled={submitting}
            variant="outline"
          >
            Publish results
          </Button>
        </div>
      </article>

      <aside className="space-y-6">
        <article className="rounded-xl border bg-card p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <span className="rounded-lg bg-primary/10 p-3 text-primary">
              <RadioTower className="size-5" />
            </span>
            <div>
              <p className="text-sm font-medium">Realtime voting</p>
              <p className="text-sm text-muted-foreground">
                Listening for vote-updated
              </p>
            </div>
          </div>
          <div className="mt-5 rounded-lg border bg-background p-4">
            <p className="text-sm text-muted-foreground">Total votes</p>
            <p className="mt-1 text-3xl font-semibold tracking-tight">
              {totalVotes}
            </p>
          </div>
          <Button
            className="mt-4 w-full"
            onClick={() =>
              void navigator.clipboard.writeText(window.location.href)
            }
            variant="outline"
          >
            <Share2 />
            Copy poll link
          </Button>
        </article>

        {error ? (
          <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <div>
                <p className="font-medium">
                  {errorStatus
                    ? `Request failed (${errorStatus})`
                    : "Request failed"}
                </p>
                <p className="mt-1">{error}</p>
              </div>
            </div>
          </div>
        ) : null}
      </aside>
    </section>
  );
}
