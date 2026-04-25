import {
  db,
  usersTable,
  classesTable,
  teachersTable,
  studentsTable,
  subjectsTable,
  attendanceTable,
  examsTable,
  gradesTable,
  timetableTable,
  feesTable,
  announcementsTable,
  sessionsTable,
} from "@workspace/db";
import bcrypt from "bcryptjs";

async function main() {
  console.log("Wiping existing data…");
  await db.delete(announcementsTable);
  await db.delete(feesTable);
  await db.delete(timetableTable);
  await db.delete(gradesTable);
  await db.delete(examsTable);
  await db.delete(attendanceTable);
  await db.delete(subjectsTable);
  await db.delete(studentsTable);
  await db.delete(teachersTable);
  await db.delete(classesTable);
  await db.delete(sessionsTable);
  await db.delete(usersTable);

  console.log("Seeding users…");
  const adminHash = await bcrypt.hash("admin123", 10);
  const teacherHash = await bcrypt.hash("teacher123", 10);
  const studentHash = await bcrypt.hash("student123", 10);

  const [admin] = await db
    .insert(usersTable)
    .values({
      username: "admin",
      passwordHash: adminHash,
      role: "admin",
      fullName: "Alex Morgan",
      email: "alex.morgan@edupulse.school",
    })
    .returning();

  const teacherUsers = await db
    .insert(usersTable)
    .values([
      { username: "teacher1", passwordHash: teacherHash, role: "teacher", fullName: "Priya Sharma", email: "priya.sharma@edupulse.school" },
      { username: "teacher2", passwordHash: teacherHash, role: "teacher", fullName: "Daniel Reeves", email: "daniel.reeves@edupulse.school" },
      { username: "teacher3", passwordHash: teacherHash, role: "teacher", fullName: "Mei Lin", email: "mei.lin@edupulse.school" },
      { username: "teacher4", passwordHash: teacherHash, role: "teacher", fullName: "Carlos Vega", email: "carlos.vega@edupulse.school" },
      { username: "teacher5", passwordHash: teacherHash, role: "teacher", fullName: "Sophia Hassan", email: "sophia.hassan@edupulse.school" },
    ])
    .returning();

  console.log("Seeding classes…");
  const classes = await db
    .insert(classesTable)
    .values([
      { name: "Grade 9 - A", grade: "9", section: "A", room: "Room 101" },
      { name: "Grade 10 - A", grade: "10", section: "A", room: "Room 201" },
      { name: "Grade 10 - B", grade: "10", section: "B", room: "Room 202" },
      { name: "Grade 11 - A", grade: "11", section: "A", room: "Room 301" },
      { name: "Grade 12 - A", grade: "12", section: "A", room: "Room 401" },
    ])
    .returning();

  console.log("Seeding teachers…");
  const teachers = await db
    .insert(teachersTable)
    .values([
      {
        userId: teacherUsers[0].id,
        fullName: teacherUsers[0].fullName,
        employeeId: "EMP-1001",
        email: teacherUsers[0].email,
        phone: "+1-555-0101",
        specialization: "Mathematics",
        qualification: "M.Sc. Mathematics",
        hireDate: "2020-08-15",
      },
      {
        userId: teacherUsers[1].id,
        fullName: teacherUsers[1].fullName,
        employeeId: "EMP-1002",
        email: teacherUsers[1].email,
        phone: "+1-555-0102",
        specialization: "Physics",
        qualification: "Ph.D. Physics",
        hireDate: "2018-09-01",
      },
      {
        userId: teacherUsers[2].id,
        fullName: teacherUsers[2].fullName,
        employeeId: "EMP-1003",
        email: teacherUsers[2].email,
        phone: "+1-555-0103",
        specialization: "Chemistry",
        qualification: "M.Sc. Chemistry",
        hireDate: "2021-07-10",
      },
      {
        userId: teacherUsers[3].id,
        fullName: teacherUsers[3].fullName,
        employeeId: "EMP-1004",
        email: teacherUsers[3].email,
        phone: "+1-555-0104",
        specialization: "English Literature",
        qualification: "M.A. English",
        hireDate: "2019-08-20",
      },
      {
        userId: teacherUsers[4].id,
        fullName: teacherUsers[4].fullName,
        employeeId: "EMP-1005",
        email: teacherUsers[4].email,
        phone: "+1-555-0105",
        specialization: "Biology",
        qualification: "M.Sc. Biology",
        hireDate: "2022-08-01",
      },
    ])
    .returning();

  // Set class teachers
  await db.update(classesTable).set({ classTeacherId: teachers[0].id }).where(undefined as never).execute().catch(() => undefined);
  // Use individual updates instead
  for (let i = 0; i < classes.length; i++) {
    const t = teachers[i % teachers.length];
    await db
      .update(classesTable)
      .set({ classTeacherId: t.id })
      .where((await import("drizzle-orm")).eq(classesTable.id, classes[i].id));
  }

  console.log("Seeding subjects…");
  const subjectsData: Array<{ name: string; code: string; classId: number; teacherId: number }> = [];
  const subjectTemplate = [
    { name: "Mathematics", code: "MATH", teacherIdx: 0 },
    { name: "Physics", code: "PHY", teacherIdx: 1 },
    { name: "Chemistry", code: "CHEM", teacherIdx: 2 },
    { name: "English", code: "ENG", teacherIdx: 3 },
    { name: "Biology", code: "BIO", teacherIdx: 4 },
  ];
  for (const cls of classes) {
    for (const t of subjectTemplate) {
      subjectsData.push({
        name: t.name,
        code: `${t.code}-${cls.grade}${cls.section ?? ""}`,
        classId: cls.id,
        teacherId: teachers[t.teacherIdx].id,
      });
    }
  }
  const subjects = await db.insert(subjectsTable).values(subjectsData).returning();

  console.log("Seeding students…");
  const firstNames = ["Aiden", "Emma", "Liam", "Olivia", "Noah", "Ava", "Lucas", "Sophia", "Mason", "Isabella", "Ethan", "Mia", "Logan", "Charlotte", "James", "Amelia", "Benjamin", "Harper", "Elijah", "Evelyn", "Jacob", "Abigail", "Michael", "Emily", "Daniel", "Elizabeth", "Henry", "Sofia", "Alexander", "Avery"];
  const lastNames = ["Smith", "Johnson", "Williams", "Brown", "Jones", "Garcia", "Miller", "Davis", "Rodriguez", "Martinez", "Hernandez", "Lopez", "Gonzalez", "Wilson", "Anderson", "Thomas", "Taylor", "Moore", "Jackson", "Martin", "Lee", "Perez", "Thompson", "White", "Harris", "Sanchez", "Clark", "Ramirez", "Lewis", "Robinson"];

  let studentSeq = 1;
  // Create one student user (student1) tied to first student in Grade 10-A
  const [studentUser] = await db
    .insert(usersTable)
    .values({
      username: "student1",
      passwordHash: studentHash,
      role: "student",
      fullName: "Aiden Smith",
      email: "aiden.smith@edupulse.school",
    })
    .returning();

  const allStudents: (typeof studentsTable.$inferSelect)[] = [];
  for (const cls of classes) {
    const count = cls.section === "A" ? 12 : 10;
    for (let i = 0; i < count; i++) {
      const linkUser = cls.id === classes[1].id && i === 0;
      const fn = linkUser ? "Aiden" : firstNames[(studentSeq * 7) % firstNames.length];
      const ln = linkUser ? "Smith" : lastNames[(studentSeq * 11) % lastNames.length];
      const fullName = `${fn} ${ln}`;
      const rollNumber = `${cls.grade}${cls.section ?? ""}${String(i + 1).padStart(2, "0")}`;
      const gender = (studentSeq % 2 === 0 ? "male" : "female") as "male" | "female";
      const inserted = await db
        .insert(studentsTable)
        .values({
          userId: linkUser ? studentUser.id : null,
          fullName,
          rollNumber,
          classId: cls.id,
          email: `${fn.toLowerCase()}.${ln.toLowerCase()}@school.edu`,
          phone: `+1-555-${String(2000 + studentSeq).padStart(4, "0")}`,
          guardianName: `${lastNames[(studentSeq * 5) % lastNames.length]} Family`,
          guardianPhone: `+1-555-${String(3000 + studentSeq).padStart(4, "0")}`,
          address: `${100 + studentSeq} Maple Street`,
          dateOfBirth: `${2009 - Number(cls.grade) + 9}-${String(((studentSeq % 12) + 1)).padStart(2, "0")}-${String(((studentSeq % 27) + 1)).padStart(2, "0")}`,
          gender,
          admissionDate: "2024-08-15",
        })
        .returning();
      allStudents.push(inserted[0]);
      studentSeq++;
    }
  }

  console.log("Seeding attendance (last 14 days)…");
  const today = new Date();
  for (let d = 13; d >= 0; d--) {
    const day = new Date(today);
    day.setDate(today.getDate() - d);
    if (day.getDay() === 0 || day.getDay() === 6) continue;
    const dateStr = day.toISOString().slice(0, 10);
    for (const s of allStudents) {
      const r = (s.id * 31 + d * 17) % 100;
      let status: "present" | "absent" | "late" | "excused";
      if (r < 88) status = "present";
      else if (r < 93) status = "late";
      else if (r < 97) status = "absent";
      else status = "excused";
      await db
        .insert(attendanceTable)
        .values({ studentId: s.id, classId: s.classId, date: dateStr, status })
        .onConflictDoNothing();
    }
  }

  console.log("Seeding exams + grades…");
  const examsToInsert: Array<typeof examsTable.$inferInsert> = [];
  const past = new Date();
  past.setDate(past.getDate() - 20);
  const future = new Date();
  future.setDate(future.getDate() + 14);
  for (const cls of classes) {
    const subs = subjects.filter((s) => s.classId === cls.id);
    for (const sub of subs.slice(0, 3)) {
      examsToInsert.push({
        name: `Mid-Term ${sub.name}`,
        classId: cls.id,
        subjectId: sub.id,
        date: past.toISOString().slice(0, 10),
        totalMarks: 100,
        passingMarks: 40,
        examType: "Mid-Term",
      });
    }
    for (const sub of subs.slice(0, 2)) {
      examsToInsert.push({
        name: `Final ${sub.name}`,
        classId: cls.id,
        subjectId: sub.id,
        date: future.toISOString().slice(0, 10),
        totalMarks: 100,
        passingMarks: 40,
        examType: "Final",
      });
    }
  }
  const exams = await db.insert(examsTable).values(examsToInsert).returning();

  for (const exam of exams) {
    if (exam.examType !== "Mid-Term") continue;
    const classStudents = allStudents.filter((s) => s.classId === exam.classId);
    for (const s of classStudents) {
      const seed = (s.id * 13 + exam.id * 7) % 60;
      const marks = 40 + seed;
      await db
        .insert(gradesTable)
        .values({
          examId: exam.id,
          studentId: s.id,
          marksObtained: String(marks),
        })
        .onConflictDoNothing();
    }
  }

  console.log("Seeding timetable…");
  const timeSlots = [
    { start: "08:00", end: "08:50" },
    { start: "09:00", end: "09:50" },
    { start: "10:00", end: "10:50" },
    { start: "11:10", end: "12:00" },
    { start: "12:10", end: "13:00" },
  ];
  for (const cls of classes) {
    const subs = subjects.filter((s) => s.classId === cls.id);
    for (let day = 1; day <= 5; day++) {
      for (let slot = 0; slot < timeSlots.length; slot++) {
        const sub = subs[(day + slot) % subs.length];
        if (!sub) continue;
        await db.insert(timetableTable).values({
          classId: cls.id,
          subjectId: sub.id,
          teacherId: sub.teacherId,
          dayOfWeek: day,
          startTime: timeSlots[slot].start,
          endTime: timeSlots[slot].end,
          room: cls.room,
        });
      }
    }
  }

  console.log("Seeding fees…");
  for (const s of allStudents) {
    const due1 = new Date();
    due1.setDate(due1.getDate() - 30);
    await db.insert(feesTable).values({
      studentId: s.id,
      title: "Tuition Fee — Term 1",
      amount: "1200.00",
      dueDate: due1.toISOString().slice(0, 10),
      status: "paid",
      paidAt: new Date(due1.getTime() + 1000 * 60 * 60 * 24 * 5),
    });
    const due2 = new Date();
    due2.setDate(due2.getDate() + 10);
    await db.insert(feesTable).values({
      studentId: s.id,
      title: "Tuition Fee — Term 2",
      amount: "1200.00",
      dueDate: due2.toISOString().slice(0, 10),
      status: "pending",
    });
    if (s.id % 5 === 0) {
      const dueLate = new Date();
      dueLate.setDate(dueLate.getDate() - 7);
      await db.insert(feesTable).values({
        studentId: s.id,
        title: "Lab Fee",
        amount: "150.00",
        dueDate: dueLate.toISOString().slice(0, 10),
        status: "pending",
      });
    }
  }

  console.log("Seeding announcements…");
  await db.insert(announcementsTable).values([
    {
      title: "Welcome to the new academic year",
      body: "We're thrilled to welcome students, teachers, and families to a new chapter at EduPulse. Classes resume Monday — review your schedules in the Timetable section.",
      audience: "all",
      authorId: admin.id,
    },
    {
      title: "Mid-term examinations next week",
      body: "Mid-term examinations begin next week. Detailed schedules are available in the Exams section. Best of luck to all students.",
      audience: "students",
      authorId: admin.id,
    },
    {
      title: "Faculty meeting Friday",
      body: "All teaching staff please attend the faculty meeting in the conference room on Friday at 4:00 PM.",
      audience: "teachers",
      authorId: admin.id,
    },
    {
      title: "Annual sports day registration open",
      body: "Registration for the annual sports day is now open. Sign up with your class teacher by end of next week.",
      audience: "all",
      authorId: teacherUsers[0].id,
    },
    {
      title: "Library hours extended",
      body: "The school library will now be open until 7:00 PM on weekdays to support exam preparation.",
      audience: "all",
      authorId: admin.id,
    },
  ]);

  console.log("Done.");
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
