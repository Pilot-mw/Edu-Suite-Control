import { pgTable, serial, text, integer, date } from "drizzle-orm/pg-core";

export const examsTable = pgTable("exams", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  classId: integer("class_id").notNull(),
  subjectId: integer("subject_id").notNull(),
  date: date("date").notNull(),
  totalMarks: integer("total_marks").notNull(),
  passingMarks: integer("passing_marks"),
  examType: text("exam_type"),
});

export type ExamRow = typeof examsTable.$inferSelect;
