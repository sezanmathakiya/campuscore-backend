ALTER TABLE campuscore.exam_marks ADD COLUMN absent boolean NOT NULL DEFAULT false;
ALTER TABLE campuscore.exam_marks ADD CONSTRAINT absent_zero_marks CHECK (NOT absent OR marks=0);
CREATE TABLE campuscore.exam_mark_corrections (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), exam_id uuid NOT NULL, student_id uuid NOT NULL,
 actor_id uuid NOT NULL REFERENCES campuscore.users(id), old_marks integer NOT NULL, new_marks integer NOT NULL,
 old_absent boolean NOT NULL, new_absent boolean NOT NULL, reason text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY(exam_id,student_id) REFERENCES campuscore.exam_marks(exam_id,student_id),
 CHECK(old_marks>=0 AND new_marks>=0), CHECK(NOT old_absent OR old_marks=0), CHECK(NOT new_absent OR new_marks=0)
);
CREATE INDEX exam_correction_scope ON campuscore.exam_mark_corrections(exam_id,student_id);
