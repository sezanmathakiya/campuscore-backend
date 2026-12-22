ALTER TABLE campuscore.users ADD CONSTRAINT users_token_version_nonnegative CHECK (token_version >= 0);
ALTER TABLE campuscore.notifications ADD CONSTRAINT notifications_email_attempts_range CHECK (email_attempts BETWEEN 0 AND 5);
