ALTER TABLE campuscore.users ADD COLUMN active boolean NOT NULL DEFAULT false;
ALTER TABLE campuscore.users ADD COLUMN token_version integer NOT NULL DEFAULT 0;
CREATE TABLE campuscore.account_audit (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 actor_id uuid NOT NULL REFERENCES campuscore.users(id),
 target_id uuid NOT NULL REFERENCES campuscore.users(id),
 action text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX account_audit_target_idx ON campuscore.account_audit(target_id, created_at);
