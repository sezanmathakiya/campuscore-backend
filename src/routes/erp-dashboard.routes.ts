import { Router } from "express";
import { prisma } from "../config/database.js";
import { authenticate } from "../middleware/auth.middleware.js";

const router = Router();
router.use(authenticate);
router.get("/:role", async (req, res) => {
  const role = res.locals.role as string;
  const college_id = res.locals.collegeId as string;
  const user_id = res.locals.userId as string;
  if (!["admin", "faculty", "student"].includes(role) || req.params.role !== role) {
    return res.status(403).json({ success: false, message: "Dashboard access denied" });
  }
  const now = new Date();
  const day = Math.floor((now.getTime() + 19800000) / 86400000) * 86400000 - 19800000;
  const result = await prisma.$transaction(async tx => {
    const scope = { college_id, ...(role === "faculty" ? { faculty_id: user_id } : role === "student" ? { enrollments: { some: { student_id: user_id } } } : {}) };
    const classes = await tx.classes.findMany({ where: scope, select: { id: true, subject: true, division: true, term: true } });
    const class_id = { in: classes.map(c => c.id) };
    const open = await tx.$queryRaw<{id:string}[]>`SELECT c.id FROM campuscore.classes c LEFT JOIN campuscore.divisions d ON d.id=c.division_id LEFT JOIN campuscore.semesters s ON s.id=d.semester_id LEFT JOIN campuscore.academic_years y ON y.id=s.year_id WHERE c.college_id=${college_id}::uuid AND c.archived_at IS NULL AND y.archived_at IS NULL`;
    const openIds = new Set(open.map(c=>c.id));
    const activeClass = { in: classes.filter(c=>openIds.has(c.id)).map(c=>c.id) };
    const own = role === "student" ? { student_id: user_id } : {};
    const attendance = await tx.attendance.groupBy({ by: ["present"], where: { class_id, ...own }, _count: { _all: true } });
    const total = attendance.reduce((n, r) => n + r._count._all, 0);
    const present = attendance.find(r => r.present)?._count._all ?? 0;
    const today = await tx.lectures.findMany({ where: { class_id: activeClass, starts_at: { gte: new Date(day), lt: new Date(day + 86400000) } }, orderBy: { starts_at: "asc" }, take: 100 });
    const unread = await tx.notifications.count({ where: { college_id, user_id, role, read_at: null } });
    const pendingRequests = await tx.academic_requests.count({ where: { college_id, status: "pending", ...(role === "admin" ? {} : { user_id }) } });
    const assignments = await tx.assignments.count({ where: { class_id: activeClass, archived_at: null } });
    const publishedExams = await tx.exams.findMany({ where: { class_id, published_at: { not: null } }, select: { id: true, title: true, max_marks: true, pass_marks: true } });
    const marks = await tx.exam_marks.findMany({ where: { exam_id: { in: publishedExams.map(e => e.id) }, ...own } });
    const examMap = new Map(publishedExams.map(e => [e.id, e]));
    const passed = marks.filter(m => m.marks >= examMap.get(m.exam_id)!.pass_marks).length;
    const common = { role, timezone: "Asia/Kolkata", classCount: activeClass.in.length, attendance: { present, total, percentage: total ? Math.round(present * 10000 / total) / 100 : null }, today, unread, pendingRequests, assignments, performance: { graded: marks.length, passed, failed: marks.length - passed } };
    if (role === "admin") {
      const [students, faculty, departments, courses] = await Promise.all([
        tx.memberships.count({ where: { college_id, role: "student", users: { active: true } } }),
        tx.memberships.count({ where: { college_id, role: "faculty", users: { active: true } } }),
        tx.departments.count({ where: { college_id } }), tx.courses.count({ where: { college_id } })
      ]);
      return { ...common, students, faculty, departments, courses };
    }
    if (role === "faculty") return { ...common, classes: classes.slice(0, 100), pendingGrading: await tx.submissions.count({ where: { class_id, marks: null } }) };
    const submitted = await tx.submissions.findMany({ where: { class_id, student_id: user_id }, select: { assignment_id: true } });
    const pending = { class_id: activeClass, archived_at: null, id: { notIn: submitted.map(s => s.assignment_id) } };
    const pendingAssignments = await tx.assignments.count({ where: pending });
    const upcomingAssignments = await tx.assignments.findMany({ where: { ...pending, due_at: { gte: now } }, orderBy: { due_at: "asc" }, take: 10 });
    const personalTasks = await tx.tasks.count({ where: { owner_id: user_id, status: { not: "completed" } } });
    return { ...common, classes: classes.slice(0, 100), pendingAssignments, upcomingAssignments, personalTasks, results: marks.slice(0, 100).map(m => ({ ...m, exam: examMap.get(m.exam_id) })) };
  }, { isolationLevel: "RepeatableRead" });
  res.set("Cache-Control", "no-store").json({ success: true, ...result });
});
export default router;
