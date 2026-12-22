ALTER TABLE campuscore.classes ADD COLUMN division_id uuid, ADD COLUMN academic_subject_id uuid;
ALTER TABLE campuscore.classes ADD FOREIGN KEY(college_id,division_id) REFERENCES campuscore.divisions(college_id,id), ADD FOREIGN KEY(college_id,academic_subject_id) REFERENCES campuscore.academic_subjects(college_id,id);
ALTER TABLE campuscore.classes ADD CHECK ((division_id IS NULL) = (academic_subject_id IS NULL));
ALTER TABLE campuscore.classes ADD UNIQUE(college_id,division_id,academic_subject_id);
