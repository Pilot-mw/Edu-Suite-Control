import { Router, type IRouter } from "express";
import { db, classesTable, teachersTable, studentsTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { requireAuth, requireRole } from "../middlewares/auth";

const router: IRouter = Router();

async function serialize(c: typeof classesTable.$inferSelect) {
  let classTeacherName: string | null = null;
  if (c.classTeacherId) {
    const t = await db
      .select({ fullName: teachersTable.fullName })
      .from(teachersTable)
      .where(eq(teachersTable.id, c.classTeacherId))
      .limit(1);
    classTeacherName = t[0]?.fullName ?? null;
  }
  const cnt = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(studentsTable)
    .where(eq(studentsTable.classId, c.id));
  return {
    id: c.id,
    name: c.name,
    grade: c.grade,
    section: c.section,
    room: c.room,
    classTeacherId: c.classTeacherId,
    classTeacherName,
    studentCount: cnt[0]?.count ?? 0,
  };
}

router.get("/", requireAuth, async (_req, res) => {
  const rows = await db.select().from(classesTable);
  res.json(await Promise.all(rows.map(serialize)));
});

router.post("/", requireRole("admin"), async (req, res) => {
  const body = req.body as typeof classesTable.$inferInsert;
  const inserted = await db.insert(classesTable).values(body).returning();
  res.status(201).json(await serialize(inserted[0]));
});

router.get("/:id", requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  const rows = await db.select().from(classesTable).where(eq(classesTable.id, id)).limit(1);
  if (!rows[0]) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.json(await serialize(rows[0]));
});

router.put("/:id", requireRole("admin"), async (req, res) => {
  const id = Number(req.params.id);
  const body = req.body as Partial<typeof classesTable.$inferInsert>;
  const updated = await db
    .update(classesTable)
    .set(body)
    .where(eq(classesTable.id, id))
    .returning();
  if (!updated[0]) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.json(await serialize(updated[0]));
});

router.delete("/:id", requireRole("admin"), async (req, res) => {
  const id = Number(req.params.id);
  await db.delete(classesTable).where(eq(classesTable.id, id));
  res.json({ success: true });
});

export default router;
