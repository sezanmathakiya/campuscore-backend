# StudyMate 2.0 — Backend API

![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=node.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?style=for-the-badge&logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-2D3748?style=for-the-badge&logo=prisma&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?style=for-the-badge&logo=supabase&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-yellow?style=for-the-badge)

## Overview

StudyMate 2.0 is a RESTful backend API designed to help
students organize subjects, manage academic tasks, store
study materials, track productivity, and receive deadline
reminders.

Built with TypeScript, Express, PostgreSQL, and Prisma,
the application focuses on modular architecture, data
integrity, authentication, and secure resource management.

## Features

- User registration and JWT-based authentication
- Password hashing with bcrypt
- Subject management
- Task management with priorities and deadlines
- Task filtering, searching, sorting, and pagination
- Dashboard statistics and productivity analytics
- Subject-wise progress tracking
- Seven-day activity overview
- Upcoming and overdue task tracking
- Private cloud file storage
- Secure, time-limited file download URLs
- Task and file associations
- Email reminder worker
- Request validation and centralized error handling
- Rate limiting and configurable CORS
- User-level resource isolation

## Technology Stack

| Layer | Technology |
| --- | --- |
| Runtime | Node.js |
| Language | TypeScript |
| Framework | Express.js |
| Database | PostgreSQL |
| ORM | Prisma |
| Cloud Platform | Supabase |
| Authentication | JWT |
| Password Security | bcryptjs |
| Validation | Zod |
| File Upload | Multer |
| File Storage | Supabase Storage |
| Email | Nodemailer |
| HTTP Security | Helmet |
| Version Control | Git and GitHub |

## System Architecture

```mermaid
flowchart TD
    A[Client Application] --> B[Express REST API]
    B --> C[Security Middleware]
    C --> D[Authentication and Validation]
    D --> E[Controllers and Routes]
    E --> F[Service Layer]
    F --> G[Prisma ORM]
    G --> H[(PostgreSQL)]
    E --> I[Supabase Storage]
    J[Reminder Worker] --> G
    J --> K[SMTP Email Service]
```

## Project Structure

```text
backend-v2/
├── certs/
├── prisma/
│   └── schema.prisma
├── src/
│   ├── config/
│   ├── controllers/
│   ├── jobs/
│   ├── middleware/
│   ├── routes/
│   ├── services/
│   ├── utils/
│   ├── validators/
│   ├── app.ts
│   └── server.ts
├── .env.example
├── .gitignore
├── LICENSE
├── package.json
├── prisma7.config.ts
├── tsconfig.json
└── README.md
```

## API Reference

Base URL:

```text
http://localhost:3001/api
```

### Authentication

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | /auth/register | Register a user |
| POST | /auth/login | Authenticate a user |

### Subjects

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | /subjects | List subjects |
| POST | /subjects | Create a subject |
| GET | /subjects/:id | Get a subject |
| PATCH | /subjects/:id | Update a subject |
| DELETE | /subjects/:id | Delete a subject |

### Tasks

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | /tasks | List and filter tasks |
| POST | /tasks | Create a task |
| GET | /tasks/:id | Get a task |
| PATCH | /tasks/:id | Update a task |
| DELETE | /tasks/:id | Delete a task |

### Dashboard and Analytics

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | /dashboard | Dashboard overview |
| GET | /dashboard/subjects | Subject progress |
| GET | /dashboard/activity | Seven-day activity |
| GET | /dashboard/upcoming | Upcoming tasks |

### File Management

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | /files | Upload a file |
| GET | /files | List files |
| GET | /files/:id | Get file metadata |
| GET | /files/:id/download | Generate signed download URL |
| DELETE | /files/:id | Delete a file |
| POST | /tasks/:id/files | Attach a file |
| GET | /tasks/:id/files | List task attachments |
| DELETE | /tasks/:id/files/:fileId | Detach a file |

