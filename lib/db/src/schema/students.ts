import { pgTable, serial, text, integer, date } from "drizzle-orm/pg-core";

export const studentsTable = pgTable("students", {
  id: serial("id").primaryKey(),
  userId: integer("user_id"),
  fullName: text("full_name").notNull(),
  rollNumber: text("roll_number").notNull(),
  classId: integer("class_id").notNull(),
  email: text("email"),
  phone: text("phone"),
  guardianName: text("guardian_name"),
  guardianPhone: text("guardian_phone"),
  address: text("address"),
  dateOfBirth: date("date_of_birth"),
  gender: text("gender", { enum: ["male", "female", "other"] }).notNull(),
  admissionDate: date("admission_date"),
  status: text("status", { enum: ["active", "inactive"] }).default("active").notNull(),
});

export type StudentRow = typeof studentsTable.$inferSelect;
