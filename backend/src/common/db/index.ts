import { drizzle } from "drizzle-orm/node-postgres";
import { env } from "../config/env.js";

import * as schema from "./schema/global.schema.js";

export const db = drizzle(env.databaseUrl, {
  schema,
});
