import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema";

type DbClient = ReturnType<typeof drizzle>;

declare global {
  // eslint-disable-next-line no-var
  var __tursoDb: DbClient | undefined;
}

export const getDb = () => {
  const url = process.env.TURSO_DATABASE_URL;
  if (!url) {
    return null;
  }

  if (!globalThis.__tursoDb) {
    const client = createClient({
      url,
      authToken: process.env.TURSO_AUTH_TOKEN
    });
    globalThis.__tursoDb = drizzle(client, { schema });
  }

  return globalThis.__tursoDb;
};