### Health Check

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | /health | Check API availability |

Protected endpoints require an authorization header:

```http
Authorization: Bearer <access_token>
```

## Getting Started

### Prerequisites

- Node.js 24
- npm
- PostgreSQL database with the required StudyMate schema
- Supabase project with a private storage bucket
- SMTP credentials if email reminders are required

### Installation

Clone the repository:

```bash
git clone https://github.com/sezanmathakiya/studymate-2.0-backend.git
cd studymate-2.0-backend
```

Install dependencies:

```bash
npm ci
```

Create a local `.env` file using `.env.example`
and configure your environment variables.

Generate the Prisma client:

```bash
npx prisma generate --config prisma7.config.ts
```

Start the development server:

```bash
npm run dev
```

Build and start the compiled application:

```bash
npm run build
npm start
```

An existing compatible database schema is required.
Prisma client generation does not create the database tables.

## Environment Variables

| Variable | Purpose |
| --- | --- |
| PORT | HTTP server port |
| NODE_ENV | Application environment |
| DATABASE_URL | PostgreSQL connection URL |
| JWT_SECRET | JWT signing secret |
| JWT_EXPIRES_IN | Token expiration |
| SUPABASE_URL | Supabase project URL |
| SUPABASE_SECRET_KEY | Server-side Supabase credential |
| SUPABASE_STORAGE_BUCKET | Private storage bucket |
| MAX_FILE_SIZE_MB | Configured file size limit |
| CORS_ORIGINS | Allowed frontend origins |
| REMINDER_ENABLED | Enable or disable reminders |
| REMINDER_INTERVAL_MS | Reminder polling interval |
| SMTP_HOST | SMTP server |
| SMTP_PORT | SMTP port |
| SMTP_SECURE | SMTP TLS mode |
| SMTP_USER | SMTP username |
| SMTP_PASS | SMTP password |
| SMTP_FROM | Email sender |

Never commit real credentials or environment files.

## File Storage

Supported file formats:

- PDF
- JPEG
- PNG
- DOCX
- Plain text

The API uses a private storage bucket, file-type
validation, ownership checks, and signed download URLs.

The configured upload limit is 10 MB.

## Email Reminders

The reminder worker runs separately from the API server.

```bash
npm run reminders
```

Reminders are disabled by default. Valid SMTP credentials
and explicit configuration are required before enabling them.

## Security

- JWT-based authentication
- Hashed passwords
- Resource ownership enforcement
- Input validation
- API and authentication rate limiting
- Configurable CORS policies
- Secure HTTP headers
- Private cloud storage
- File signature validation
- Environment-based secret management

## Testing and Validation

Local development verification includes:

- Authentication and authorization
- Subject and task CRUD operations
- Dashboard analytics
- Cross-user access restrictions
- File uploads and downloads
- File attachment management
- Email integration
- TypeScript compilation
- Dependency auditing

Run type checking:

```bash
npm run typecheck
```

Run a production dependency audit:

```bash
npm audit --omit=dev
```

A local regression run passed 123 assertions.
The complete regression suite is not yet included
as a reusable test command in this repository.

## Project Status

The core backend implementation is complete and has
undergone local integration testing.

Cloud deployment, frontend integration, load testing,
and additional failure-recovery improvements are pending.

## Roadmap

- [x] Authentication
- [x] Subject management
- [x] Task management
- [x] Dashboard and analytics
- [x] Cloud file management
- [x] Email reminder integration
- [x] Security middleware
- [x] Local regression testing
- [ ] Cloud deployment
- [ ] Frontend integration
- [ ] CI/CD pipeline
- [ ] Reusable automated test suite
- [ ] Load testing and reliability improvements

## Author

**Sezan Mathakiya**

Backend Developer | MCA Student

[GitHub Profile](https://github.com/sezanmathakiya)

## License

This project is licensed under the MIT License.

See the [LICENSE](LICENSE) file for details.
