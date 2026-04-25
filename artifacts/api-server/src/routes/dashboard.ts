import { Router, type IRouter } from "express";
import {
  db,
  studentsTable,
  teachersTable,
  classesTable,
  subjectsTable,
  attendanceTable,
  feesTable,
  announcementsTable,
  examsTable,
  gradesTable,
  timetableTable,
  usersTable,
} from "@workspace/db";
import { eq, and, sql, desc, inArray, gte } from "drizzle-orm";
import { requireRole, requireAuth } from "../middlewares/auth";

const router: IRouter = Router();

router.get("/admin", requireRole("admin"), async (_req, res) => {
  const [students, teachers, classes, subjects] = await Promise.all([
    db.select({ count: sql<number>`count(*)::int` }).from(studentsTable),
    db.select({ count: sql<number>`count(*)::int` }).from(teachersTable),
    db.select({ count: sql<number>`count(*)::int` }).from(classesTable),
    db.select({ count: sql<number>`count(*)::int` }).from(subjectsTable),
  ]);
  const today = new Date().toISOString().slice(0, 10);
  const todayAttendance = await db
    .select({
      status: attendanceTable.status,
      count: sql<number>`count(*)::int`,
    })
    .from(attendanceTable)
    .where(eq(attendanceTable.date, today))
    .groupBy(attendanceTable.status);
  let present = 0,
    total = 0;
  for (const r of todayAttendance) {
    total += r.count;
    if (r.status === "present" || r.status === "late") present += r.count;
  }
  const attendanceToday = total > 0 ? Math.round((present / total) * 1000) / 10 : 0;

  const fees = await db.select().from(feesTable);
  let collected = 0,
    pending = 0;
  for (const f of fees) {
    const amt = Number(f.amount);
    if (f.status === "paid") collected += amt;
    else pending += amt;
  }

  const recentAnnouncements = await db
    .select({
      a: announcementsTable,
      authorName: usersTable.fullName,
    })
    .from(announcementsTable)
    .leftJoin(usersTable, eq(announcementsTable.authorId, usersTable.id))
    .orderBy(desc(announcementsTable.createdAt))
    .limit(5);

  // attendance trend for last 14 days
  const since = new Date();
  since.setDate(since.getDate() - 13);
  const sinceStr = since.toISOString().slice(0, 10);
  const trendRows = await db
    .select({
      date: attendanceTable.date,
      status: attendanceTable.status,
      count: sql<number>`count(*)::int`,
    })
    .from(attendanceTable)
    .where(gte(attendanceTable.date, sinceStr))
    .groupBy(attendanceTable.date, attendanceTable.status);
  const trendMap = new Map<string, { present: number; total: number }>();
  for (const r of trendRows) {
    const cur = trendMap.get(r.date) ?? { present: 0, total: 0 };
    cur.total += r.count;
    if (r.status === "present" || r.status === "late") cur.present += r.count;
    trendMap.set(r.date, cur);
  }
  const attendanceTrend = Array.from(trendMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, v]) => ({
      date,
      percentage: v.total > 0 ? Math.round((v.present / v.total) * 1000) / 10 : 0,
    }));

  const enrollment = await db
    .select({
      className: classesTable.name,
      count: sql<number>`count(${studentsTable.id})::int`,
    })
    .from(classesTable)
    .leftJoin(studentsTable, eq(studentsTable.classId, classesTable.id))
    .groupBy(classesTable.name);

  res.json({
    totalStudents: students[0]?.count ?? 0,
    totalTeachers: teachers[0]?.count ?? 0,
    totalClasses: classes[0]?.count ?? 0,
    totalSubjects: subjects[0]?.count ?? 0,
    attendanceToday,
    feesCollected: collected,
    feesPending: pending,
    recentAnnouncements: recentAnnouncements.map((r) => ({
      id: r.a.id,
      title: r.a.title,
      body: r.a.body,
      audience: r.a.audience,
      authorName: r.authorName,
      createdAt: r.a.createdAt.toISOString(),
    })),
    attendanceTrend,
    enrollmentByClass: enrollment,
  });
});

