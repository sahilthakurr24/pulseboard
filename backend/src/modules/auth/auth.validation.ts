import { z } from "zod";

export const createUserSchema = z.object({
  clerkId: z.string().min(1).optional(),
  email: z.string().trim().email(),
  name: z.string().trim().max(200).optional().nullable(),
  imageUrl: z.string().trim().url().optional().nullable(),
});
