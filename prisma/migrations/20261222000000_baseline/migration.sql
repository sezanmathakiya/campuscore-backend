--
-- PostgreSQL database dump
--


-- Dumped from database version 17.12
-- Dumped by pg_dump version 17.12

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: campuscore; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA IF NOT EXISTS campuscore;


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: attendance; Type: TABLE; Schema: campuscore; Owner: -
--

CREATE TABLE campuscore.attendance (
    class_id uuid NOT NULL,
    lecture_id uuid NOT NULL,
    student_id uuid NOT NULL,
    present boolean NOT NULL
);


--
-- Name: classes; Type: TABLE; Schema: campuscore; Owner: -
--

CREATE TABLE campuscore.classes (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    college_id uuid NOT NULL,
    term text NOT NULL,
    division text NOT NULL,
    subject text NOT NULL,
    faculty_id uuid NOT NULL,
    faculty_role text DEFAULT 'faculty'::text NOT NULL,
    CONSTRAINT classes_faculty_role_check CHECK ((faculty_role = 'faculty'::text))
);


--
-- Name: colleges; Type: TABLE; Schema: campuscore; Owner: -
--

CREATE TABLE campuscore.colleges (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL
);


--
-- Name: enrollments; Type: TABLE; Schema: campuscore; Owner: -
--

CREATE TABLE campuscore.enrollments (
    college_id uuid NOT NULL,
    class_id uuid NOT NULL,
    student_id uuid NOT NULL,
    student_role text DEFAULT 'student'::text NOT NULL,
    CONSTRAINT enrollments_student_role_check CHECK ((student_role = 'student'::text))
);


--
-- Name: lectures; Type: TABLE; Schema: campuscore; Owner: -
--

CREATE TABLE campuscore.lectures (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    class_id uuid NOT NULL,
    starts_at timestamp with time zone NOT NULL,
    ends_at timestamp with time zone NOT NULL,
    CONSTRAINT lectures_check CHECK ((ends_at > starts_at))
);


--
-- Name: memberships; Type: TABLE; Schema: campuscore; Owner: -
--

CREATE TABLE campuscore.memberships (
    college_id uuid NOT NULL,
    user_id uuid NOT NULL,
    role text NOT NULL,
    CONSTRAINT memberships_role_check CHECK ((role = ANY (ARRAY['student'::text, 'faculty'::text, 'admin'::text])))
);


--
-- Name: personal_subjects; Type: TABLE; Schema: campuscore; Owner: -
--

CREATE TABLE campuscore.personal_subjects (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    mongo_id text,
    owner_id uuid NOT NULL,
    name text NOT NULL,
    description text,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);


--
-- Name: study_files; Type: TABLE; Schema: campuscore; Owner: -
--

CREATE TABLE campuscore.study_files (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    mongo_id text,
    owner_id uuid NOT NULL,
    original_name text NOT NULL,
    url text NOT NULL,
    public_id text NOT NULL,
    resource_type text,
    mime_type text,
    size_bytes bigint,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    CONSTRAINT study_files_size_bytes_check CHECK ((size_bytes >= 0))
);


--
-- Name: task_files; Type: TABLE; Schema: campuscore; Owner: -
--

CREATE TABLE campuscore.task_files (
    owner_id uuid NOT NULL,
    task_id uuid NOT NULL,
    file_id uuid NOT NULL
);


--
-- Name: tasks; Type: TABLE; Schema: campuscore; Owner: -
--

CREATE TABLE campuscore.tasks (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    mongo_id text,
    owner_id uuid NOT NULL,
    subject_id uuid NOT NULL,
    title text NOT NULL,
    description text,
    due_date timestamp with time zone,
    completed_at timestamp with time zone,
    status text DEFAULT 'pending'::text NOT NULL,
    priority text DEFAULT 'medium'::text NOT NULL,
    reminder_sent boolean DEFAULT false NOT NULL,
    reminder_sent_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    CONSTRAINT tasks_priority_check CHECK ((priority = ANY (ARRAY['low'::text, 'medium'::text, 'high'::text]))),
    CONSTRAINT tasks_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'in-progress'::text, 'completed'::text])))
);


