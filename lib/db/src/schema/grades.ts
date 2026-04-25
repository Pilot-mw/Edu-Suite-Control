import { pgTable, serial, text, integer, numeric, uniqueIndex } from "drizzle-orm/pg-core";

export const gradesTable = pgTable(
  "grades",
  {
    id: serial("id").primaryKey(),
    examId: integer("exam_id").notNull(),
    studentId: integer("student_id").notNull(),
    marksObtained: numeric("marks_obtained").notNull(),
    remarks: text("remarks"),
  },
  (t) => ({
    examStudentUnique: uniqueIndex("grades_exam_student_unique").on(t.examId, t.studentId),
  }),
);

export type GradeRow = typeof gradesTable.$inferSelect;
