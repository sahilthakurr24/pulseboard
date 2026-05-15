import { getAuth } from "@clerk/express";
import { eq } from "drizzle-orm";
import { Request } from "express";
import { db } from "../db/index.js";
import { users } from "../db/schema/user.schema.js";
import { HttpError } from "../http/errors.js";

export async function getCurrentUser(req: Request) {
  const { userId } = getAuth(req);

  if (!userId) {
    throw new HttpError(401, "Unauthorized");
  }

  const user = await db.query.users.findFirst({
    where: eq(users.clerkId, userId),
  });

  if (!user) {
    throw new HttpError(404, "User not found");
  }

  return user;
}
