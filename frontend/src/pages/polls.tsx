import { useUser } from "@clerk/react";
import { Link } from "@tanstack/react-router";
import { ExternalLink, FileText, Loader2, Plus, Trash2 } from "lucide-react";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";

import {
  deletePoll,
  getMyPolls,
  getOptionVotes,
} from "@/features/polls/poll-api";

import type { Poll } from "@/features/polls/poll-types";

import { useBackendClient } from "@/hooks/use-backend-client";
import { getErrorMessage } from "@/lib/api";

function pollTotalVotes(poll: Poll) {
  return (
    poll.options?.reduce((sum, option) => sum + getOptionVotes(option), 0) ?? 0
  );
}

function PollList({
  emptyText,
  onDelete,
  polls,
  showOwnerActions = false,
  title,
}: {
  emptyText: string;

  onDelete?: (slug: string) => Promise<void>;

  polls: Poll[];

  showOwnerActions?: boolean;

  title: string;
}) {
  if (!Array.isArray(polls)) {
    return null;
  }

  return (
    <article className="rounded-xl border bg-background">
      <div className="border-b p-4">
        <h2 className="font-semibold">{title}</h2>
      </div>

      {polls.length === 0 ? (
        <div className="flex min-h-48 items-center justify-center p-6 text-center text-sm text-muted-foreground">
          {emptyText}
        </div>
      ) : (
        <div className="divide-y">
          {polls.map((poll) => (
            <div
              className="grid gap-4 p-5 md:grid-cols-[1fr_auto] md:items-center"
              key={poll.id}
            >
              <div className="flex min-w-0 items-start gap-3">
                <span className="rounded-lg bg-secondary p-2 text-secondary-foreground">
                  <FileText className="size-4" />
                </span>

                <div className="min-w-0 flex-1">
                  <h3 className="truncate font-medium">{poll.title}</h3>

                  <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                    {poll.description || "No description"}
                  </p>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {poll.options?.length ?? 0} options ·{" "}
                    {pollTotalVotes(poll).toLocaleString()} votes
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button asChild variant="outline">
                  <Link params={{ slug: poll.slug } as never} to="/polls/$slug">
                    <ExternalLink />
                    Open
                  </Link>
                </Button>

                {showOwnerActions && onDelete ? (
                  <Button
                    onClick={() => void onDelete(poll.slug)}
                    variant="destructive"
                  >
                    <Trash2 />
                    Delete
                  </Button>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      )}
    </article>
  );
}

function LoadingState() {
  return (
    <div className="flex min-h-56 items-center justify-center gap-2 p-6 text-sm text-muted-foreground">
      <Loader2 className="size-4 animate-spin" />
      Loading polls
    </div>
  );
}

function ErrorState({ message }: { message: string }) {
  return (
    <div className="flex min-h-48 items-center justify-center p-6 text-center text-sm text-destructive">
      {message}
    </div>
  );
}

export function PollsPage() {
  const client = useBackendClient();

  const { isLoaded, isSignedIn } = useUser();

  const [myPolls, setMyPolls] = useState<Poll[]>([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadPolls() {
      try {
        setLoading(true);

        setError(null);

        const ownPolls = isSignedIn ? (await getMyPolls(client)).polls : [];

        if (!active) {
          return;
        }

        setMyPolls(ownPolls);
      } catch (loadError) {
        if (!active) {
          return;
        }

        setError(getErrorMessage(loadError, "Failed to load polls."));
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    if (isLoaded) {
      void loadPolls();
    }

    return () => {
      active = false;
    };
  }, [client, isLoaded, isSignedIn]);

  async function handleDelete(slug: string) {
    await deletePoll(client, slug);

    setMyPolls((polls) => polls.filter((poll) => poll.slug !== slug));
  }

  return (
    <div className="space-y-6">
      <section className="rounded-xl border bg-card shadow-sm">
        <div className="flex flex-col gap-4 border-b p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-primary">Poll management</p>

            <h1 className="mt-1 text-3xl font-semibold tracking-tight">
              My Polls
            </h1>

            <p className="mt-2 text-sm text-muted-foreground">
              Review your polls, open live links, and manage drafts.
            </p>
          </div>

          <Button asChild>
            <Link to="/polls/create">
              <Plus />
              New poll
            </Link>
          </Button>
        </div>

        {loading ? (
          <LoadingState />
        ) : error ? (
          <ErrorState message={error} />
        ) : (
          <div className="p-6">
            <PollList
              emptyText="Create your first poll to see it here."
              onDelete={handleDelete}
              polls={myPolls}
              showOwnerActions
              title="My polls"
            />
          </div>
        )}
      </section>
    </div>
  );
}
