# CampusCore ERP

College ERP and Academic Management Backend.

## Overview

CampusCore is a single-college ERP backend built
with a modular monolith architecture.

The project is under active development.

## Technology Stack

- Node.js
- Express.js
- TypeScript
- PostgreSQL
- Prisma ORM
- Supabase Storage
- JWT Authentication
- bcryptjs
- Zod
- Nodemailer
- Helmet
- Express Rate Limit

## Existing Backend Capabilities

- Authentication
- Personal subject management
- Personal task management
- Dashboard and analytics
- File storage
- Email reminders
- Security middleware
- Input validation

## ERP Development Roadmap

| Module | Status |
| --- | --- |
| Authentication and RBAC | Partial |
| Academic Management | Planned |
| Student Management | Planned |
| Faculty Management | Planned |
| Attendance Management | Planned |
| Timetable Management | Planned |
| Assignments and Study Materials | Planned |
| Examination and Results | Planned |
| Fees Management | Planned |
| Notices and Notifications | Planned |
| Role-Based Dashboards | Planned |

## Target User Roles

- Admin
- Faculty
- Student

## Getting Started

1. Clone the campuscore-backend repository.
2. Run npm ci.
3. Configure environment variables and SSL certificate.
4. Run npx prisma generate.
5. Run npm run dev.

## Available Commands

| Command | Purpose |
| --- | --- |
| npm run dev | Development server |
| npm run build | Production build |
| npm run start | Production server |
| npm run typecheck | TypeScript verification |

## Documentation

- docs/CAMPUSCORE_REQUIREMENTS.md
- docs/DEVELOPMENT_TRACKER.md

## Security

Never commit environment variables, credentials
or database backups.

## License

MIT License

## Author

Sezan Mathakiya