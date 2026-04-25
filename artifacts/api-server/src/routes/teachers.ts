import { Router, type IRouter } from "express";
import { db, teachersTable, subjectsTable, usersTable } from "@workspace/db";
import { eq, ilike, or, and } from "drizzle-orm";
import { requireAuth, requireRole } from "../middlewares/auth";
import { hashPassword } from "../lib/auth";

const router: IRouter = Router();

async function serialize(t: typeof teachersTable.$inferSelect) {
  const subs = await db
    .select()
    .from(subjectsTable)
    .where(eq(subjectsTable.teacherId, t.id));
  return {
    id: t.id,
    userId: t.userId,
    fullName: t.fullName,
    employeeId: t.employeeId,
    email: t.email,
    phone: t.phone,
    specialization: t.specialization,
    qualification: t.qualification,
    hireDate: t.hireDate,
    status: t.status,
    subjects: subs.map((s) => ({
      id: s.id,
      name: s.name,
      code: s.code,
      classId: s.classId,
      teacherId: s.teacherId,
    })),
  };
}

router.get("/", requireAuth, async (req, res) => {
  const search = (req.query.search as string | undefined)?.trim();
  const conditions = [];
  if (search) {
    conditions.push(
      or(
        ilike(teachersTable.fullName, `%${search}%`),
        ilike(teachersTable.employeeId, `%${search}%`),
      )!,
    );
  }
  const rows = await db
    .select()
    .from(teachersTable)
    .where(conditions.length ? and(...conditions) : undefined);
  const out = await Promise.all(rows.map(serialize));
  res.json(out);
});

router.post("/", requireRole("admin"), async (req, res) => {
  const body = req.body as {
    fullName: string;
    employeeId: string;
    email?: string | null;
    phone?: string | null;
    specialization?: string | null;
    qualification?: string | null;
    username?: string | null;
    password?: string | null;
  };

  let userId: number | null = null;
  if (body.username && body.password) {
    const hash = await hashPassword(body.password);
    const ur = await db
      .insert(usersTable)
      .values({
        username: body.username,
        passwordHash: hash,
        role: "teacher",
        fullName: body.fullName,
        email: body.email ?? null,
      })
      .returning();
    userId = ur[0].id;
  }

  const inserted = await db
    .insert(teachersTable)
    .values({
      userId,
      fullName: body.fullName,
      employeeId: body.employeeId,
      email: body.email ?? null,
      phone: body.phone ?? null,
      specialization: body.specialization ?? null,
      qualification: body.qualification ?? null,
      hireDate: new Date().toISOString().slice(0, 10),
    })
    .returning();
  res.status(201).json(await serialize(inserted[0]));
});

router.get("/:id", requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  const rows = await db.select().from(teachersTable).where(eq(teachersTable.id, id)).limit(1);
  if (!rows[0]) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.json(await serialize(rows[0]));
});

router.put("/:id", requireRole("admin"), async (req, res) => {
  const id = Number(req.params.id);
  const body = req.body as Partial<typeof teachersTable.$inferInsert>;
  const updated = await db
    .update(teachersTable)
    .set(body)
    .where(eq(teachersTable.id, id))
    .returning();
  if (!updated[0]) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.json(await serialize(updated[0]));
});

router.delete("/:id", requireRole("admin"), async (req, res) => {
  const id = Number(req.params.id);
  await db.delete(teachersTable).where(eq(teachersTable.id, id));
  res.json({ success: true });
});

export default router;
