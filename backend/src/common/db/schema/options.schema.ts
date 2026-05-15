import { integer, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { polls } from "./polls.schema.js";

export const options = pgTable("options", {

  id: uuid("id")
    .defaultRandom()
    .primaryKey(),

  pollId: uuid("poll_id")
    .references(() => polls.id, {
      onDelete: "cascade",
    })
    .notNull(),

  text: text("text")
    .notNull(),

  votesCount: integer("votes_count")
    .default(0)
    .notNull(),

  order: integer("order")
    .notNull(),

  createdAt: timestamp("created_at")
    .defaultNow()
    .notNull(),
});

