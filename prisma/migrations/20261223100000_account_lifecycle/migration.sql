ALTER TABLE campuscore.users ADD COLUMN archived_at timestamptz;
ALTER TABLE campuscore.users ADD CONSTRAINT users_archive_inactive CHECK (archived_at IS NULL OR NOT active);
ALTER TABLE campuscore.account_audit ADD COLUMN college_id uuid;
UPDATE campuscore.account_audit a SET college_id=(SELECT m.college_id FROM campuscore.memberships m WHERE m.user_id=a.actor_id LIMIT 1) WHERE (SELECT count(*) FROM campuscore.memberships m WHERE m.user_id=a.actor_id)=1;
ALTER TABLE campuscore.account_audit DROP CONSTRAINT account_audit_actor_id_fkey, DROP CONSTRAINT account_audit_target_id_fkey;
CREATE FUNCTION campuscore.audit_college_snapshot() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
 NEW.college_id := (SELECT m.college_id FROM campuscore.memberships m WHERE m.user_id=NEW.actor_id AND (SELECT count(*) FROM campuscore.memberships x WHERE x.user_id=NEW.actor_id)=1);
 RETURN NEW; END $$;
CREATE TRIGGER account_audit_snapshot BEFORE INSERT ON campuscore.account_audit FOR EACH ROW EXECUTE FUNCTION campuscore.audit_college_snapshot();
