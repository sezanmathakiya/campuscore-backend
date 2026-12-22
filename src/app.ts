import { docsRoutes } from "./docs/routes.js";
import erpDashboardRoutes from "./routes/erp-dashboard.routes.js";
import notificationsRoutes from "./routes/notifications.routes.js";
import requestsRoutes from "./routes/requests.routes.js";
import examsRoutes from "./routes/exams.routes.js";
import assignmentsRoutes from "./routes/assignments.routes.js";
import timetableRoutes from "./routes/timetable.routes.js";
import attendanceRoutes from "./routes/attendance.routes.js";
import academicRoutes from "./routes/academic.routes.js";
import accountsRoutes from "./routes/accounts.routes.js";
import {
    corsMiddleware,
    apiLimiter,
    authLimiter,
    uploadLimiter
} from "./middleware/security.middleware.js";
import {
    notFound,
    globalErrorHandler
} from "./middleware/error.middleware.js";
import fileRoutes from "./routes/file.routes.js";
import dashboardRoutes from "./routes/dashboard.routes.js";
import taskRoutes from "./routes/task.routes.js";
import subjectRoutes from "./routes/subject.routes.js";
import loginRoutes from "./routes/login.routes.js";
import authRoutes from "./routes/auth.routes.js";
import express from "express";
import helmet from "helmet";

export const app = express();

app.disable("x-powered-by");
app.use(helmet());
app.use("/api", (_req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
});
app.use(corsMiddleware);
app.use("/api", apiLimiter);
app.use("/api/auth", authLimiter);
app.use("/api/files", uploadLimiter);

app.use(express.json({ limit: "100kb" }));

// This endpoint checks the HTTP server only. PostgreSQL comes next.
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", service: "CampusCore API" });
});

if (process.env.API_DOCS_ENABLED === "true") {
    app.use("/api/docs", docsRoutes);
}

app.use("/api/auth", authRoutes);

app.use("/api/auth", loginRoutes);

app.use("/api/subjects", subjectRoutes);

app.use("/api/tasks", taskRoutes);


app.use("/api/dashboard", dashboardRoutes);


app.use("/api/accounts", accountsRoutes);
app.use("/api/academic", academicRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/timetable", timetableRoutes);
app.use("/api/assignments", assignmentsRoutes);
app.use("/api/exams", examsRoutes);
app.use("/api/requests", requestsRoutes);
app.use("/api/notifications", notificationsRoutes);
app.use("/api/erp-dashboard", erpDashboardRoutes);
app.use("/api", fileRoutes);


app.use(notFound);
app.use(globalErrorHandler);
