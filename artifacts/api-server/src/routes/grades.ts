import { Router, type IRouter } from "express";
import {
  db,
  gradesTable,
  examsTable,
  studentsTable,
  subjectsTable,
  classesTable,
} from "@workspace/db";
import { eq, and, inArray } from "drizzle-orm";
import { requireAuth, requireRole } from "../middlewares/auth";

const router: IRouter = Router();

function letterGrade(percentage: number): string {
  if (percentage >= 90) return "A+";
  if (percentage >= 80) return "A";
  if (percentage >= 70) return "B";
  if (percentage >= 60) return "C";
  if (percentage >= 50) return "D";
  return "F";
}

router.get("/", requireAuth, async (req, res) => {
  const examId = req.query.examId ? Number(req.query.examId) : undefined;
  let studentId = req.query.studentId ? Number(req.query.studentId) : undefined;
  const classId = req.query.classId ? Number(req.query.classId) : undefined;

  if (req.user!.role === "student") {
    const own = await db
      .select({ id: studentsTable.id })
      .from(studentsTable)
      .where(eq(studentsTable.userId, req.user!.id))
      .limit(1);
    studentId = own[0]?.id;
    if (!studentId) {
      res.json([]);
      return;
    }
  }

  const conditions = [];
  if (examId) conditions.push(eq(gradesTable.examId, examId));
  if (studentId) conditions.push(eq(gradesTable.studentId, studentId));
  if (classId) conditions.push(eq(examsTable.classId, classId));

  const rows = await db
    .select({
      g: gradesTable,
      examName: examsTable.name,
      totalMarks: examsTable.totalMarks,
      subjectName: subjectsTable.name,
      studentName: studentsTable.fullName,
    })
    .from(gradesTable)
    .innerJoin(examsTable, eq(gradesTable.examId, examsTable.id))
    .leftJoin(subjectsTable, eq(examsTable.subjectId, subjectsTable.id))
    .leftJoin(studentsTable, eq(gradesTable.studentId, studentsTable.id))
    .where(conditions.length ? and(...conditions) : undefined);

  res.json(
    rows.map((r) => {
      const obtained = Number(r.g.marksObtained);
      const pct = r.totalMarks > 0 ? (obtained / r.totalMarks) * 100 : 0;
      return {
        id: r.g.id,
        examId: r.g.examId,
        examName: r.examName,
        subjectName: r.subjectName,
        studentId: r.g.studentId,
        studentName: r.studentName,
        marksObtained: obtained,
        totalMarks: r.totalMarks,
        grade: letterGrade(pct),
        remarks: r.g.remarks,
      };
    }),
  );
});

router.post("/", requireRole("admin", "teacher"), async (req, res) => {
  const body = req.body as {
    examId: number;
    studentId: number;
    marksObtained: number;
    remarks?: string | null;
  };
  const inserted = await db
    .insert(gradesTable)
    .values({
      examId: body.examId,
      studentId: body.studentId,
      marksObtained: String(body.marksObtained),
      remarks: body.remarks ?? null,
    })
    .onConflictDoUpdate({
      target: [gradesTable.examId, gradesTable.studentId],
      set: {
        marksObtained: String(body.marksObtained),
        remarks: body.remarks ?? null,
      },
    })
    .returning();
  const g = inserted[0];
  const exam = await db.select().from(examsTable).where(eq(examsTable.id, g.examId)).limit(1);
  const obtained = Number(g.marksObtained);
  const total = exam[0]?.totalMarks ?? 0;
  const pct = total > 0 ? (obtained / total) * 100 : 0;
  res.json({
    id: g.id,
    examId: g.examId,
    studentId: g.studentId,
    marksObtained: obtained,
    totalMarks: total,
    grade: letterGrade(pct),
    remarks: g.remarks,
  });
});

