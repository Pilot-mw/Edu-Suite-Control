import { Router, type IRouter } from "express";
import { db, usersTable, studentsTable, teachersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { LoginBody } from "@workspace/api-zod";
import {
  verifyPassword,
  createSession,
  destroySession,
  setSessionCookie,
  clearSessionCookie,
} from "../lib/auth";
import { requireAuth, SESSION_COOKIE } from "../middlewares/auth";

const router: IRouter = Router();

async function buildAuthUser(user: typeof usersTable.$inferSelect) {
  let studentId: number | null = null;
  let teacherId: number | null = null;
  if (user.role === "student") {
    const r = await db
      .select({ id: studentsTable.id })
      .from(studentsTable)
      .where(eq(studentsTable.userId, user.id))
      .limit(1);
    studentId = r[0]?.id ?? null;
  } else if (user.role === "teacher") {
    const r = await db
      .select({ id: teachersTable.id })
      .from(teachersTable)
      .where(eq(teachersTable.userId, user.id))
      .limit(1);
    teacherId = r[0]?.id ?? null;
  }
  return {
    id: user.id,
    username: user.username,
    role: user.role,
    fullName: user.fullName,
    email: user.email,
    studentId,
    teacherId,
  };
}

router.post("/login", async (req, res) => {
  const parsed = LoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }
  const { username, password } = parsed.data;
  const rows = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.username, username))
    .limit(1);
  const user = rows[0];
  if (!user) {
    res.status(401).json({ error: "Invalid username or password" });
    return;
  }
  const ok = await verifyPassword(password, user.passwordHash);
  if (!ok) {
    res.status(401).json({ error: "Invalid username or password" });
    return;
  }
  const session = await createSession(user.id);
  setSessionCookie(res, session.id, session.expiresAt);
  const authUser = await buildAuthUser(user);
  res.json(authUser);
});

router.post("/logout", async (req, res) => {
  const sid = req.cookies?.[SESSION_COOKIE] as string | undefined;
  if (sid) await destroySession(sid);
  clearSessionCookie(res);
  res.json({ success: true });
});

router.get("/me", requireAuth, async (req, res) => {
  const rows = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, req.user!.id))
    .limit(1);
  const user = rows[0];
  if (!user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  const authUser = await buildAuthUser(user);
  res.json(authUser);
});

export default router;
