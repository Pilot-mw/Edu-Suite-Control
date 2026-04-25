import { Router, type IRouter } from "express";
import { db, studentsTable, classesTable, usersTable } from "@workspace/db";
import { eq, and, ilike, or } from "drizzle-orm";
import { requireAuth, requireRole } from "../middlewares/auth";
import { hashPassword } from "../lib/auth";

const router: IRouter = Router();

function serialize(s: typeof studentsTable.$inferSelect, className?: string | null) {
  return {
    id: s.id,
    userId: s.userId,
    fullName: s.fullName,
    rollNumber: s.rollNumber,
    classId: s.classId,
    className: className ?? null,
    email: s.email,
    phone: s.phone,
    guardianName: s.guardianName,
    guardianPhone: s.guardianPhone,
    address: s.address,
    dateOfBirth: s.dateOfBirth,
    gender: s.gender,
    admissionDate: s.admissionDate,
    status: s.status,
  };
}

router.get("/", requireAuth, async (req, res) => {
  const classId = req.query.classId ? Number(req.query.classId) : undefined;
  const search = (req.query.search as string | undefined)?.trim();

  const conditions = [];
  if (classId) conditions.push(eq(studentsTable.classId, classId));
  if (search) {
    conditions.push(
      or(
        ilike(studentsTable.fullName, `%${search}%`),
        ilike(studentsTable.rollNumber, `%${search}%`),
      )!,
    );
  }

  // Students see only themselves
  if (req.user!.role === "student") {
    const ownRows = await db
      .select({ id: studentsTable.id })
      .from(studentsTable)
      .where(eq(studentsTable.userId, req.user!.id));
    const ownId = ownRows[0]?.id;
    if (!ownId) {
      res.json([]);
      return;
    }
    conditions.push(eq(studentsTable.id, ownId));
  }

  const where = conditions.length ? and(...conditions) : undefined;

  const rows = await db
    .select({
      student: studentsTable,
      className: classesTable.name,
    })
    .from(studentsTable)
    .leftJoin(classesTable, eq(studentsTable.classId, classesTable.id))
    .where(where);

  res.json(rows.map((r) => serialize(r.student, r.className)));
});

router.post("/", requireRole("admin"), async (req, res) => {
  const body = req.body as {
    fullName: string;
    rollNumber: string;
    classId: number;
    email?: string | null;
    phone?: string | null;
    guardianName?: string | null;
    guardianPhone?: string | null;
    address?: string | null;
    dateOfBirth?: string | null;
    gender: "male" | "female" | "other";
    username?: string | null;
    password?: string | null;
  };

  let userId: number | null = null;
  if (body.username && body.password) {
    const hash = await hashPassword(body.password);
    const userRows = await db
      .insert(usersTable)
      .values({
        username: body.username,
        passwordHash: hash,
        role: "student",
        fullName: body.fullName,
        email: body.email ?? null,
      })
      .returning();
    userId = userRows[0].id;
  }

  const inserted = await db
    .insert(studentsTable)
    .values({
      userId,
      fullName: body.fullName,
      rollNumber: body.rollNumber,
      classId: body.classId,
      email: body.email ?? null,
      phone: body.phone ?? null,
      guardianName: body.guardianName ?? null,
      guardianPhone: body.guardianPhone ?? null,
      address: body.address ?? null,
      dateOfBirth: body.dateOfBirth ?? null,
      gender: body.gender,
      admissionDate: new Date().toISOString().slice(0, 10),
    })
    .returning();
  const s = inserted[0];
  const cls = await db
    .select({ name: classesTable.name })
    .from(classesTable)
    .where(eq(classesTable.id, s.classId))
    .limit(1);
  res.status(201).json(serialize(s, cls[0]?.name));
});

router.post("/bulk-import", requireRole("admin"), async (req, res) => {
  const body = req.body as {
    rows: Array<{
      fullName: string;
      rollNumber: string;
      classId: number;
      gender: "male" | "female" | "other";
      email?: string | null;
      phone?: string | null;
      guardianName?: string | null;
      guardianPhone?: string | null;
      address?: string | null;
      dateOfBirth?: string | null;
    }>;
  };

  const rows = Array.isArray(body?.rows) ? body.rows : [];
  let imported = 0;
  let failed = 0;
  const errors: Array<{ row: number; message: string }> = [];

  const allClasses = await db.select({ id: classesTable.id }).from(classesTable);
  const validClassIds = new Set(allClasses.map((c) => c.id));

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const rowNum = i + 1;
    try {
      if (!r.fullName?.trim()) throw new Error("fullName is required");
      if (!r.rollNumber?.trim()) throw new Error("rollNumber is required");
      if (!Number.isFinite(r.classId)) throw new Error("classId must be a number");
      if (!validClassIds.has(r.classId)) throw new Error(`classId ${r.classId} does not exist`);
      if (!["male", "female", "other"].includes(r.gender)) {
        throw new Error("gender must be male, female, or other");
      }

      await db.insert(studentsTable).values({
        userId: null,
        fullName: r.fullName.trim(),
        rollNumber: r.rollNumber.trim(),
        classId: r.classId,
        email: r.email ?? null,
        phone: r.phone ?? null,
        guardianName: r.guardianName ?? null,
        guardianPhone: r.guardianPhone ?? null,
        address: r.address ?? null,
        dateOfBirth: r.dateOfBirth ?? null,
        gender: r.gender,
        admissionDate: new Date().toISOString().slice(0, 10),
      });
      imported++;
    } catch (err) {
      failed++;
      const message = err instanceof Error ? err.message : "Unknown error";
      errors.push({ row: rowNum, message });
    }
  }

  res.json({ imported, failed, errors });
});

router.get("/:id", requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  const rows = await db
    .select({
      student: studentsTable,
      className: classesTable.name,
    })
    .from(studentsTable)
    .leftJoin(classesTable, eq(studentsTable.classId, classesTable.id))
    .where(eq(studentsTable.id, id))
    .limit(1);
  const r = rows[0];
  if (!r) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.json(serialize(r.student, r.className));
});

router.put("/:id", requireRole("admin", "teacher"), async (req, res) => {
  const id = Number(req.params.id);
  const body = req.body as Partial<typeof studentsTable.$inferInsert>;
  const updated = await db
    .update(studentsTable)
    .set(body)
    .where(eq(studentsTable.id, id))
    .returning();
  const s = updated[0];
  if (!s) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  const cls = await db
    .select({ name: classesTable.name })
    .from(classesTable)
    .where(eq(classesTable.id, s.classId))
    .limit(1);
  res.json(serialize(s, cls[0]?.name));
});

router.delete("/:id", requireRole("admin"), async (req, res) => {
  const id = Number(req.params.id);
  await db.delete(studentsTable).where(eq(studentsTable.id, id));
  res.json({ success: true });
});

export default router;
