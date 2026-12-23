<div align="center">

# CampusCore ERP — Backend

**Education OS · College ERP & Academic Management System**

![Version](https://img.shields.io/badge/version-1.0.0-2563eb)
![Node.js](https://img.shields.io/badge/Node.js-24-339933)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178c6)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-4169e1)
![License](https://img.shields.io/badge/license-MIT-green)

[Frontend repository](https://github.com/sezanmathakiya/campuscore-frontend) · [Backend repository](https://github.com/sezanmathakiya/campuscore-backend) · [CI workflows](https://github.com/sezanmathakiya/campuscore-backend/actions)

</div>

<!-- LIVE-DEPLOYMENT-START -->

## Live Deployment

![Deployment](https://img.shields.io/badge/Deployment-Live-brightgreen)
![Live Checks](https://img.shields.io/badge/Live_Checks-11%2F11-success)

| Resource | Link |
|---|---|
| Live Application | [Open CampusCore ERP](https://campuscore-frontend-07yo.onrender.com) |
| Login Page | [CampusCore Login](https://campuscore-frontend-07yo.onrender.com/login) |
| Backend API | [API Server](https://campuscore-backend-6o0d.onrender.com) |
| Health Check | [API Health](https://campuscore-backend-6o0d.onrender.com/api/health) |
| Backend Repository | [Backend Source Code](https://github.com/sezanmathakiya/campuscore-backend/tree/campuscore-erp-development) |
| Frontend Repository | [Frontend Source Code](https://github.com/sezanmathakiya/campuscore-frontend) |

### Deployment Infrastructure

| Component | Platform |
|---|---|
| Frontend | Render Static Site |
| Backend | Render Web Service |
| Database | Supabase PostgreSQL |
| File Storage | Supabase Private Storage |
| Version Control | GitHub |

### Final Release Verification

| Verification | Result |
|---|---|
| Backend regression checks | 290/290 passed |
| Local browser tests | 27/27 passed |
| Database migrations | 18 applied |
| Final live checks | 11/11 passed |
| SPA routing | Passed |
| CORS integration | Passed |
| Admin authentication | Passed |
| Database connectivity | Passed |
| Dashboard and logout | Passed |

Verified on 23 December 2026.

Free-tier hosting may introduce cold-start delays. Full production load testing and live regression testing of every ERP module have not been completed.

<!-- LIVE-DEPLOYMENT-END -->



## Overview

CampusCore is a single-college academic ERP built as a full-stack learning and portfolio project. Its backend centralizes academic administration, faculty workflows and student services through a modular monolith, REST APIs and a relational database. Three application roles — Admin, Faculty and Student — share one college-scoped system.

## Implemented modules

| Module | Capabilities |
| --- | --- |
| Authentication & accounts | JWT login, bcrypt password hashing, account activation, archive/restore, restricted deletion, password change and administrator-assisted password reset |
| Academic structure | Departments, courses, academic years, semesters, divisions and subjects; academic year and class archive/restore |
| People & allocation | Student and faculty profiles, class allocation, enrollment and relationship validation |
| Attendance | Lecture-wise attendance, corrections, attendance reports and low-attendance alerts |
| Timetable | Classrooms, daily/weekly schedules, recurring lectures, conflict and capacity checks, cancellation and rescheduling |
| Assignments | Text/file submissions, deadlines, late tracking, grading, editing, archive/restore and protected deletion |
| Study materials | Material management, private file access and safe material deletion |
| Exams & results | Internal/semester exams, marks entry, absent handling, result publication, marksheet data and correction history |
| Academic requests | Leave, medical, bonafide and academic certificate requests, attachments, approval/rejection and cancellation |
| Notices & notifications | College, department, division and role targeting; inbox, read status, academic reminders and email delivery tracking |
| Dashboards & planner | Role-specific summaries, personal subjects, tasks, priorities, deadlines and attachments |
| Audit & files | Academic/account audit records, file validation and time-limited signed downloads |

## Architecture

```mermaid
flowchart TD
    UI[React frontend: Admin / Faculty / Student] --> API[Express REST API]
    API --> AUTH[JWT authentication and role authorization]
    AUTH --> MOD[ERP routes and services]
    MOD --> ORM[Prisma ORM]
    ORM --> DB[(Supabase PostgreSQL: campuscore schema)]
    MOD --> STORE[Private Supabase Storage]
    MOD --> MAIL[SMTP email services]
```

The backend owns authentication and authorization. Supabase provides PostgreSQL and file storage; Supabase Auth is not used for application login.

## Technology stack

| Layer | Technologies |
| --- | --- |
| Runtime & API | Node.js 24, Express 5, TypeScript 6 |
| Data | PostgreSQL 17, Prisma 7, pg |
| Storage & email | Supabase Storage, Multer, Nodemailer |
| Security & validation | JWT, bcryptjs, Zod, Helmet, express-rate-limit, CORS |
| Documentation & CI | Swagger UI, OpenAPI, GitHub Actions |

## Repository structure

```text
backend/
├── .github/workflows/     # CI workflows
├── docs/                  # Project documentation
├── prisma/
│   ├── migrations/       # Versioned SQL migrations
│   └── schema.prisma
├── src/
│   ├── config/            # Database configuration
│   ├── docs/              # API documentation
│   ├── jobs/              # Background jobs
│   ├── routes/            # REST endpoints
│   ├── services/          # Supporting business services
│   ├── utils/             # Shared utilities
│   ├── app.ts
│   └── server.ts
├── tests/                 # Tracked backend tests
├── prisma7.config.ts
└── package.json
```

## Getting started

Requires Node.js 24, npm, Git, a dedicated development PostgreSQL database and a separate private Supabase test bucket for file workflows. SMTP credentials are needed for actual email delivery.

```bash
git clone -b campuscore-erp-development https://github.com/sezanmathakiya/campuscore-backend.git
cd campuscore-backend
npm ci --ignore-scripts --include=dev
```

Create `.env` from `.env.example` and configure your own values. Never reuse the live project credentials for development tests.

| Environment variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection targeting the `campuscore` schema |
| `JWT_SECRET`, `JWT_EXPIRES_IN` | Private signing secret (at least 64 characters) and token lifetime |
| `SUPABASE_URL`, `SUPABASE_SECRET_KEY` | Server-side storage connection |
| `SUPABASE_STORAGE_BUCKET` | Private bucket, e.g. `campuscore-files` |
| `PORT`, `NODE_ENV`, `CORS_ORIGINS` | Runtime and allowed frontend origins |
| `MAX_FILE_SIZE_MB` | Upload size limit |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Email configuration |
| `REMINDER_ENABLED`, `REMINDER_INTERVAL_MS`, `ACADEMIC_NOTIFICATIONS_ENABLED` | Background notification settings |
| `API_DOCS_ENABLED` | API documentation switch |

Refer to `.env.example` and source configuration for validation requirements. Use a trusted CA for cloud database TLS; do not disable certificate verification.

After confirming the connection targets your **development database**:

```bash
npx prisma migrate deploy --config prisma7.config.ts
npx prisma generate --config prisma7.config.ts
npm run dev
```

Local API: `http://127.0.0.1:3001/api`. A college and initial administrator must be provisioned separately before role-based login can work. No default production password is distributed.

## REST API

| Domain | Base paths (under `/api`) |
| --- | --- |
| Health & identity | `/health`, `/auth`, `/accounts` |
| Academic operations | `/academic`, `/attendance`, `/timetable` |
| Learning & assessment | `/assignments`, `/exams` |
| Communication | `/requests`, `/notifications` |
| Dashboards & personal planner | `/erp-dashboard`, `/dashboard`, `/subjects`, `/tasks` |
| File management | `/files` |

Enable `API_DOCS_ENABLED=true` in a development environment to access Swagger UI at `/api/docs/` and the specification at `/api/docs/openapi.json`. Protected routes require a Bearer token. Consult the route source for the latest lifecycle operations.

## Security design

- JWT signature and token-version validation; bcrypt password hashes and active-account checks.
- Server-side role authorization and college-scoped data access.
- Zod validation, HTTP security headers, rate limiting and CORS restrictions.
- Relational constraints and database guards for academic lifecycle integrity.
- Private storage, validated uploads and expiring signed download URLs.
- Environment secrets excluded from the repository.

## Testing & release status

| Verification milestone | Last recorded result (23 Dec 2026) |
| --- | --- |
| Foundation, ERP, account and class regression checks | 290 passed |
| Additional final-feature API groups | 3 passed |
| Full-stack Chromium Playwright tests | 27 passed |
| Database migrations | 18 applied and verified |
| Dependency audit | 0 reported vulnerabilities |
| Production database admin login | Login, logout and re-login verified locally and on the deployed application |

```bash
npm run typecheck
npm run build
npm test
npm audit
```

`npm run test:regression` requires its designated isolated PostgreSQL test environment. Never run destructive regression tests against live data or shared production storage. Some final QA scripts and browser tests were retained locally and are not included in the public release. GitHub Actions provides CI; the latest remote CI result is not asserted here.

## Scope & limitations

The application source and production database setup are complete for the current learning-project scope. Backend and frontend are deployed on Render, with core live workflows verified. Real SMTP delivery, production load testing, full security certification and advanced database permission hardening are not claimed. Self-service forgotten-password recovery and developer admin recovery tooling are not implemented. Fees, hostel, transport, library, payroll, inventory, payments, parent portals, placement and multi-college SaaS are outside scope.

## License

[MIT License](LICENSE).

---

**Owner — Sezan Mathakiya**
[GitHub profile](https://github.com/sezanmathakiya)
