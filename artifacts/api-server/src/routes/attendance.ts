import { Router, type IRouter } from "express";
import { db, attendanceTable, studentsTable } from "@workspace/db";
import { eq, and, desc, sql } from "drizzle-orm";
import { requireAuth, requireRole } from "../middlewares/auth";

const router: IRouter = Router();

router.get("/", requireAuth, async (req, res) => {
  const classId = req.query.classId ? Number(req.query.classId) : undefined;
  const studentId = req.query.studentId ? Number(req.query.studentId) : undefined;
  const date = req.query.date as string | undefined;

  const conditions = [];
  if (classId) conditions.push(eq(attendanceTable.classId, classId));
  if (studentId) conditions.push(eq(attendanceTable.studentId, studentId));
  if (date) conditions.push(eq(attendanceTable.date, date));

  // Student can only see own
  if (req.user!.role === "student") {
    const own = await db
      .select({ id: studentsTable.id })
      .from(studentsTable)
      .where(eq(studentsTable.userId, req.user!.id))
      .limit(1);
    if (!own[0]) {
      res.json([]);
      return;
    }
    conditions.push(eq(attendanceTable.studentId, own[0].id));
  }

  const rows = await db
    .select({
      a: attendanceTable,
      studentName: studentsTable.fullName,
      rollNumber: studentsTable.rollNumber,
    })
    .from(attendanceTable)
    .leftJoin(studentsTable, eq(attendanceTable.studentId, studentsTable.id))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(attendanceTable.date));

  res.json(
    rows.map((r) => ({
      id: r.a.id,
      studentId: r.a.studentId,
      studentName: r.studentName,
      rollNumber: r.rollNumber,
      classId: r.a.classId,
      date: r.a.date,
      status: r.a.status,
      notes: r.a.notes,
    })),
  );
});

router.post("/", requireRole("admin", "teacher"), async (req, res) => {
  const body = req.body as {
    classId: number;
    date: string;
    marks: Array<{
      studentId: number;
      status: "present" | "absent" | "late" | "excused";
      notes?: string | null;
    }>;
  };
  for (const m of body.marks) {
    await db
      .insert(attendanceTable)
      .values({
        studentId: m.studentId,
        classId: body.classId,
        date: body.date,
        status: m.status,
        notes: m.notes ?? null,
      })
      .onConflictDoUpdate({
        target: [attendanceTable.studentId, attendanceTable.date],
        set: { status: m.status, notes: m.notes ?? null, classId: body.classId },
      });
  }
  res.json({ success: true });
});

router.get("/summary", requireAuth, async (req, res) => {
  const classId = req.query.classId ? Number(req.query.classId) : undefined;
  let studentId = req.query.studentId ? Number(req.query.studentId) : undefined;

  if (req.user!.role === "student") {
    const own = await db
      .select({ id: studentsTable.id })
      .from(studentsTable)
      .where(eq(studentsTable.userId, req.user!.id))
      .limit(1);
    studentId = own[0]?.id;
  }

  const conditions = [];
  if (classId) conditions.push(eq(attendanceTable.classId, classId));
  if (studentId) conditions.push(eq(attendanceTable.studentId, studentId));
  const where = conditions.length ? and(...conditions) : undefined;

  const counts = await db
    .select({
      status: attendanceTable.status,
      count: sql<number>`count(*)::int`,
    })
    .from(attendanceTable)
    .where(where)
    .groupBy(attendanceTable.status);

  let present = 0,
    absent = 0,
    late = 0,
    excused = 0;
  for (const c of counts) {
    if (c.status === "present") present = c.count;
    else if (c.status === "absent") absent = c.count;
    else if (c.status === "late") late = c.count;
    else if (c.status === "excused") excused = c.count;
  }
  const total = present + absent + late + excused;
  const percentage = total > 0 ? Math.round(((present + late * 0.5) / total) * 1000) / 10 : 0;

  const recent = await db
    .select({
      date: attendanceTable.date,
      status: attendanceTable.status,
      count: sql<number>`count(*)::int`,
    })
    .from(attendanceTable)
    .where(where)
    .groupBy(attendanceTable.date, attendanceTable.status)
    .orderBy(desc(attendanceTable.date))
    .limit(50);

  const byDate = new Map<string, { present: number; absent: number; total: number }>();
  for (const r of recent) {
    const cur = byDate.get(r.date) ?? { present: 0, absent: 0, total: 0 };
    cur.total += r.count;
    if (r.status === "present") cur.present += r.count;
    if (r.status === "absent") cur.absent += r.count;
    byDate.set(r.date, cur);
  }
  const recentDays = Array.from(byDate.entries())
    .slice(0, 14)
    .reverse()
    .map(([date, v]) => ({ date, ...v }));

  res.json({ present, absent, late, excused, total, percentage, recentDays });
});

export default router;
