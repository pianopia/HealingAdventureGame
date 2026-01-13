import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const itemEntries = sqliteTable("item_entries", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  description: text("description").notNull(),
  stage: text("stage").notNull(),
  acquiredAt: integer("acquired_at").notNull()
});

export type ItemEntry = typeof itemEntries.$inferSelect;
export type NewItemEntry = typeof itemEntries.$inferInsert;
