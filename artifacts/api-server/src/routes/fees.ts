import { Router, type IRouter } from "express";
import { db, feesTable, studentsTable } from "@workspace/db";
import { eq, and, sql } from "drizzle-orm";
import { requireAuth, requireRole } from "../middlewares/auth";

const router: IRouter = Router();

function serialize(f: typeof feesTable.$inferSelect, studentName?: string | null) {
  return {
    id: f.id,
    studentId: f.studentId,
    studentName: studentName ?? null,
    title: f.title,
    amount: Number(f.amount),
    dueDate: f.dueDate,
    status: f.status,
    paidAt: f.paidAt ? f.paidAt.toISOString() : null,
    notes: f.notes,
  };
}

router.get("/", requireAuth, async (req, res) => {
  let studentId = req.query.studentId ? Number(req.query.studentId) : undefined;
  const status = req.query.status as "pending" | "paid" | "overdue" | undefined;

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
  if (studentId) conditions.push(eq(feesTable.studentId, studentId));
  if (status) conditions.push(eq(feesTable.status, status));

  const rows = await db
    .select({
      f: feesTable,
      studentName: studentsTable.fullName,
    })
    .from(feesTable)
    .leftJoin(studentsTable, eq(feesTable.studentId, studentsTable.id))
    .where(conditions.length ? and(...conditions) : undefined);

  // mark overdue ones
  const today = new Date().toISOString().slice(0, 10);
  const out = rows.map((r) => {
    let status = r.f.status;
    if (status === "pending" && r.f.dueDate < today) {
      status = "overdue";
    }
    return serialize({ ...r.f, status }, r.studentName);
  });

  res.json(out);
});

router.post("/", requireRole("admin"), async (req, res) => {
  const body = req.body as {
    studentId: number;
    title: string;
    amount: number;
    dueDate: string;
    notes?: string | null;
  };
  const inserted = await db
    .insert(feesTable)
    .values({
      studentId: body.studentId,
      title: body.title,
      amount: String(body.amount),
      dueDate: body.dueDate,
      notes: body.notes ?? null,
    })
    .returning();
  const sname = await db
    .select({ fullName: studentsTable.fullName })
    .from(studentsTable)
    .where(eq(studentsTable.id, inserted[0].studentId))
    .limit(1);
  res.status(201).json(serialize(inserted[0], sname[0]?.fullName));
});

router.post("/:id/pay", requireRole("admin"), async (req, res) => {
  const id = Number(req.params.id);
  const updated = await db
    .update(feesTable)
    .set({ status: "paid", paidAt: new Date() })
    .where(eq(feesTable.id, id))
    .returning();
  if (!updated[0]) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  const sname = await db
    .select({ fullName: studentsTable.fullName })
    .from(studentsTable)
    .where(eq(studentsTable.id, updated[0].studentId))
    .limit(1);
  res.json(serialize(updated[0], sname[0]?.fullName));
});

router.get("/summary", requireAuth, async (_req, res) => {
  const all = await db.select().from(feesTable);
  const today = new Date().toISOString().slice(0, 10);
  let totalCollected = 0,
    totalPending = 0,
    totalOverdue = 0;
  const monthlyMap = new Map<string, { collected: number; pending: number }>();
  for (const f of all) {
    const amt = Number(f.amount);
    const month = f.dueDate.slice(0, 7);
    const m = monthlyMap.get(month) ?? { collected: 0, pending: 0 };
    if (f.status === "paid") {
      totalCollected += amt;
      m.collected += amt;
    } else if (f.dueDate < today) {
      totalOverdue += amt;
      m.pending += amt;
    } else {
      totalPending += amt;
      m.pending += amt;
    }
    monthlyMap.set(month, m);
  }
  const monthly = Array.from(monthlyMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, v]) => ({ month, ...v }));
  res.json({ totalCollected, totalPending, totalOverdue, monthly });
});

export default router;
