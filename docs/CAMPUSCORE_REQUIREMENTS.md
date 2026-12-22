
# CampusCore - College ERP System

## Project Information

- Project Name: CampusCore
- Version: 1.0.0
- Foundation: Existing CampusCore Backend
- License: MIT
- Architecture: Modular Monolith
- Scope: Single College
- Development Approach: Backend First

## Technology Stack

- Node.js
- TypeScript
- Express.js
- PostgreSQL
- Prisma ORM
- JWT Authentication
- Zod Validation
- Supabase Storage
- Nodemailer
- Gmail SMTP

## User Roles

- Admin
- Faculty
- Student

## Core Functional Requirements

### 1. Authentication and Authorization

- Secure login
- JWT authentication
- Password management
- Role-based access control
- Admin-controlled account creation
- Resource-level authorization
- Active and inactive account management

### 2. Academic Management

- Department management
- Course management
- Academic year management
- Semester management
- Division management
- Subject management
- Faculty-subject allocation

### 3. Student Management

- Student registration
- Unique enrollment number
- Student profile
- Semester and division allocation
- Active and inactive student status
- Student search and filtering

### 4. Faculty Management

- Faculty registration
- Faculty profile
- Department allocation
- Subject allocation
- Assigned classes

### 5. Attendance Management

- Lecture-wise attendance
- Present and absent records
- Subject-wise attendance
- Overall attendance percentage
- Configurable attendance threshold (default 75%)
- Low attendance email alerts
- Monthly attendance reports
- Duplicate attendance prevention

### 6. Timetable Management

- Daily timetable
- Weekly timetable
- Lecture scheduling
- Classroom allocation
- Faculty allocation
- Faculty scheduling conflict detection
- Classroom conflict detection
- Division conflict detection

### 7. Assignments and Study Material

- Assignment creation
- Assignment submission
- Deadline management
- Submission tracking
- Assignment marks
- PDF, PPTX and notes upload
- Secure file access
- Personal study planner
- Personal task management

### 8. Examination and Results

- Internal examination management
- Semester examination management
- Examination scheduling
- Subject-wise marks
- Configurable passing criteria
- Pass and fail calculation
- Result publishing
- Student result history

### 9. Leave and Academic Request Management

- Student and faculty leave requests
- Medical leave requests
- Bonafide and academic certificate requests
- Supporting document attachments
- Admin approval and rejection
- Decision remarks and request history
- Pending request cancellation
- Request status tracking
- Approval and rejection notifications

### 10. Notices and Notifications

- College notices
- Department-wise notices
- Exam notifications
- Assignment reminders
- Email notifications

### 11. Dashboard and Analytics

- Admin dashboard
- Faculty dashboard
- Student dashboard
- Attendance analytics
- Academic performance analytics
- Leave and academic request summary

## Technical Requirements

- REST API architecture
- Modular monolith architecture
- TypeScript strict type safety
- Database relationships
- Database constraints
- Database transactions
- Database migrations
- Request validation
- Centralized error handling
- Security middleware
- API rate limiting
- Pagination
- Search and filtering
- Secure file storage
- Email integration
- Audit logs
- Automated testing
- Swagger API documentation
- GitHub CI/CD

## Out of Scope

- Fees management and fees analytics

- Hostel management
- Transport management
- Library management
- Payroll and HR
- Biometric attendance
- Online payment gateway
- Parent portal
- Inventory management
- Multi-college SaaS
- AI integration
- Placement management

## Development Rules

1. Preserve existing working functionality.
2. Do not rewrite the backend unnecessarily.
3. Do not expose credentials or secrets.
4. Review database changes before migration.
5. Implement authorization for protected resources.
6. Test every completed module.
7. Do not remove approved features without approval.
8. Do not expand scope without approval.
9. Complete backend before frontend development.
10. Update documentation after each development phase.

## Definition of Done

A feature is complete only when:

- Database schema is implemented.
- Required API endpoints are implemented.
- Business logic is implemented.
- Input validation is implemented.
- Authorization is implemented.
- Security checks are completed.
- Automated tests pass.
- API documentation is updated.
