ALTER TABLE files ADD COLUMN status TEXT NOT NULL DEFAULT 'ready';

CREATE INDEX IF NOT EXISTS idx_files_owner_status_created ON files(owner_id, status, created_at DESC);