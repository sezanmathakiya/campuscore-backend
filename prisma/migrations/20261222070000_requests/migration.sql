CREATE TABLE campuscore.academic_requests (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), college_id uuid NOT NULL, user_id uuid NOT NULL, role text NOT NULL CHECK(role IN ('student','faculty')),
 kind text NOT NULL CHECK(kind IN ('leave','medical_leave','bonafide','certificate')), reason text NOT NULL,
 from_date date, to_date date, status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected','cancelled')),
 remarks text, reviewer_id uuid REFERENCES campuscore.users(id), decided_at timestamptz, created_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY(college_id,user_id,role) REFERENCES campuscore.memberships(college_id,user_id,role),
 CHECK ((kind IN ('leave','medical_leave') AND from_date IS NOT NULL AND to_date IS NOT NULL AND to_date>=from_date) OR (kind IN ('bonafide','certificate') AND from_date IS NULL AND to_date IS NULL)),
 CHECK ((status IN ('approved','rejected') AND reviewer_id IS NOT NULL AND decided_at IS NOT NULL AND remarks IS NOT NULL) OR (status IN ('pending','cancelled') AND reviewer_id IS NULL AND decided_at IS NULL AND remarks IS NULL))
);
CREATE INDEX academic_requests_scope ON campuscore.academic_requests(college_id,user_id,status);
