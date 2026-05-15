import z from "zod";
import { submitVoteSchema } from "./votes.validation.js";

export type SubmitVoteInput =
  z.infer<typeof submitVoteSchema>;