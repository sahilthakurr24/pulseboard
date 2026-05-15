import {
  boolean,
  index,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

import { polls } from "./polls.schema.js";
import { users } from "./user.schema.js";
import { options } from "./options.schema.js";

export const responses = pgTable(
  "responses",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    pollId: uuid("poll_id")
      .references(() => polls.id, {
        onDelete: "cascade",
      })
      .notNull(),

    optionId: uuid("option_id")
      .references(() => options.id, {
        onDelete: "cascade",
      })
      .notNull(),

    userId: uuid("user_id").references(() => users.id, {
      onDelete: "set null",
    }),

    isAnonymous: boolean("is_anonymous").default(true).notNull(),

    submittedAt: timestamp("submitted_at").defaultNow().notNull(),
  },
  (table) => [
    index("responses_poll_id_idx").on(table.pollId),
    index("responses_option_id_idx").on(table.optionId),
    uniqueIndex("responses_poll_user_unique").on(table.pollId, table.userId),
  ],
);
