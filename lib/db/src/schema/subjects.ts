import { pgTable, serial, text, integer } from "drizzle-orm/pg-core";

export const subjectsTable = pgTable("subjects", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  code: text("code").notNull(),
  classId: integer("class_id"),
  teacherId: integer("teacher_id"),
});

export type SubjectRow = typeof subjectsTable.$inferSelect;
