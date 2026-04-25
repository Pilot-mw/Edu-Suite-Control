import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import dashboardRouter from "./dashboard";
import studentsRouter from "./students";
import teachersRouter from "./teachers";
import classesRouter from "./classes";
import subjectsRouter from "./subjects";
import attendanceRouter from "./attendance";
import examsRouter from "./exams";
import gradesRouter from "./grades";
import timetableRouter from "./timetable";
import feesRouter from "./fees";
import announcementsRouter from "./announcements";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/auth", authRouter);
router.use("/dashboard", dashboardRouter);
router.use("/students", studentsRouter);
router.use("/teachers", teachersRouter);
router.use("/classes", classesRouter);
router.use("/subjects", subjectsRouter);
router.use("/attendance", attendanceRouter);
router.use("/exams", examsRouter);
router.use("/grades", gradesRouter);
router.use("/timetable", timetableRouter);
router.use("/fees", feesRouter);
router.use("/announcements", announcementsRouter);

export default router;
