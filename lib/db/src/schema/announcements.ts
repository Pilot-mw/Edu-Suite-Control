import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";

export const announcementsTable = pgTable("announcements", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  audience: text("audience", { enum: ["all", "teachers", "students"] }).notNull(),
  authorId: integer("author_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export type AnnouncementRow = typeof announcementsTable.$inferSelect;
