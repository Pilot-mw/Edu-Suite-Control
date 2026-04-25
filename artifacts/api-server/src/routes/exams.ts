import { Router, type IRouter } from "express";
import { db, examsTable, classesTable, subjectsTable, studentsTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";
import { requireAuth, requireRole } from "../middlewares/auth";

const router: IRouter = Router();

router.get("/", requireAuth, async (req, res) => {
  const classId = req.query.classId ? Number(req.query.classId) : undefined;
  const conditions = [];
  if (classId) conditions.push(eq(examsTable.classId, classId));

  // Students only see exams for their class
  if (req.user!.role === "student") {
    const own = await db
      .select({ classId: studentsTable.classId })
      .from(studentsTable)
      .where(eq(studentsTable.userId, req.user!.id))
      .limit(1);
    if (own[0]) conditions.push(eq(examsTable.classId, own[0].classId));
  }

  const rows = await db
    .select({
      e: examsTable,
      className: classesTable.name,
      subjectName: subjectsTable.name,
    })
    .from(examsTable)
    .leftJoin(classesTable, eq(examsTable.classId, classesTable.id))
    .leftJoin(subjectsTable, eq(examsTable.subjectId, subjectsTable.id))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(examsTable.date));

  res.json(
    rows.map((r) => ({
      id: r.e.id,
      name: r.e.name,
      classId: r.e.classId,
      className: r.className,
      subjectId: r.e.subjectId,
      subjectName: r.subjectName,
      date: r.e.date,
      totalMarks: r.e.totalMarks,
      passingMarks: r.e.passingMarks,
      examType: r.e.examType,
    })),
  );
});

router.post("/", requireRole("admin", "teacher"), async (req, res) => {
  const body = req.body as typeof examsTable.$inferInsert;
  const inserted = await db.insert(examsTable).values(body).returning();
  const e = inserted[0];
  const cls = await db
    .select({ name: classesTable.name })
    .from(classesTable)
    .where(eq(classesTable.id, e.classId))
    .limit(1);
  const sub = await db
    .select({ name: subjectsTable.name })
    .from(subjectsTable)
    .where(eq(subjectsTable.id, e.subjectId))
    .limit(1);
  res.status(201).json({
    id: e.id,
    name: e.name,
    classId: e.classId,
    className: cls[0]?.name ?? null,
    subjectId: e.subjectId,
    subjectName: sub[0]?.name ?? null,
    date: e.date,
    totalMarks: e.totalMarks,
    passingMarks: e.passingMarks,
    examType: e.examType,
  });
});

router.delete("/:id", requireRole("admin", "teacher"), async (req, res) => {
  const id = Number(req.params.id);
  await db.delete(examsTable).where(eq(examsTable.id, id));
  res.json({ success: true });
});

export default router;
