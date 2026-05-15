import express from "express";
import {
  createPoll,
  deletePoll,
  getPoll,
  listActivePolls,
  listMyPolls,
  publishPollResults,
} from "./polls.controller.js";
import { requireAuth } from "@clerk/express";
import { handleVotes } from "../votes/votes.controller.js";
import { asyncHandler } from "../../common/http/async-handler.js";

const router = express.Router();

router.get("/", asyncHandler(listActivePolls));
router.get("/mine", requireAuth(), asyncHandler(listMyPolls));
router.post("/create", requireAuth(), asyncHandler(createPoll));
router.get("/:slug", asyncHandler(getPoll));
router.post("/:slug/vote", requireAuth(), asyncHandler(handleVotes));
router.patch("/:slug/publish", requireAuth(), asyncHandler(publishPollResults));
router.delete("/:slug", requireAuth(), asyncHandler(deletePoll));

export default router;
