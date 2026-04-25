import { Router, type IRouter } from "express";
import { db, announcementsTable, usersTable } from "@workspace/db";
import { eq, desc, or, inArray } from "drizzle-orm";
import { requireAuth, requireRole } from "../middlewares/auth";

const router: IRouter = Router();

router.get("/", requireAuth, async (req, res) => {
  const role = req.user!.role;
  const audiences =
    role === "admin"
      ? ["all", "teachers", "students"]
      : role === "teacher"
        ? ["all", "teachers"]
        : ["all", "students"];
  const rows = await db
    .select({
      a: announcementsTable,
      authorName: usersTable.fullName,
    })
    .from(announcementsTable)
    .leftJoin(usersTable, eq(announcementsTable.authorId, usersTable.id))
    .where(inArray(announcementsTable.audience, audiences))
    .orderBy(desc(announcementsTable.createdAt));
  res.json(
    rows.map((r) => ({
      id: r.a.id,
      title: r.a.title,
      body: r.a.body,
      audience: r.a.audience,
      authorName: r.authorName,
      createdAt: r.a.createdAt.toISOString(),
    })),
  );
});

router.post("/", requireRole("admin", "teacher"), async (req, res) => {
  const body = req.body as {
    title: string;
    body: string;
    audience: "all" | "teachers" | "students";
  };
  const inserted = await db
    .insert(announcementsTable)
    .values({
      title: body.title,
      body: body.body,
      audience: body.audience,
      authorId: req.user!.id,
    })
    .returning();
  const a = inserted[0];
  res.status(201).json({
    id: a.id,
    title: a.title,
    body: a.body,
    audience: a.audience,
    authorName: req.user!.fullName,
    createdAt: a.createdAt.toISOString(),
  });
});

router.delete("/:id", requireRole("admin"), async (req, res) => {
  const id = Number(req.params.id);
  await db.delete(announcementsTable).where(eq(announcementsTable.id, id));
  res.json({ success: true });
});

export default router;
