# StudyMate 2.0 Backend

A REST API for student study and task management.

## Technology Stack

- Node.js
- TypeScript
- Express
- PostgreSQL
- Prisma ORM
- Supabase Storage
- JWT authentication
- Nodemailer and Gmail SMTP
- Zod validation

## Features

- User registration and authentication
- Subject and task management
- Search, sorting and pagination
- Dashboard and analytics
- Private file storage
- Task attachments
- Signed download URLs
- Email task reminders
- Ownership-based access control
- Rate limiting and security middleware

## Local Development

Use the Node.js version compatible with package.json
and the installed dependencies.

Install dependencies:

    npm ci

Create a local environment file from .env.example.
Configure database, JWT and Supabase credentials.
Never commit the real .env file.

Build:

    npm run build

Start:

    npm start

Development:

    npm run dev

Health endpoint:

    GET /api/health

## Reminder Worker

The reminder worker runs separately from the API.

    npm run reminders

Automatic reminders are disabled by default.
Configure SMTP and review reminder eligibility before enabling.

## File Storage

Supported formats:

- TXT
- PDF
- PNG
- JPEG
- DOCX

Maximum file size: 10 MB.

Storage must use a private Supabase bucket.

## Testing

The latest file and security regression run reported
123 successful assertions.

The project has also undergone task, dashboard,
SMTP and reminder integration testing.

These results are not a comprehensive security audit.

## Production Considerations

Before production deployment, review:

- Production environment configuration
- Reverse proxy and rate limiting
- Reminder crash recovery
- Storage reconciliation
- Malware scanning
- Load testing
- Database backups

## Security

Never publish database passwords, JWT secrets,
Supabase secret keys or SMTP credentials.

## License

Private project. No public license granted.
