import { Router, type IRouter } from "express";
import {
  db,
  timetableTable,
  classesTable,
  subjectsTable,
  teachersTable,
  studentsTable,
} from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth, requireRole } from "../middlewares/auth";

const router: IRouter = Router();

router.get("/", requireAuth, async (req, res) => {
  let classId = req.query.classId ? Number(req.query.classId) : undefined;
  let teacherId = req.query.teacherId ? Number(req.query.teacherId) : undefined;

  if (req.user!.role === "student") {
    const own = await db
      .select({ classId: studentsTable.classId })
      .from(studentsTable)
      .where(eq(studentsTable.userId, req.user!.id))
      .limit(1);
    classId = own[0]?.classId;
  } else if (req.user!.role === "teacher" && !teacherId && !classId) {
    const own = await db
      .select({ id: teachersTable.id })
      .from(teachersTable)
      .where(eq(teachersTable.userId, req.user!.id))
      .limit(1);
    teacherId = own[0]?.id;
  }

  const conditions = [];
  if (classId) conditions.push(eq(timetableTable.classId, classId));
  if (teacherId) conditions.push(eq(timetableTable.teacherId, teacherId));

  const rows = await db
    .select({
      t: timetableTable,
      className: classesTable.name,
      subjectName: subjectsTable.name,
      teacherName: teachersTable.fullName,
    })
    .from(timetableTable)
    .leftJoin(classesTable, eq(timetableTable.classId, classesTable.id))
    .leftJoin(subjectsTable, eq(timetableTable.subjectId, subjectsTable.id))
    .leftJoin(teachersTable, eq(timetableTable.teacherId, teachersTable.id))
    .where(conditions.length ? and(...conditions) : undefined);

  res.json(
    rows.map((r) => ({
      id: r.t.id,
      classId: r.t.classId,
      className: r.className,
      subjectId: r.t.subjectId,
      subjectName: r.subjectName,
      teacherId: r.t.teacherId,
      teacherName: r.teacherName,
      dayOfWeek: r.t.dayOfWeek,
      startTime: r.t.startTime,
      endTime: r.t.endTime,
      room: r.t.room,
    })),
  );
});

router.post("/", requireRole("admin"), async (req, res) => {
  const body = req.body as typeof timetableTable.$inferInsert;
  const inserted = await db.insert(timetableTable).values(body).returning();
  const t = inserted[0];
  res.status(201).json({
    id: t.id,
    classId: t.classId,
    subjectId: t.subjectId,
    teacherId: t.teacherId,
    dayOfWeek: t.dayOfWeek,
    startTime: t.startTime,
    endTime: t.endTime,
    room: t.room,
  });
});

router.delete("/:id", requireRole("admin"), async (req, res) => {
  const id = Number(req.params.id);
  await db.delete(timetableTable).where(eq(timetableTable.id, id));
  res.json({ success: true });
});

export default router;
