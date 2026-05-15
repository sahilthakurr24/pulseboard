import {
  boolean,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { users } from "./user.schema.js";

export const pollStatusEnum = pgEnum("poll_status", [
  "draft",
  "active",
  "expired",
  "published",
]);

export const polls = pgTable("polls", {
  id: uuid("id").defaultRandom().primaryKey(),

  title: text("title").notNull(),

  description: text("description"),

  slug: text("slug").notNull().unique(),

  creatorId: uuid("creator_id")
    .references(() => users.id, {
      onDelete: "cascade",
    })
    .notNull(),

  allowAnonymous: boolean("allow_anonymous").default(true).notNull(),

  isResultPublished: boolean("is_result_published").default(false).notNull(),

  status: pollStatusEnum("status").default("active").notNull(),

  expiresAt: timestamp("expires_at"),

  publishedAt: timestamp("published_at"),

  createdAt: timestamp("created_at").defaultNow().notNull(),

  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});