--
-- Name: users; Type: TABLE; Schema: campuscore; Owner: -
--

CREATE TABLE campuscore.users (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    mongo_id text,
    username text NOT NULL,
    email text NOT NULL,
    password_hash text NOT NULL
);


--
-- Name: attendance attendance_pkey; Type: CONSTRAINT; Schema: campuscore; Owner: -
--

ALTER TABLE ONLY campuscore.attendance
    ADD CONSTRAINT attendance_pkey PRIMARY KEY (lecture_id, student_id);


--
-- Name: classes classes_college_id_id_key; Type: CONSTRAINT; Schema: campuscore; Owner: -
--

ALTER TABLE ONLY campuscore.classes
    ADD CONSTRAINT classes_college_id_id_key UNIQUE (college_id, id);


--
-- Name: classes classes_pkey; Type: CONSTRAINT; Schema: campuscore; Owner: -
--

ALTER TABLE ONLY campuscore.classes
    ADD CONSTRAINT classes_pkey PRIMARY KEY (id);


--
-- Name: colleges colleges_pkey; Type: CONSTRAINT; Schema: campuscore; Owner: -
--

ALTER TABLE ONLY campuscore.colleges
    ADD CONSTRAINT colleges_pkey PRIMARY KEY (id);


--
-- Name: enrollments enrollments_pkey; Type: CONSTRAINT; Schema: campuscore; Owner: -
--

ALTER TABLE ONLY campuscore.enrollments
    ADD CONSTRAINT enrollments_pkey PRIMARY KEY (class_id, student_id);


--
-- Name: lectures lectures_class_id_id_key; Type: CONSTRAINT; Schema: campuscore; Owner: -
--

ALTER TABLE ONLY campuscore.lectures
    ADD CONSTRAINT lectures_class_id_id_key UNIQUE (class_id, id);


--
-- Name: lectures lectures_class_id_starts_at_key; Type: CONSTRAINT; Schema: campuscore; Owner: -
--

ALTER TABLE ONLY campuscore.lectures
    ADD CONSTRAINT lectures_class_id_starts_at_key UNIQUE (class_id, starts_at);


--
-- Name: lectures lectures_pkey; Type: CONSTRAINT; Schema: campuscore; Owner: -
--

ALTER TABLE ONLY campuscore.lectures
    ADD CONSTRAINT lectures_pkey PRIMARY KEY (id);


--
-- Name: memberships memberships_pkey; Type: CONSTRAINT; Schema: campuscore; Owner: -
--

ALTER TABLE ONLY campuscore.memberships
    ADD CONSTRAINT memberships_pkey PRIMARY KEY (college_id, user_id, role);


--
-- Name: personal_subjects personal_subjects_mongo_id_key; Type: CONSTRAINT; Schema: campuscore; Owner: -
--

ALTER TABLE ONLY campuscore.personal_subjects
    ADD CONSTRAINT personal_subjects_mongo_id_key UNIQUE (mongo_id);


--
-- Name: personal_subjects personal_subjects_owner_id_id_key; Type: CONSTRAINT; Schema: campuscore; Owner: -
--

ALTER TABLE ONLY campuscore.personal_subjects
    ADD CONSTRAINT personal_subjects_owner_id_id_key UNIQUE (owner_id, id);


--
-- Name: personal_subjects personal_subjects_pkey; Type: CONSTRAINT; Schema: campuscore; Owner: -
--

ALTER TABLE ONLY campuscore.personal_subjects
    ADD CONSTRAINT personal_subjects_pkey PRIMARY KEY (id);


--
-- Name: study_files study_files_mongo_id_key; Type: CONSTRAINT; Schema: campuscore; Owner: -
--

ALTER TABLE ONLY campuscore.study_files
    ADD CONSTRAINT study_files_mongo_id_key UNIQUE (mongo_id);


