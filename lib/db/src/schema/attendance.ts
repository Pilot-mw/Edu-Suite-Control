import { pgTable, serial, text, integer, date, timestamp, uniqueIndex } from "drizzle-orm/pg-core";

export const attendanceTable = pgTable(
  "attendance",
  {
    id: serial("id").primaryKey(),
    studentId: integer("student_id").notNull(),
    classId: integer("class_id").notNull(),
    date: date("date").notNull(),
    status: text("status", { enum: ["present", "absent", "late", "excused"] }).notNull(),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    studentDateUnique: uniqueIndex("attendance_student_date_unique").on(t.studentId, t.date),
  }),
);

export type AttendanceRow = typeof attendanceTable.$inferSelect;