router.get("/report-card/:studentId", requireAuth, async (req, res) => {
  const studentId = Number(req.params.studentId);
  if (req.user!.role === "student") {
    const own = await db
      .select({ id: studentsTable.id })
      .from(studentsTable)
      .where(eq(studentsTable.userId, req.user!.id))
      .limit(1);
    if (!own[0] || own[0].id !== studentId) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }
  }
  const studentRows = await db
    .select({
      student: studentsTable,
      className: classesTable.name,
    })
    .from(studentsTable)
    .leftJoin(classesTable, eq(studentsTable.classId, classesTable.id))
    .where(eq(studentsTable.id, studentId))
    .limit(1);
  const sr = studentRows[0];
  if (!sr) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  const grades = await db
    .select({
      g: gradesTable,
      examName: examsTable.name,
      totalMarks: examsTable.totalMarks,
      subjectName: subjectsTable.name,
    })
    .from(gradesTable)
    .innerJoin(examsTable, eq(gradesTable.examId, examsTable.id))
    .leftJoin(subjectsTable, eq(examsTable.subjectId, subjectsTable.id))
    .where(eq(gradesTable.studentId, studentId));

  const items = grades.map((r) => {
    const obtained = Number(r.g.marksObtained);
    const pct = r.totalMarks > 0 ? (obtained / r.totalMarks) * 100 : 0;
    return {
      subjectName: r.subjectName ?? "Subject",
      examName: r.examName,
      marksObtained: obtained,
      totalMarks: r.totalMarks,
      grade: letterGrade(pct),
    };
  });
  const totalMarks = items.reduce((acc, i) => acc + i.totalMarks, 0);
  const totalObtained = items.reduce((acc, i) => acc + i.marksObtained, 0);
  const average = totalMarks > 0 ? (totalObtained / totalMarks) * 100 : 0;
  res.json({
    student: {
      id: sr.student.id,
      userId: sr.student.userId,
      fullName: sr.student.fullName,
      rollNumber: sr.student.rollNumber,
      classId: sr.student.classId,
      className: sr.className,
      email: sr.student.email,
      phone: sr.student.phone,
      guardianName: sr.student.guardianName,
      guardianPhone: sr.student.guardianPhone,
      address: sr.student.address,
      dateOfBirth: sr.student.dateOfBirth,
      gender: sr.student.gender,
      admissionDate: sr.student.admissionDate,
      status: sr.student.status,
    },
    items,
    totalMarks,
    totalObtained,
    average: Math.round(average * 10) / 10,
    overallGrade: letterGrade(average),
  });
});

router.get("/performance/:classId", requireAuth, async (req, res) => {
  const classId = Number(req.params.classId);
  const cls = await db.select().from(classesTable).where(eq(classesTable.id, classId)).limit(1);
  if (!cls[0]) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  const exams = await db.select().from(examsTable).where(eq(examsTable.classId, classId));
  const examIds = exams.map((e) => e.id);
  const grades = examIds.length
    ? await db
        .select({
          g: gradesTable,
          totalMarks: examsTable.totalMarks,
          subjectName: subjectsTable.name,
          studentName: studentsTable.fullName,
        })
        .from(gradesTable)
        .innerJoin(examsTable, eq(gradesTable.examId, examsTable.id))
        .leftJoin(subjectsTable, eq(examsTable.subjectId, subjectsTable.id))
        .leftJoin(studentsTable, eq(gradesTable.studentId, studentsTable.id))
        .where(inArray(gradesTable.examId, examIds))
    : [];

  const byStudent = new Map<number, { name: string; pcts: number[] }>();
  const bySubject = new Map<string, number[]>();
  for (const r of grades) {
    const pct = r.totalMarks > 0 ? (Number(r.g.marksObtained) / r.totalMarks) * 100 : 0;
    const s = byStudent.get(r.g.studentId) ?? { name: r.studentName ?? "Student", pcts: [] };
    s.pcts.push(pct);
    byStudent.set(r.g.studentId, s);
    const sub = r.subjectName ?? "Subject";
    const arr = bySubject.get(sub) ?? [];
    arr.push(pct);
    bySubject.set(sub, arr);
  }
  const allPcts = grades.map((r) => (r.totalMarks > 0 ? (Number(r.g.marksObtained) / r.totalMarks) * 100 : 0));
  const overall = allPcts.length > 0 ? allPcts.reduce((a, b) => a + b, 0) / allPcts.length : 0;
  const topStudents = Array.from(byStudent.entries())
    .map(([studentId, v]) => ({
      studentId,
      studentName: v.name,
      average: Math.round((v.pcts.reduce((a, b) => a + b, 0) / v.pcts.length) * 10) / 10,
    }))
    .sort((a, b) => b.average - a.average)
    .slice(0, 5);
  const subjectAverages = Array.from(bySubject.entries()).map(([subjectName, pcts]) => ({
    subjectName,
    average: Math.round((pcts.reduce((a, b) => a + b, 0) / pcts.length) * 10) / 10,
  }));
  res.json({
    classId,
    className: cls[0].name,
    average: Math.round(overall * 10) / 10,
    topStudents,
    subjectAverages,
  });
});

export default router;