router.get("/teacher", requireRole("teacher", "admin"), async (req, res) => {
  let teacherId: number | undefined;
  if (req.user!.role === "teacher") {
    const own = await db
      .select({ id: teachersTable.id })
      .from(teachersTable)
      .where(eq(teachersTable.userId, req.user!.id))
      .limit(1);
    teacherId = own[0]?.id;
  }

  const subjectsAssigned = teacherId
    ? await db.select().from(subjectsTable).where(eq(subjectsTable.teacherId, teacherId))
    : await db.select().from(subjectsTable);
  const classIds = Array.from(new Set(subjectsAssigned.map((s) => s.classId).filter((x): x is number => !!x)));
  const totalStudentsRows = classIds.length
    ? await db
        .select({ count: sql<number>`count(*)::int` })
        .from(studentsTable)
        .where(inArray(studentsTable.classId, classIds))
    : [{ count: 0 }];

  const today = new Date().toISOString().slice(0, 10);
  const upcomingExams = classIds.length
    ? await db
        .select({
          e: examsTable,
          className: classesTable.name,
          subjectName: subjectsTable.name,
        })
        .from(examsTable)
        .leftJoin(classesTable, eq(examsTable.classId, classesTable.id))
        .leftJoin(subjectsTable, eq(examsTable.subjectId, subjectsTable.id))
        .where(and(inArray(examsTable.classId, classIds), gte(examsTable.date, today)))
        .orderBy(examsTable.date)
        .limit(5)
    : [];

  const recentAnnouncements = await db
    .select({
      a: announcementsTable,
      authorName: usersTable.fullName,
    })
    .from(announcementsTable)
    .leftJoin(usersTable, eq(announcementsTable.authorId, usersTable.id))
    .where(inArray(announcementsTable.audience, ["all", "teachers"]))
    .orderBy(desc(announcementsTable.createdAt))
    .limit(5);

  const dow = new Date().getDay();
  const todaysSchedule = teacherId
    ? await db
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
        .where(and(eq(timetableTable.teacherId, teacherId), eq(timetableTable.dayOfWeek, dow)))
        .orderBy(timetableTable.startTime)
    : [];

  res.json({
    classesAssigned: classIds.length,
    subjectsAssigned: subjectsAssigned.length,
    totalStudents: totalStudentsRows[0]?.count ?? 0,
    upcomingExams: upcomingExams.map((r) => ({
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
    recentAnnouncements: recentAnnouncements.map((r) => ({
      id: r.a.id,
      title: r.a.title,
      body: r.a.body,
      audience: r.a.audience,
      authorName: r.authorName,
      createdAt: r.a.createdAt.toISOString(),
    })),
    todaysSchedule: todaysSchedule.map((r) => ({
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
  });
});

router.get("/student", requireAuth, async (req, res) => {
  const own = await db
    .select()
    .from(studentsTable)
    .where(eq(studentsTable.userId, req.user!.id))
    .limit(1);
  const me = own[0];
  if (!me) {
    res.json({
      attendancePercentage: 0,
      upcomingExams: [],
      recentGrades: [],
      recentAnnouncements: [],
      todaysSchedule: [],
      pendingFees: 0,
    });
    return;
  }

  const att = await db
    .select({
      status: attendanceTable.status,
      count: sql<number>`count(*)::int`,
    })
    .from(attendanceTable)
    .where(eq(attendanceTable.studentId, me.id))
    .groupBy(attendanceTable.status);
  let present = 0,
    total = 0;
  for (const r of att) {
    total += r.count;
    if (r.status === "present" || r.status === "late") present += r.count;
  }
  const attendancePercentage = total > 0 ? Math.round((present / total) * 1000) / 10 : 0;

  const today = new Date().toISOString().slice(0, 10);
  const upcomingExams = await db
    .select({
      e: examsTable,
      className: classesTable.name,
      subjectName: subjectsTable.name,
    })
    .from(examsTable)
    .leftJoin(classesTable, eq(examsTable.classId, classesTable.id))
    .leftJoin(subjectsTable, eq(examsTable.subjectId, subjectsTable.id))
    .where(and(eq(examsTable.classId, me.classId), gte(examsTable.date, today)))
    .orderBy(examsTable.date)
    .limit(5);

  const recentGradesRows = await db
    .select({
      g: gradesTable,
      examName: examsTable.name,
      totalMarks: examsTable.totalMarks,
      subjectName: subjectsTable.name,
    })
    .from(gradesTable)
    .innerJoin(examsTable, eq(gradesTable.examId, examsTable.id))
    .leftJoin(subjectsTable, eq(examsTable.subjectId, subjectsTable.id))
    .where(eq(gradesTable.studentId, me.id))
    .orderBy(desc(examsTable.date))
    .limit(5);

  const recentAnnouncements = await db
    .select({
      a: announcementsTable,
      authorName: usersTable.fullName,
    })
    .from(announcementsTable)
    .leftJoin(usersTable, eq(announcementsTable.authorId, usersTable.id))
    .where(inArray(announcementsTable.audience, ["all", "students"]))
    .orderBy(desc(announcementsTable.createdAt))
    .limit(5);

  const dow = new Date().getDay();
  const todaysSchedule = await db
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
    .where(and(eq(timetableTable.classId, me.classId), eq(timetableTable.dayOfWeek, dow)))
    .orderBy(timetableTable.startTime);

  const fees = await db.select().from(feesTable).where(eq(feesTable.studentId, me.id));
  const pendingFees = fees
    .filter((f) => f.status !== "paid")
    .reduce((acc, f) => acc + Number(f.amount), 0);

  function letter(pct: number) {
    if (pct >= 90) return "A+";
    if (pct >= 80) return "A";
    if (pct >= 70) return "B";
    if (pct >= 60) return "C";
    if (pct >= 50) return "D";
    return "F";
  }

  res.json({
    attendancePercentage,
    upcomingExams: upcomingExams.map((r) => ({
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
    recentGrades: recentGradesRows.map((r) => {
      const obtained = Number(r.g.marksObtained);
      const pct = r.totalMarks > 0 ? (obtained / r.totalMarks) * 100 : 0;
      return {
        id: r.g.id,
        examId: r.g.examId,
        examName: r.examName,
        subjectName: r.subjectName,
        studentId: r.g.studentId,
        marksObtained: obtained,
        totalMarks: r.totalMarks,
        grade: letter(pct),
        remarks: r.g.remarks,
      };
    }),
    recentAnnouncements: recentAnnouncements.map((r) => ({
      id: r.a.id,
      title: r.a.title,
      body: r.a.body,
      audience: r.a.audience,
      authorName: r.authorName,
      createdAt: r.a.createdAt.toISOString(),
    })),
    todaysSchedule: todaysSchedule.map((r) => ({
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
    pendingFees,
  });
});

export default router;
