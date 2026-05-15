import z from "zod";

import { createPollSchema, optionSchema } from "./polls.validation.js";

export type CreatePollInput = z.infer<typeof createPollSchema>;

export type OptionInput = z.infer<typeof optionSchema>;
