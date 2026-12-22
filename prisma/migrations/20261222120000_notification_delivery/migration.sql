ALTER TABLE campuscore.notifications DROP CONSTRAINT notifications_kind_check;
ALTER TABLE campuscore.notifications ADD CONSTRAINT notifications_kind_check CHECK(kind IN ('notice','request','attendance','assignment','exam','result'));
ALTER TABLE campuscore.notifications ADD COLUMN event_key text UNIQUE, ADD COLUMN email_attempts integer NOT NULL DEFAULT 0, ADD COLUMN email_sent_at timestamptz, ADD COLUMN email_retry_at timestamptz NOT NULL DEFAULT now();
-- Do not send historical notices when enabling the worker.
UPDATE campuscore.notifications SET email_attempts=5;
CREATE INDEX notifications_delivery ON campuscore.notifications(email_retry_at) WHERE email_sent_at IS NULL AND email_attempts<5;
