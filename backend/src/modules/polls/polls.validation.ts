import { z } from "zod";



export const optionSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, "Option text is required")
    .max(100, "Option too long"),

  order: z.number().int().nonnegative().optional(),
});


export const createPollSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Poll title is required")
    .max(200, "Poll title too long"),

  description: z.string().trim().max(1000, "Description too long").optional(),

  allowAnonymous: z.boolean().default(true),
  expirationHours: z
    .number()
    .int()
    .positive("Expiration must be positive")
    .max(24 * 30, "Maximum expiration is 30 days")
    .optional(),

  options: z
    .array(optionSchema)
    .min(2, "At least two options are required")
    .max(20, "Maximum 20 options allowed"),
});

export const pollSlugSchema = z.object({
  slug: z.string().trim().min(1, "Poll slug is required"),
});
