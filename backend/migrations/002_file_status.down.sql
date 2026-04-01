DROP INDEX IF EXISTS idx_files_owner_status_created;
ALTER TABLE files DROP COLUMN IF EXISTS status;