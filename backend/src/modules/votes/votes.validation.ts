import { z } from "zod";

export const submitVoteSchema = z.object({
  optionId: z.uuid("Invalid option id"),
});
