import { pgTable, serial, text, integer, date } from "drizzle-orm/pg-core";

export const teachersTable = pgTable("teachers", {
  id: serial("id").primaryKey(),
  userId: integer("user_id"),
  fullName: text("full_name").notNull(),
  employeeId: text("employee_id").notNull().unique(),
  email: text("email"),
  phone: text("phone"),
  specialization: text("specialization"),
  qualification: text("qualification"),
  hireDate: date("hire_date"),
  status: text("status", { enum: ["active", "inactive"] }).default("active").notNull(),
});

export type TeacherRow = typeof teachersTable.$inferSelect;
