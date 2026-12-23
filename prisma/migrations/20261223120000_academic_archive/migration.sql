ALTER TABLE campuscore.academic_years ADD COLUMN archived_at timestamptz;
ALTER TABLE campuscore.classes ADD COLUMN archived_at timestamptz;
CREATE INDEX account_audit_college_time_idx ON campuscore.account_audit(college_id,created_at,id);
CREATE FUNCTION campuscore.assert_year_open(y uuid) RETURNS void LANGUAGE plpgsql AS $$
DECLARE a timestamptz;
BEGIN SELECT archived_at INTO a FROM campuscore.academic_years WHERE id=y FOR SHARE;
IF a IS NOT NULL THEN RAISE EXCEPTION 'Academic year archived' USING ERRCODE='23503'; END IF; END $$;
CREATE FUNCTION campuscore.assert_division_open(d uuid) RETURNS void LANGUAGE plpgsql AS $$
BEGIN PERFORM campuscore.assert_year_open(s.year_id) FROM campuscore.divisions v JOIN campuscore.semesters s ON s.id=v.semester_id WHERE v.id=d; END $$;
CREATE FUNCTION campuscore.assert_class_open(c uuid) RETURNS void LANGUAGE plpgsql AS $$
DECLARE a timestamptz; d uuid;
BEGIN SELECT archived_at,division_id INTO a,d FROM campuscore.classes WHERE id=c FOR SHARE;
IF a IS NOT NULL THEN RAISE EXCEPTION 'Class archived' USING ERRCODE='23503'; END IF;
PERFORM campuscore.assert_division_open(d); END $$;
CREATE FUNCTION campuscore.guard_academic_insert() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
CASE TG_TABLE_NAME
WHEN 'semesters' THEN PERFORM campuscore.assert_year_open(NEW.year_id);
WHEN 'divisions', 'academic_subjects' THEN PERFORM campuscore.assert_year_open(s.year_id) FROM campuscore.semesters s WHERE s.id=NEW.semester_id;
WHEN 'classes', 'student_profiles' THEN PERFORM campuscore.assert_division_open(NEW.division_id);
ELSE PERFORM campuscore.assert_class_open(NEW.class_id);
END CASE; RETURN NEW; END $$;
CREATE TRIGGER archive_guard BEFORE INSERT ON campuscore.semesters FOR EACH ROW EXECUTE FUNCTION campuscore.guard_academic_insert();
CREATE TRIGGER archive_guard BEFORE INSERT ON campuscore.divisions FOR EACH ROW EXECUTE FUNCTION campuscore.guard_academic_insert();
CREATE TRIGGER archive_guard BEFORE INSERT ON campuscore.academic_subjects FOR EACH ROW EXECUTE FUNCTION campuscore.guard_academic_insert();
CREATE TRIGGER archive_guard BEFORE INSERT ON campuscore.classes FOR EACH ROW EXECUTE FUNCTION campuscore.guard_academic_insert();
CREATE TRIGGER archive_guard BEFORE INSERT ON campuscore.student_profiles FOR EACH ROW EXECUTE FUNCTION campuscore.guard_academic_insert();
CREATE TRIGGER archive_guard BEFORE INSERT ON campuscore.enrollments FOR EACH ROW EXECUTE FUNCTION campuscore.guard_academic_insert();
CREATE TRIGGER archive_guard BEFORE INSERT ON campuscore.lectures FOR EACH ROW EXECUTE FUNCTION campuscore.guard_academic_insert();
CREATE TRIGGER archive_guard BEFORE INSERT ON campuscore.assignments FOR EACH ROW EXECUTE FUNCTION campuscore.guard_academic_insert();
CREATE TRIGGER archive_guard BEFORE INSERT ON campuscore.exams FOR EACH ROW EXECUTE FUNCTION campuscore.guard_academic_insert();
CREATE TRIGGER archive_guard BEFORE INSERT ON campuscore.study_materials FOR EACH ROW EXECUTE FUNCTION campuscore.guard_academic_insert();
CREATE TRIGGER archive_guard BEFORE INSERT ON campuscore.submissions FOR EACH ROW EXECUTE FUNCTION campuscore.guard_academic_insert();
CREATE TRIGGER archive_guard BEFORE INSERT ON campuscore.attendance FOR EACH ROW EXECUTE FUNCTION campuscore.guard_academic_insert();
CREATE TRIGGER archive_reschedule_guard BEFORE UPDATE OF starts_at,ends_at,class_id ON campuscore.lectures FOR EACH ROW EXECUTE FUNCTION campuscore.guard_academic_insert();
