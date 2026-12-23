CREATE INDEX assignments_active_class_due_idx ON campuscore.assignments(class_id,due_at) WHERE archived_at IS NULL;
CREATE INDEX submissions_assignment_marks_idx ON campuscore.submissions(assignment_id,marks);
