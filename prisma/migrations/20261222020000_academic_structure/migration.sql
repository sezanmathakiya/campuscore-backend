CREATE TABLE campuscore.departments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  college_id uuid NOT NULL REFERENCES campuscore.colleges(id),
  name text NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 120),
  code text NOT NULL CHECK (length(trim(code)) BETWEEN 1 AND 40),
  UNIQUE(college_id,id),
  UNIQUE(college_id,code)
);

CREATE TABLE campuscore.courses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  college_id uuid NOT NULL REFERENCES campuscore.colleges(id),
  name text NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 120),
  code text NOT NULL CHECK (length(trim(code)) BETWEEN 1 AND 40),
  UNIQUE(college_id,id),
  UNIQUE(college_id,code),
  department_id uuid NOT NULL,
  FOREIGN KEY(college_id,department_id) REFERENCES campuscore.departments(college_id,id)
);

CREATE TABLE campuscore.academic_years (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  college_id uuid NOT NULL REFERENCES campuscore.colleges(id),
  name text NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 120),
  code text NOT NULL CHECK (length(trim(code)) BETWEEN 1 AND 40),
  UNIQUE(college_id,id),
  UNIQUE(college_id,code)
);

CREATE TABLE campuscore.semesters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  college_id uuid NOT NULL REFERENCES campuscore.colleges(id),
  name text NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 120),
  code text NOT NULL CHECK (length(trim(code)) BETWEEN 1 AND 40),
  UNIQUE(college_id,id),
  UNIQUE(college_id,code),
  course_id uuid NOT NULL,
  FOREIGN KEY(college_id,course_id) REFERENCES campuscore.courses(college_id,id),
  year_id uuid NOT NULL,
  FOREIGN KEY(college_id,year_id) REFERENCES campuscore.academic_years(college_id,id)
);

CREATE TABLE campuscore.divisions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  college_id uuid NOT NULL REFERENCES campuscore.colleges(id),
  name text NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 120),
  code text NOT NULL CHECK (length(trim(code)) BETWEEN 1 AND 40),
  UNIQUE(college_id,id),
  UNIQUE(college_id,code),
  semester_id uuid NOT NULL,
  FOREIGN KEY(college_id,semester_id) REFERENCES campuscore.semesters(college_id,id)
);

CREATE TABLE campuscore.academic_subjects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  college_id uuid NOT NULL REFERENCES campuscore.colleges(id),
  name text NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 120),
  code text NOT NULL CHECK (length(trim(code)) BETWEEN 1 AND 40),
  UNIQUE(college_id,id),
  UNIQUE(college_id,code),
  semester_id uuid NOT NULL,
  FOREIGN KEY(college_id,semester_id) REFERENCES campuscore.semesters(college_id,id)
);

CREATE TABLE campuscore.student_profiles (
 user_id uuid PRIMARY KEY, college_id uuid NOT NULL, role text NOT NULL DEFAULT 'student' CHECK(role='student'),
 division_id uuid NOT NULL, enrollment_number text NOT NULL CHECK(length(trim(enrollment_number)) BETWEEN 1 AND 60),
 UNIQUE(college_id,enrollment_number), FOREIGN KEY(college_id,user_id,role) REFERENCES campuscore.memberships(college_id,user_id,role),
 FOREIGN KEY(college_id,division_id) REFERENCES campuscore.divisions(college_id,id)
);

CREATE TABLE campuscore.faculty_profiles (
 user_id uuid PRIMARY KEY, college_id uuid NOT NULL, role text NOT NULL DEFAULT 'faculty' CHECK(role='faculty'),
 department_id uuid NOT NULL, employee_number text NOT NULL CHECK(length(trim(employee_number)) BETWEEN 1 AND 60),
 UNIQUE(college_id,employee_number), FOREIGN KEY(college_id,user_id,role) REFERENCES campuscore.memberships(college_id,user_id,role),
 FOREIGN KEY(college_id,department_id) REFERENCES campuscore.departments(college_id,id)
);
