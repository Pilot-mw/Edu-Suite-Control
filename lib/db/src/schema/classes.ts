import { pgTable, serial, text, integer } from "drizzle-orm/pg-core";

export const classesTable = pgTable("classes", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  grade: text("grade").notNull(),
  section: text("section"),
  room: text("room"),
  classTeacherId: integer("class_teacher_id"),
});

export type SchoolClassRow = typeof classesTable.$inferSelect;
