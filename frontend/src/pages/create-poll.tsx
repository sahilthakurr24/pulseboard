import { Link, useNavigate } from "@tanstack/react-router";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { createPoll } from "@/features/polls/poll-api";
import { useBackendClient } from "@/hooks/use-backend-client";
import { getErrorMessage } from "@/lib/api";

function capitalizeFirstLetter(value: string) {
  const trimmed = value.trim();

  if (!trimmed) {
    return "";
  }

  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

export function CreatePollPage() {
  const client = useBackendClient();
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [allowAnonymous, setAllowAnonymous] = useState(true);
  const [expirationHours, setExpirationHours] = useState(24);
  const [options, setOptions] = useState(["", "", ""]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanTitle = capitalizeFirstLetter(title);
    const cleanDescription = capitalizeFirstLetter(description);
    const cleanOptions = options
      .map((option) => capitalizeFirstLetter(option))
      .filter(Boolean);

    if (!cleanTitle || cleanOptions.length < 2) {
      setError("Add a title and at least two options.");
      return;
    }

    try {
      setSubmitting(true);
      setError(null);
      const response = await createPoll(client, {
        allowAnonymous,
        description: cleanDescription,
        expirationHours,
        options: cleanOptions.map((text) => ({ text })),
        title: cleanTitle,
      });

      await navigate({
        to: "/polls/$slug",

        params: {
          slug: response.poll.slug,
        },
      });
    } catch (createError) {
      setError(getErrorMessage(createError, "Failed to create poll."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="mx-auto max-w-3xl rounded-xl border bg-card shadow-sm">
      <div className="border-b p-6">
        <p className="text-sm font-medium text-primary">Create poll</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">New poll</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Build a polished poll with clear options and a shareable live page.
        </p>
      </div>

      <form className="grid gap-6 p-6" onSubmit={handleSubmit}>
        <label className="grid gap-2">
          <span className="text-sm font-medium">Title</span>
          <input
            className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
            onBlur={() => setTitle((current) => capitalizeFirstLetter(current))}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Best frontend framework?"
            value={title}
          />
        </label>

        <label className="grid gap-2">
          <span className="text-sm font-medium">Description</span>
          <textarea
            className="min-h-24 rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
            onBlur={() =>
              setDescription((current) => capitalizeFirstLetter(current))
            }
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Choose one"
            value={description}
          />
        </label>

        <div className="grid gap-3">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-medium">Options</span>
            <Button
              onClick={() => setOptions((current) => [...current, ""])}
              size="sm"
              type="button"
              variant="outline"
            >
              <Plus />
              Add option
            </Button>
          </div>
          {options.map((option, index) => (
            <div className="flex gap-2" key={index}>
              <input
                className="h-10 flex-1 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
                onBlur={() =>
                  setOptions((current) =>
                    current.map((item, itemIndex) =>
                      itemIndex === index ? capitalizeFirstLetter(item) : item,
                    ),
                  )
                }
                onChange={(event) =>
                  setOptions((current) =>
                    current.map((item, itemIndex) =>
                      itemIndex === index ? event.target.value : item,
                    ),
                  )
                }
                placeholder={`Option ${index + 1}`}
                value={option}
              />
              <Button
                disabled={options.length <= 2}
                onClick={() =>
                  setOptions((current) =>
                    current.filter((_, itemIndex) => itemIndex !== index),
                  )
                }
                size="icon"
                type="button"
                variant="ghost"
              >
                <Trash2 />
              </Button>
            </div>
          ))}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-2">
            <span className="text-sm font-medium">Expiration hours</span>
            <input
              className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
              min={1}
              onChange={(event) =>
                setExpirationHours(Number(event.target.value))
              }
              type="number"
              value={expirationHours}
            />
          </label>
          <label className="flex items-center gap-3 rounded-md border bg-background px-3">
            <input
              checked={allowAnonymous}
              className="size-4"
              onChange={(event) => setAllowAnonymous(event.target.checked)}
              type="checkbox"
            />
            <span className="text-sm font-medium">Allow anonymous voting</span>
          </label>
        </div>

        {error ? <p className="text-sm text-destructive">{error}</p> : null}

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button asChild type="button" variant="outline">
            <Link to="/polls">Cancel</Link>
          </Button>
          <Button disabled={submitting} type="submit">
            {submitting ? <Loader2 className="animate-spin" /> : <Plus />}
            Create poll
          </Button>
        </div>
      </form>
    </section>
  );
}