--
-- Name: study_files study_files_owner_id_id_key; Type: CONSTRAINT; Schema: campuscore; Owner: -
--

ALTER TABLE ONLY campuscore.study_files
    ADD CONSTRAINT study_files_owner_id_id_key UNIQUE (owner_id, id);


--
-- Name: study_files study_files_pkey; Type: CONSTRAINT; Schema: campuscore; Owner: -
--

ALTER TABLE ONLY campuscore.study_files
    ADD CONSTRAINT study_files_pkey PRIMARY KEY (id);


--
-- Name: task_files task_files_pkey; Type: CONSTRAINT; Schema: campuscore; Owner: -
--

ALTER TABLE ONLY campuscore.task_files
    ADD CONSTRAINT task_files_pkey PRIMARY KEY (task_id, file_id);


--
-- Name: tasks tasks_mongo_id_key; Type: CONSTRAINT; Schema: campuscore; Owner: -
--

ALTER TABLE ONLY campuscore.tasks
    ADD CONSTRAINT tasks_mongo_id_key UNIQUE (mongo_id);


--
-- Name: tasks tasks_owner_id_id_key; Type: CONSTRAINT; Schema: campuscore; Owner: -
--

ALTER TABLE ONLY campuscore.tasks
    ADD CONSTRAINT tasks_owner_id_id_key UNIQUE (owner_id, id);


--
-- Name: tasks tasks_pkey; Type: CONSTRAINT; Schema: campuscore; Owner: -
--

ALTER TABLE ONLY campuscore.tasks
    ADD CONSTRAINT tasks_pkey PRIMARY KEY (id);


--
-- Name: users users_mongo_id_key; Type: CONSTRAINT; Schema: campuscore; Owner: -
--

ALTER TABLE ONLY campuscore.users
    ADD CONSTRAINT users_mongo_id_key UNIQUE (mongo_id);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: campuscore; Owner: -
--

ALTER TABLE ONLY campuscore.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: account_email; Type: INDEX; Schema: campuscore; Owner: -
--

CREATE UNIQUE INDEX account_email ON campuscore.users USING btree (lower(TRIM(BOTH FROM email)));


--
-- Name: reminders_due; Type: INDEX; Schema: campuscore; Owner: -
--

CREATE INDEX reminders_due ON campuscore.tasks USING btree (due_date) WHERE ((NOT reminder_sent) AND (status <> 'completed'::text));


--
-- Name: task_by_subject; Type: INDEX; Schema: campuscore; Owner: -
--

CREATE INDEX task_by_subject ON campuscore.tasks USING btree (owner_id, subject_id, status);


--
-- Name: attendance attendance_class_id_lecture_id_fkey; Type: FK CONSTRAINT; Schema: campuscore; Owner: -
--

ALTER TABLE ONLY campuscore.attendance
    ADD CONSTRAINT attendance_class_id_lecture_id_fkey FOREIGN KEY (class_id, lecture_id) REFERENCES campuscore.lectures(class_id, id);


--
-- Name: attendance attendance_class_id_student_id_fkey; Type: FK CONSTRAINT; Schema: campuscore; Owner: -
--

ALTER TABLE ONLY campuscore.attendance
    ADD CONSTRAINT attendance_class_id_student_id_fkey FOREIGN KEY (class_id, student_id) REFERENCES campuscore.enrollments(class_id, student_id);


--
-- Name: classes classes_college_id_faculty_id_faculty_role_fkey; Type: FK CONSTRAINT; Schema: campuscore; Owner: -
--

ALTER TABLE ONLY campuscore.classes
    ADD CONSTRAINT classes_college_id_faculty_id_faculty_role_fkey FOREIGN KEY (college_id, faculty_id, faculty_role) REFERENCES campuscore.memberships(college_id, user_id, role);


--
-- Name: classes classes_college_id_fkey; Type: FK CONSTRAINT; Schema: campuscore; Owner: -
--

