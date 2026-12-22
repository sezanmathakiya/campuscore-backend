# CampusCore ERP

### Modern College ERP and Academic Management System

![Version](https://img.shields.io/badge/version-1.0.0-blue)
![Node.js](https://img.shields.io/badge/Node.js-24-green)
![TypeScript](https://img.shields.io/badge/TypeScript-6-blue)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-blue)
![Prisma](https://img.shields.io/badge/Prisma-7-indigo)
![License](https://img.shields.io/badge/license-MIT-green)
![Backend](https://img.shields.io/badge/backend-verified-success)

CampusCore is a single-college ERP system designed to
centralize academic administration, faculty operations,
student activities and institutional communication.

The backend uses a modular monolith architecture,
REST APIs, role-based authorization, relational
database integrity and private cloud storage.

## Project Status

Backend development milestone completed.
Frontend development and production deployment pending.

| Metric | Result |
|---|---:|
| Backend version | 1.0.0 |
| Core modules | 11 |
| Documented API operations | 93 |
| Documented API paths | 67 |
| API regression checks passed | 248 |
| Foundation tests passed | 13 |
| Database migrations | 14 |
| Last reported npm vulnerabilities | 0 |

## Core Backend Modules

### 1. Backend Foundation

- Express REST API architecture
- TypeScript configuration
- PostgreSQL database integration
- Prisma ORM and migrations
- Centralized error handling
- Request validation
- Health check endpoint

### 2. Authentication and Account Management

- User registration and login
- JWT authentication
- Password hashing with bcrypt
- Admin, Faculty and Student roles
- Account activation and deactivation
- Password change
- Token invalidation
- Account security audit records

### 3. Academic Structure

- Department management
- Course management
- Academic year management
- Semester management
- Division management
- Academic subject management

### 4. Student and Faculty Management

- Student and faculty profiles
- Class allocation
- Faculty subject allocation
- Student enrollment
- Academic relationship validation
- Assigned class access

### 5. Attendance Management

- Lecture-wise attendance
- Present and absent records
- Subject-wise attendance percentage
- Overall attendance reports
- Monthly attendance reports
- Configurable report threshold
- Low attendance notifications
- Duplicate attendance prevention

### 6. Timetable Management

- Classroom management
- Daily and weekly timetable
- Faculty and classroom conflict detection
- Classroom capacity validation
- Lecture cancellation
- Lecture rescheduling
- Recurring lecture creation
- Role-specific timetable access

### 7. Assignments and Study Materials

- Assignment creation and management
- Text and file-based submissions
- Submission deadlines
- Late submission tracking
- Assignment grading
- Study material management
- Secure file downloads
- Duplicate submission prevention

### 8. Examination and Results

- Internal and semester examinations
- Examination scheduling
- Marks entry
- Absent student handling
- Result publishing
- Pass and fail calculation
- Semester marksheet data
- Published marks correction history
- Student result privacy

### 9. Leave and Academic Requests

- Student and faculty leave requests
- Medical leave requests
- Bonafide certificate requests
- Academic certificate requests
- Supporting document attachments
- Admin approval and rejection
- Decision remarks and history
- Pending request cancellation
- Request status notifications

### 10. Notices and Notifications

- College-wide announcements
- Department and division notices
- Role-targeted notices
- Personal notification inbox
- Read and unread tracking
- Assignment deadline reminders
- Upcoming examination reminders
- Published result notifications
- Low attendance alerts
- Email delivery tracking

### 11. Role-Based Dashboards

**Admin Dashboard**

- Institutional statistics
- Academic summaries
- Attendance overview
- Examination and assignment summaries
- Request and notification summaries

**Faculty Dashboard**

- Assigned classes
- Daily lectures
- Pending assignment grading
- Academic requests and notifications

**Student Dashboard**

- Enrolled classes
- Daily timetable
- Attendance overview
- Pending assignments
- Published results
- Academic requests
- Personal study tasks

## Additional Study Management Features

- Personal subject management
- Task management
- Task priorities and deadlines
- Progress tracking
- File attachments
- Email reminders

## Technology Stack

| Technology | Purpose |
|---|---|
| Node.js 24 | Runtime |
| Express 5 | REST API framework |
| TypeScript 6 | Type-safe development |
| PostgreSQL 17 | Relational database |
| Prisma 7 | ORM and migrations |
| Supabase Storage | Private file storage |
| JWT | Authentication |
| bcryptjs | Password hashing |
| Zod | Request validation |
| Multer | File uploads |
| Nodemailer | SMTP integration |
| Helmet | HTTP security headers |
| Express Rate Limit | Request rate limiting |
| Swagger UI | API documentation |
| GitHub Actions | Continuous integration |

## System Architecture

    Admin / Faculty / Student Clients (Planned)
                        |
                        v
                 Express REST API
                        |
                        v
            Authentication and Authorization
                        |
                        v
                 ERP Business Modules
                   /       |       \
                  v        v        v
               Prisma   Supabase   SMTP
                  |      Storage   Email
                  v
              PostgreSQL

The frontend clients are planned.
The backend API and supporting services are implemented.

## Project Structure

    backend/
    |-- .github/
    |   |-- workflows/
    |-- docs/
    |-- prisma/
    |   |-- migrations/
    |   |-- schema.prisma
    |-- src/
    |   |-- config/
    |   |-- docs/
    |   |-- jobs/
    |   |-- routes/
    |   |-- services/
    |   |-- utils/
    |   |-- app.ts
    |   |-- server.ts
    |-- tests/
    |-- .env.example
    |-- package.json
    |-- prisma7.config.ts
    |-- tsconfig.json
    |-- LICENSE
    |-- README.md

## API Overview

| API Group | Base Path |
|---|---|
| Health | /api/health |
| Authentication | /api/auth |
| Accounts | /api/accounts |
| Academic | /api/academic |
| Attendance | /api/attendance |
| Timetable | /api/timetable |
| Assignments | /api/assignments |
| Examinations | /api/exams |
| Requests | /api/requests |
| Notifications | /api/notifications |
| ERP Dashboards | /api/erp-dashboard |
| Personal Subjects | /api/subjects |
| Personal Tasks | /api/tasks |
| Personal Dashboard | /api/dashboard |
| Files | /api/files |

## API Documentation

OpenAPI 3.0.3 documentation covers 93 operations
across 67 API paths.

Enable Swagger in the development environment:

    API_DOCS_ENABLED=true

Swagger UI:

    http://127.0.0.1:3001/api/docs/

OpenAPI specification:

    http://127.0.0.1:3001/api/docs/openapi.json

Documentation is disabled by default.
Protected endpoints require a valid Bearer token.

## Security

- JWT authentication
- Role-based authorization
- College-scoped data access
- Password hashing
- Token version validation
- Account status verification
- Request validation
- HTTP security headers
- API rate limiting
- CORS configuration
- Private file storage
- Time-limited signed download URLs
- File type and size validation
- Database integrity constraints
- Environment secrets excluded from Git

These controls do not constitute an independent
security audit or production security certification.

## Installation

### Prerequisites

- Node.js 24
- npm
- PostgreSQL
- Supabase project with private storage
- Git
- SMTP credentials for email functionality

### Clone Repository

    git clone -b campuscore-erp-development https://github.com/sezanmathakiya/campuscore-backend.git
    cd campuscore-backend

### Install Dependencies

    npm ci --ignore-scripts --include=dev

### Environment Configuration

Create a local .env file using .env.example.

| Variable | Purpose |
|---|---|
| DATABASE_URL | PostgreSQL connection |
| JWT_SECRET | Authentication signing secret |
| JWT_EXPIRES_IN | Token expiration |
| SUPABASE_URL | Supabase project URL |
| SUPABASE_SECRET_KEY | Server-side storage credential |
| SUPABASE_STORAGE_BUCKET | Private campuscore-files bucket |
| CORS_ORIGINS | Allowed client origins |
| SMTP_HOST | Email server |
| SMTP_PORT | SMTP port |
| SMTP_USER | SMTP username |
| SMTP_PASS | SMTP password |
| SMTP_FROM | Sender address |
| REMINDER_ENABLED | Reminder worker configuration |
| ACADEMIC_NOTIFICATIONS_ENABLED | Academic notification configuration |
| API_DOCS_ENABLED | Swagger documentation |

Refer to .env.example and source configuration
for the complete environment contract.

Never commit actual credentials.

### Database Setup

Use a dedicated development database.

    npx prisma migrate deploy --config prisma7.config.ts
    npx prisma generate --config prisma7.config.ts

### Start Development Server

    npm run dev

Default local API:

    http://127.0.0.1:3001

### Production Build

    npm run typecheck
    npm run build
    npm start

## Testing and Quality Assurance

    npm run typecheck
    npm run build
    npm test
    npm audit

Verified backend milestone:

- 248 successful API regression checks
- 13 successful foundation tests
- Fresh database migration verification
- Authentication and authorization testing
- Academic workflow testing
- File upload and download testing
- OpenAPI specification validation
- Automated GitHub Actions verification

Full regression suite:

    npm run test:regression

The regression suite requires its designated isolated
local PostgreSQL test database and test configuration.

Use dedicated test storage for future integration tests.
Never run destructive tests against production resources.

## Continuous Integration

GitHub Actions provides automated:

- Dependency installation
- PostgreSQL service initialization
- Database migrations
- Prisma client generation
- TypeScript verification
- Backend build
- Foundation tests
- Dependency auditing

A separate manual integration workflow is included.
Dedicated cloud integration execution remains pending.

Automated production deployment is not configured.

## Release Information

| Field | Value |
|---|---|
| Version | 1.0.0 |
| Release date | 22 December 2026 |
| Backend milestone commit | dc9c250 |
| Git tag | campuscore-backend-v1.0.0 |
| Development branch | campuscore-erp-development |

The release tag identifies the verified backend
milestone. Documentation may be updated afterward.

## Development Roadmap

- [x] Backend foundation
- [x] Authentication and role management
- [x] Academic structure
- [x] Student and faculty management
- [x] Attendance management
- [x] Timetable management
- [x] Assignments and study materials
- [x] Examination and results
- [x] Leave and academic requests
- [x] Notices and notifications
- [x] Role-based dashboards
- [x] Advanced backend development
- [x] Backend milestone verification
- [ ] Frontend architecture and UI design
- [ ] Admin panel
- [ ] Faculty panel
- [ ] Student panel
- [ ] Full-stack integration
- [ ] Complete system testing
- [ ] Production deployment

## Known Limitations

The backend milestone is not a production-readiness
certification.

Remaining work:

- Actual SMTP delivery verification
- Dedicated cloud integration testing
- Load and performance testing
- Full backup restoration testing
- Persistent attendance threshold configuration
- Attendance correction workflows
- Expanded audit logging
- Authenticated Swagger browser testing
- Production database migration and deployment

## Project Scope

CampusCore focuses on single-college academic ERP.

Fees, hostel, transport, library, payroll, inventory,
biometric attendance, payment gateways, parent portals,
placement management and multi-college SaaS functionality
are outside the current scope.

## Author

**Sezan Mathakiya**

Backend Developer | MCA Student

GitHub: https://github.com/sezanmathakiya

## License

Licensed under the MIT License.
See the LICENSE file for details.

---

CampusCore ERP - Centralized Academic Management.