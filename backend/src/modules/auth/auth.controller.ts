import { eq } from "drizzle-orm";
import { Request, Response } from "express";
import { getAuth } from "@clerk/express";
import { db } from "../../common/db/index.js";
import { users } from "../../common/db/schema/user.schema.js";
import { HttpError } from "../../common/http/errors.js";
import { createUserSchema } from "./auth.validation.js";

export async function createUser(req: Request, res: Response) {
  const { userId } = getAuth(req);

  if (!userId) {
    throw new HttpError(401, "Unauthorized");
  }

  const validatedData = createUserSchema.parse(req.body);
  const clerkId = validatedData.clerkId ?? userId;

  if (clerkId !== userId) {
    throw new HttpError(403, "Cannot create a user for another Clerk identity");
  }

  const existingUser = await db.query.users.findFirst({
    where: eq(users.clerkId, clerkId),
  });

  if (existingUser) {
    const [updatedUser] = await db
      .update(users)
      .set({
        email: validatedData.email,
        name: validatedData.name,
        imageUrl: validatedData.imageUrl,
        updatedAt: new Date(),
      })
      .where(eq(users.clerkId, clerkId))
      .returning();

    return res.status(200).json({
      success: true,
      message: "User synced successfully",
      user: updatedUser,
    });
  }

  const [newUser] = await db
    .insert(users)
    .values({
      clerkId,
      email: validatedData.email,
      name: validatedData.name,
      imageUrl: validatedData.imageUrl,
    })
    .returning();

  return res.status(201).json({
    success: true,
    message: "User created successfully",
    user: newUser,
  });
}

export async function getMe(req: Request, res: Response) {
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

  return res.status(200).json({
    success: true,
    message: "User fetched successfully",
    user,
  });
}
