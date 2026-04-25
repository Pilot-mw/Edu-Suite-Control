import { Router, type IRouter } from "express";
import { db, subjectsTable, classesTable, teachersTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth, requireRole } from "../middlewares/auth";

const router: IRouter = Router();

function serialize(
  s: typeof subjectsTable.$inferSelect,
  className?: string | null,
  teacherName?: string | null,
) {
  return {
    id: s.id,
    name: s.name,
    code: s.code,
    classId: s.classId,
    className: className ?? null,
    teacherId: s.teacherId,
    teacherName: teacherName ?? null,
  };
}

router.get("/", requireAuth, async (req, res) => {
  const classId = req.query.classId ? Number(req.query.classId) : undefined;
  const conditions = [];
  if (classId) conditions.push(eq(subjectsTable.classId, classId));
  const rows = await db
    .select({
      subject: subjectsTable,
      className: classesTable.name,
      teacherName: teachersTable.fullName,
    })
    .from(subjectsTable)
    .leftJoin(classesTable, eq(subjectsTable.classId, classesTable.id))
    .leftJoin(teachersTable, eq(subjectsTable.teacherId, teachersTable.id))
    .where(conditions.length ? and(...conditions) : undefined);
  res.json(rows.map((r) => serialize(r.subject, r.className, r.teacherName)));
});

router.post("/", requireRole("admin"), async (req, res) => {
  const body = req.body as typeof subjectsTable.$inferInsert;
  const inserted = await db.insert(subjectsTable).values(body).returning();
  res.status(201).json(serialize(inserted[0]));
});

router.put("/:id", requireRole("admin"), async (req, res) => {
  const id = Number(req.params.id);
  const body = req.body as Partial<typeof subjectsTable.$inferInsert>;
  const updated = await db
    .update(subjectsTable)
    .set(body)
    .where(eq(subjectsTable.id, id))
    .returning();
  if (!updated[0]) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.json(serialize(updated[0]));
});

router.delete("/:id", requireRole("admin"), async (req, res) => {
  const id = Number(req.params.id);
  await db.delete(subjectsTable).where(eq(subjectsTable.id, id));
  res.json({ success: true });
});

export default router;