ALTER TABLE ONLY campuscore.classes
    ADD CONSTRAINT classes_college_id_fkey FOREIGN KEY (college_id) REFERENCES campuscore.colleges(id);


--
-- Name: enrollments enrollments_college_id_class_id_fkey; Type: FK CONSTRAINT; Schema: campuscore; Owner: -
--

ALTER TABLE ONLY campuscore.enrollments
    ADD CONSTRAINT enrollments_college_id_class_id_fkey FOREIGN KEY (college_id, class_id) REFERENCES campuscore.classes(college_id, id);


--
-- Name: enrollments enrollments_college_id_student_id_student_role_fkey; Type: FK CONSTRAINT; Schema: campuscore; Owner: -
--

ALTER TABLE ONLY campuscore.enrollments
    ADD CONSTRAINT enrollments_college_id_student_id_student_role_fkey FOREIGN KEY (college_id, student_id, student_role) REFERENCES campuscore.memberships(college_id, user_id, role);


--
-- Name: lectures lectures_class_id_fkey; Type: FK CONSTRAINT; Schema: campuscore; Owner: -
--

ALTER TABLE ONLY campuscore.lectures
    ADD CONSTRAINT lectures_class_id_fkey FOREIGN KEY (class_id) REFERENCES campuscore.classes(id);


--
-- Name: memberships memberships_college_id_fkey; Type: FK CONSTRAINT; Schema: campuscore; Owner: -
--

ALTER TABLE ONLY campuscore.memberships
    ADD CONSTRAINT memberships_college_id_fkey FOREIGN KEY (college_id) REFERENCES campuscore.colleges(id);


--
-- Name: memberships memberships_user_id_fkey; Type: FK CONSTRAINT; Schema: campuscore; Owner: -
--

ALTER TABLE ONLY campuscore.memberships
    ADD CONSTRAINT memberships_user_id_fkey FOREIGN KEY (user_id) REFERENCES campuscore.users(id);


--
-- Name: personal_subjects personal_subjects_owner_id_fkey; Type: FK CONSTRAINT; Schema: campuscore; Owner: -
--

ALTER TABLE ONLY campuscore.personal_subjects
    ADD CONSTRAINT personal_subjects_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES campuscore.users(id);


--
-- Name: study_files study_files_owner_id_fkey; Type: FK CONSTRAINT; Schema: campuscore; Owner: -
--

ALTER TABLE ONLY campuscore.study_files
    ADD CONSTRAINT study_files_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES campuscore.users(id);


--
-- Name: task_files task_files_owner_id_file_id_fkey; Type: FK CONSTRAINT; Schema: campuscore; Owner: -
--

ALTER TABLE ONLY campuscore.task_files
    ADD CONSTRAINT task_files_owner_id_file_id_fkey FOREIGN KEY (owner_id, file_id) REFERENCES campuscore.study_files(owner_id, id) ON DELETE CASCADE;


--
-- Name: task_files task_files_owner_id_task_id_fkey; Type: FK CONSTRAINT; Schema: campuscore; Owner: -
--

ALTER TABLE ONLY campuscore.task_files
    ADD CONSTRAINT task_files_owner_id_task_id_fkey FOREIGN KEY (owner_id, task_id) REFERENCES campuscore.tasks(owner_id, id) ON DELETE CASCADE;


--
-- Name: tasks tasks_owner_id_fkey; Type: FK CONSTRAINT; Schema: campuscore; Owner: -
--

ALTER TABLE ONLY campuscore.tasks
    ADD CONSTRAINT tasks_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES campuscore.users(id);


--
-- Name: tasks tasks_owner_id_subject_id_fkey; Type: FK CONSTRAINT; Schema: campuscore; Owner: -
--

ALTER TABLE ONLY campuscore.tasks
    ADD CONSTRAINT tasks_owner_id_subject_id_fkey FOREIGN KEY (owner_id, subject_id) REFERENCES campuscore.personal_subjects(owner_id, id) ON DELETE RESTRICT;


--
-- PostgreSQL database dump complete
--
