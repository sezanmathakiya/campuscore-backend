CREATE TABLE campuscore.notifications (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), college_id uuid NOT NULL, user_id uuid NOT NULL, role text NOT NULL,
 title text NOT NULL, body text NOT NULL, kind text NOT NULL CHECK(kind IN ('notice','request')), read_at timestamptz, created_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY(college_id,user_id,role) REFERENCES campuscore.memberships(college_id,user_id,role)
);
CREATE INDEX notifications_inbox ON campuscore.notifications(college_id,user_id,created_at);
