# CampusCore ERP 1.0

Single-college academic management REST API, implemented as a TypeScript modular monolith.

## Implemented modules

| Module | Capabilities |
| --- | --- |
| Accounts | JWT, admin-created accounts, role checks, password changes and account status |
| Academic structure | Departments, courses, years, semesters, divisions and subjects |
| Students and faculty | Profiles, class allocation and enrollment |
| Attendance | Lecture attendance and scoped reports |
| Timetable | Classrooms, scheduling, rescheduling and recurring lectures |
| Assignments | Text/file submissions, grading and study materials |
| Exams | Marks, absent status, publication, corrections and JSON marksheets |
| Academic requests | Leave, medical leave, certificate requests, attachments and decisions |
| Notifications | Targeted notices, inbox, academic email delivery |
| Dashboards | Admin, faculty, student and personal dashboards |
| Personal productivity | Subjects, tasks, files and email reminders |

Stack: Node.js, Express, TypeScript, PostgreSQL, Prisma, Supabase private storage, Zod, JWT, bcryptjs, Helmet and Nodemailer.

## Setup

Use Node.js 24, PostgreSQL 17, a dedicated development database and a private Supabase bucket named `campuscore-files`. Provision an initial college and active admin membership through a trusted database administration process; public admin registration is not supported.

```powershell
npm ci
Copy-Item .env.example .env
```

Configure DATABASE_URL, JWT_SECRET (at least 64 characters), Supabase URL and secret key, CORS origins, and optional SMTP settings in `.env`. Never commit secrets. The database adapter expects a trusted CA at `certs/prod-ca-2021.crt` outside the isolated loopback regression environment. Obtain the appropriate certificate from your database provider.

Only after confirming DATABASE_URL points to the intended development database:

```powershell
npx prisma migrate deploy --config prisma7.config.ts
npx prisma generate --config prisma7.config.ts
npm run dev
```

Default HTTP address: `http://127.0.0.1:3001`. Health: `/api/health` (HTTP only).

## API documentation

Set `API_DOCS_ENABLED=true` in the development environment and restart the server. Open `http://127.0.0.1:3001/api/docs/`. The OpenAPI 3.0.3 specification is at `/api/docs/openapi.json`. Swagger assets are served locally. Documentation is disabled unless explicitly enabled; keep it disabled on public production deployments.

Use POST `/api/auth/login` with a test account, copy the returned token, and select Authorize in Swagger UI. Tokens expire after 3600 seconds. Authorization is not persisted by the UI. Interactive requests modify the connected database: use test accounts and development data only. Roles and ownership are enforced by the server, not by Swagger. Upload files with multipart field `file` (10 MiB maximum); signed download URLs are short-lived. The specification covers registered business routes, including the legacy faculty alias; some response schemas are intentionally open and validation refinements are described rather than exhaustively encoded.

## Verification

```powershell
npm run typecheck
npm run build
npm test
npm audit
```

`npm run test:regression` requires NODE_ENV=test and an isolated PostgreSQL database on 127.0.0.1:55432 named `campuscore_regression_<digits>`, with migrations applied. It uses real Supabase storage for temporary test files; use a dedicated test project where possible. Disable reminder and academic notification workers during tests. Never run regression tests against production data.

## GitHub Actions

Backend CI runs on pushes and pull requests to main and campuscore-erp-development, and can be dispatched manually. It installs locked dependencies, applies migrations to a disposable PostgreSQL 17 service, generates Prisma Client, checks types, builds, runs foundation tests and audits dependencies. It does not require storage secrets.

Backend integration tests are manually dispatched. Create a GitHub environment named `campuscore-integration`, restrict it to trusted branches, and configure `TEST_SUPABASE_URL` and `TEST_SUPABASE_SECRET_KEY` as environment secrets for a dedicated non-production Supabase project with a private `campuscore-files` bucket. Never use production credentials. The workflow runs the full regression suite against disposable PostgreSQL and real test storage. Failed cleanup may require manual removal of test objects.

Neither workflow deploys production or applies production migrations. Configure required CI status checks in GitHub separately.

## Deployment notes

Build with `npm run build`, start with `npm start`. Configure HOST, PORT, TLS, secrets and CORS for the deployment environment. Back up and verify migrations before production deployment. Run the reminder worker separately only when configured. Production readiness, storage reliability, restore testing and penetration testing are not established by regression tests alone.

## License

MIT.
