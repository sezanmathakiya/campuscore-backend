ALTER TABLE campuscore.submissions ADD COLUMN file_id uuid;
ALTER TABLE campuscore.submissions ADD CONSTRAINT submissions_owned_file_fk FOREIGN KEY (student_id,file_id) REFERENCES campuscore.study_files(owner_id,id) ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE campuscore.submissions ADD CONSTRAINT submissions_content_check CHECK (length(btrim(answer)) > 0 OR file_id IS NOT NULL);
CREATE INDEX submissions_owned_file_idx ON campuscore.submissions(student_id,file_id);
