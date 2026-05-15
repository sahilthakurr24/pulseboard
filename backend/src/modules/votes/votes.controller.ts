import { Request, Response } from "express";
import { and, eq, sql } from "drizzle-orm";
import { db } from "../../common/db/index.js";
import { polls } from "../../common/db/schema/polls.schema.js";
import { options } from "../../common/db/schema/options.schema.js";
import { responses } from "../../common/db/schema/responses.schema.js";
import { submitVoteSchema } from "./votes.validation.js";
import { SubmitVoteInput } from "./votes.types.js";
import { getCurrentUser } from "../../common/auth/current-user.js";
import { HttpError } from "../../common/http/errors.js";
import { getSocketServer } from "../../common/realtime/socket.js";
import { pollSlugSchema } from "../polls/polls.validation.js";

export async function handleVotes(req: Request, res: Response) {
  const user = await getCurrentUser(req);
  const { slug } = pollSlugSchema.parse(req.params);
  const validatedData: SubmitVoteInput = submitVoteSchema.parse(req.body);

  const poll = await db.query.polls.findFirst({
    where: eq(polls.slug, slug),
  });

  if (!poll) {
    throw new HttpError(404, "Poll not found");
  }

  if (poll.expiresAt && new Date() > poll.expiresAt) {
    throw new HttpError(400, "Poll has expired");
  }

  if (poll.status !== "active" || poll.isResultPublished) {
    throw new HttpError(400, "Voting has been closed");
  }

  const option = await db.query.options.findFirst({
    where: eq(options.id, validatedData.optionId),
  });

  if (!option) {
    throw new HttpError(404, "Option not found");
  }

  if (option.pollId !== poll.id) {
    throw new HttpError(400, "Invalid option for this poll");
  }
  //duplicate vote prevention
  const existingResponse = await db.query.responses.findFirst({
    where: and(eq(responses.pollId, poll.id), eq(responses.userId, user.id)),
  });

  if (existingResponse) {
    throw new HttpError(409, "You have already voted in this poll");
  }

  await db.transaction(async (tx) => {
    await tx.insert(responses).values({
      pollId: poll.id,
      optionId: option.id,
      userId: user.id,
      isAnonymous: poll.allowAnonymous,
    });

    await tx
      .update(options)
      .set({
        votesCount: sql`${options.votesCount} + 1`,
      })
      .where(eq(options.id, option.id));
  });

  const updatedOptions = await db
    .select()
    .from(options)
    .where(eq(options.pollId, poll.id));
//emitting the data to server using websocket
  getSocketServer()?.emit("vote-updated", {
    pollSlug: poll.slug,
    pollId: poll.id,
    optionId: option.id,
    options: updatedOptions.map((updatedOption) => ({
      id: updatedOption.id,
      votesCount: updatedOption.votesCount,
    })),
  });

  return res.status(200).json({
    success: true,
    message: "Vote submitted successfully",
  });
}
