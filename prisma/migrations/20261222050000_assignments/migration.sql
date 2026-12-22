CREATE TABLE campuscore.assignments (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), class_id uuid NOT NULL REFERENCES campuscore.classes(id),
 title text NOT NULL, description text NOT NULL, due_at timestamptz NOT NULL, max_marks integer NOT NULL CHECK(max_marks>0), UNIQUE(id,class_id)
);
CREATE TABLE campuscore.submissions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), assignment_id uuid NOT NULL, class_id uuid NOT NULL, student_id uuid NOT NULL,
 answer text NOT NULL, submitted_at timestamptz NOT NULL DEFAULT now(), marks integer CHECK(marks>=0), feedback text,
 UNIQUE(assignment_id,student_id), FOREIGN KEY(assignment_id,class_id) REFERENCES campuscore.assignments(id,class_id),
 FOREIGN KEY(class_id,student_id) REFERENCES campuscore.enrollments(class_id,student_id)
);
CREATE TABLE campuscore.study_materials (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), class_id uuid NOT NULL REFERENCES campuscore.classes(id), title text NOT NULL,
 owner_id uuid NOT NULL, file_id uuid NOT NULL, FOREIGN KEY(owner_id,file_id) REFERENCES campuscore.study_files(owner_id,id), UNIQUE(class_id,file_id)
);
