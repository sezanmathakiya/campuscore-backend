ALTER TABLE campuscore.assignments ADD COLUMN archived_at timestamptz;
CREATE FUNCTION campuscore.guard_assignment_submission() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE a timestamptz;
BEGIN
 SELECT archived_at INTO a FROM campuscore.assignments WHERE id=NEW.assignment_id FOR SHARE;
 IF a IS NOT NULL THEN RAISE EXCEPTION 'Assignment archived' USING ERRCODE='23503'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER assignment_archive_guard BEFORE INSERT ON campuscore.submissions FOR EACH ROW EXECUTE FUNCTION campuscore.guard_assignment_submission();
CREATE FUNCTION campuscore.guard_assignment_delete() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF OLD.archived_at IS NULL THEN RAISE EXCEPTION 'Archive assignment before deletion' USING ERRCODE='23503'; END IF;
 RETURN OLD;
END $$;
CREATE TRIGGER assignment_delete_guard BEFORE DELETE ON campuscore.assignments FOR EACH ROW EXECUTE FUNCTION campuscore.guard_assignment_delete();
