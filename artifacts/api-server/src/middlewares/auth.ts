import type { Request, Response, NextFunction } from "express";
import { db, sessionsTable, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";

export const SESSION_COOKIE = "sms_session";

export type AuthedUser = {
  id: number;
  username: string;
  role: "admin" | "teacher" | "student";
  fullName: string;
  email: string | null;
};

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthedUser;
    }
  }
}

export async function loadUser(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  const sid = req.cookies?.[SESSION_COOKIE] as string | undefined;
  if (!sid) return next();
  try {
    const sessionRows = await db
      .select()
      .from(sessionsTable)
      .where(eq(sessionsTable.id, sid))
      .limit(1);
    const session = sessionRows[0];
    if (!session) return next();
    if (session.expiresAt.getTime() < Date.now()) {
      await db.delete(sessionsTable).where(eq(sessionsTable.id, sid));
      return next();
    }
    const userRows = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.id, session.userId))
      .limit(1);
    const user = userRows[0];
    if (!user) return next();
    req.user = {
      id: user.id,
      username: user.username,
      role: user.role as AuthedUser["role"],
      fullName: user.fullName,
      email: user.email,
    };
    next();
  } catch (err) {
    req.log.error({ err }, "Failed to load session user");
    next();
  }
}

export function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (!req.user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  next();
}

export function requireRole(...roles: AuthedUser["role"][]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: "Not authenticated" });
      return;
    }
    if (!roles.includes(req.user.role)) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }
    next();
  };
}
