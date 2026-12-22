CREATE TABLE campuscore.exams (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), class_id uuid NOT NULL REFERENCES campuscore.classes(id),
 title text NOT NULL, kind text NOT NULL CHECK(kind IN ('internal','semester')),
 starts_at timestamptz NOT NULL, ends_at timestamptz NOT NULL CHECK(ends_at>starts_at),
 max_marks integer NOT NULL CHECK(max_marks>0), pass_marks integer NOT NULL CHECK(pass_marks BETWEEN 1 AND max_marks),
 published_at timestamptz, UNIQUE(id,class_id), UNIQUE(class_id,title,kind)
);
CREATE TABLE campuscore.exam_marks (
 exam_id uuid NOT NULL, class_id uuid NOT NULL, student_id uuid NOT NULL,
 marks integer NOT NULL CHECK(marks>=0), PRIMARY KEY(exam_id,student_id),
 FOREIGN KEY(exam_id,class_id) REFERENCES campuscore.exams(id,class_id),
 FOREIGN KEY(class_id,student_id) REFERENCES campuscore.enrollments(class_id,student_id)
);
