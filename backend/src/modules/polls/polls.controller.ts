import { Request, Response } from "express";
import { and, asc, desc, eq, gt, isNull, or } from "drizzle-orm";
import slugify from "slugify";
import { db } from "../../common/db/index.js";
import { polls } from "../../common/db/schema/polls.schema.js";
import { options } from "../../common/db/schema/options.schema.js";
import { createPollSchema, pollSlugSchema } from "./polls.validation.js";
import { CreatePollInput } from "./polls.types.js";
import { getCurrentUser } from "../../common/auth/current-user.js";
import { HttpError } from "../../common/http/errors.js";

async function findPollBySlug(slug: string) {
  return db.query.polls.findFirst({
    where: eq(polls.slug, slug),
  });
}

async function findPollOptions(pollId: string) {
  return db
    .select()
    .from(options)
    .where(eq(options.pollId, pollId))
    .orderBy(asc(options.order));
}

function isExpired(expiresAt: Date | null) {
  return Boolean(expiresAt && new Date() > expiresAt);
}

function getClientPoll<T extends { isResultPublished: boolean }>(
  poll: T,
  pollOptions: (typeof options.$inferSelect)[],
) {
  return {
    ...poll,
    isExpired: "expiresAt" in poll ? isExpired(poll.expiresAt as Date | null) : false,
    options: pollOptions.map((option) => ({
      id: option.id,
      pollId: option.pollId,
      text: option.text,
      order: option.order,
      votesCount: poll.isResultPublished ? option.votesCount : undefined,
      createdAt: option.createdAt,
    })),
  };
}

export async function createPoll(req: Request, res: Response) {
  const validatedData: CreatePollInput = createPollSchema.parse(req.body);
  const user = await getCurrentUser(req);

  const slug = `${slugify(validatedData.title, {
    lower: true,
    strict: true,
  })}-${Date.now()}`;

  const expiresAt = validatedData.expirationHours
    ? new Date(Date.now() + validatedData.expirationHours * 60 * 60 * 1000)
    : null;

  const createdPoll = await db.transaction(async (tx) => {
    const [poll] = await tx
      .insert(polls)
      .values({
        title: validatedData.title,
        description: validatedData.description,
        slug,
        creatorId: user.id,
        allowAnonymous: validatedData.allowAnonymous,
        expiresAt,
        status: "active",
      })
      .returning();

    const pollOptions = validatedData.options.map((option, index) => ({
      pollId: poll.id,
      text: option.text,
      order: option.order ?? index,
    }));

    const createdOptions = await tx.insert(options).values(pollOptions).returning();

    return {
      ...poll,
      options: createdOptions,
    };
  });

  return res.status(201).json({
    success: true,
    message: "Poll created successfully",
    poll: createdPoll,
  });
}

export async function getPoll(req: Request, res: Response) {
  const { slug } = pollSlugSchema.parse(req.params);
  const poll = await findPollBySlug(slug);

  if (!poll) {
    throw new HttpError(404, "Poll not found");
  }

  const pollOptions = await findPollOptions(poll.id);

  return res.status(200).json({
    success: true,
    poll: getClientPoll(poll, pollOptions),
  });
}

export async function listActivePolls(_req: Request, res: Response) {
  const now = new Date();
  const activePolls = await db
    .select()
    .from(polls)
    .where(
      and(
        eq(polls.status, "active"),
        eq(polls.isResultPublished, false),
        or(isNull(polls.expiresAt), gt(polls.expiresAt, now)),
      ),
    )
    .orderBy(desc(polls.createdAt));

  return res.status(200).json({
    success: true,
    polls: activePolls,
  });
}

export async function listMyPolls(req: Request, res: Response) {
  const user = await getCurrentUser(req);

  const myPolls = await db
    .select()
    .from(polls)
    .where(eq(polls.creatorId, user.id))
    .orderBy(desc(polls.createdAt));

  return res.status(200).json({
    success: true,
    polls: myPolls,
  });
}

export async function publishPollResults(req: Request, res: Response) {
  const { slug } = pollSlugSchema.parse(req.params);
  const user = await getCurrentUser(req);
  const poll = await findPollBySlug(slug);

  if (!poll) {
    throw new HttpError(404, "Poll not found");
  }

  if (poll.creatorId !== user.id) {
    throw new HttpError(403, "Only the poll creator can publish results");
  }

  const [updatedPoll] = await db
    .update(polls)
    .set({
      isResultPublished: true,
      status: "published",
      publishedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(polls.id, poll.id))
    .returning();

  const pollOptions = await findPollOptions(poll.id);

  return res.status(200).json({
    success: true,
    message: "Poll results published successfully",
    poll: {
      ...updatedPoll,
      options: pollOptions,
    },
  });
}

export async function deletePoll(req: Request, res: Response) {
  const { slug } = pollSlugSchema.parse(req.params);
  const user = await getCurrentUser(req);
  const poll = await findPollBySlug(slug);

  if (!poll) {
    throw new HttpError(404, "Poll not found");
  }

  if (poll.creatorId !== user.id) {
    throw new HttpError(403, "Only the poll creator can delete this poll");
  }

  await db.delete(polls).where(eq(polls.id, poll.id));

  return res.status(200).json({
    success: true,
    message: "Poll deleted successfully",
  });
}
