ALTER TABLE campuscore.academic_requests ADD COLUMN file_id uuid;
ALTER TABLE campuscore.academic_requests ADD CONSTRAINT academic_requests_owned_file_fk FOREIGN KEY (user_id,file_id) REFERENCES campuscore.study_files(owner_id,id) ON DELETE NO ACTION ON UPDATE NO ACTION;
CREATE INDEX academic_requests_owned_file_idx ON campuscore.academic_requests(user_id,file_id);
