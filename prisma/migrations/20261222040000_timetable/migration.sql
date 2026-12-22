CREATE TABLE campuscore.classrooms (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 college_id uuid NOT NULL REFERENCES campuscore.colleges(id),
 code text NOT NULL,
 capacity integer NOT NULL CHECK (capacity > 0),
 UNIQUE(college_id,code)
);
ALTER TABLE campuscore.lectures ADD COLUMN classroom_id uuid REFERENCES campuscore.classrooms(id);
