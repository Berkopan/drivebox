package db

import (
	"context"
	"time"
)

type File struct {
	ID          string    `json:"id"`
	OwnerID     string    `json:"owner_id"`
	Filename    string    `json:"filename"`
	ContentType string    `json:"content_type"`
	SizeBytes   int64     `json:"size_bytes"`
	StorageKey  string    `json:"storage_key"`
	CreatedAt   time.Time `json:"created_at"`
}

func (d *DB) CreateFile(ctx context.Context, ownerID, filename, contentType string, sizeBytes int64, storageKey string) (string, error) {
	var id string
	err := d.Pool.QueryRow(ctx,
		`INSERT INTO files (owner_id, filename, content_type, size_bytes, storage_key)
		 VALUES ($1, $2, $3, $4, $5)
		 RETURNING id`,
		ownerID, filename, contentType, sizeBytes, storageKey,
	).Scan(&id)
	return id, err
}

func (d *DB) ListFilesByOwner(ctx context.Context, ownerID string, limit, offset int) ([]File, error) {
	rows, err := d.Pool.Query(ctx,
		`SELECT id, owner_id, filename, content_type, size_bytes, storage_key, created_at
		 FROM files
		 WHERE owner_id = $1 AND status = 'ready'
		 ORDER BY created_at DESC
		 LIMIT $2 OFFSET $3`,
		ownerID, limit, offset,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	out := make([]File, 0, limit)
	for rows.Next() {
		var f File
		if err := rows.Scan(&f.ID, &f.OwnerID, &f.Filename, &f.ContentType, &f.SizeBytes, &f.StorageKey, &f.CreatedAt); err != nil {
			return nil, err
		}
		out = append(out, f)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	return out, nil
}

func (d *DB) GetFileStorageKeyByIDAndOwner(ctx context.Context, fileID, ownerID string) (string, error) {
	var storageKey string
	err := d.Pool.QueryRow(ctx,
		`SELECT storage_key
		 FROM files
		 WHERE id = $1 AND owner_id = $2`,
		fileID, ownerID,
	).Scan(&storageKey)
	return storageKey, err
}

func (d *DB) GetFileByIDAndOwner(ctx context.Context, fileID, ownerID string) (File, error) {
	var f File
	err := d.Pool.QueryRow(ctx,
		`SELECT id, owner_id, filename, content_type, size_bytes, storage_key, created_at
		 FROM files
		 WHERE id = $1 AND owner_id = $2`,
		fileID, ownerID,
	).Scan(&f.ID, &f.OwnerID, &f.Filename, &f.ContentType, &f.SizeBytes, &f.StorageKey, &f.CreatedAt)
	return f, err
}

func (d *DB) DeleteFileByIDAndOwner(ctx context.Context, fileID, ownerID string) error {
	_, err := d.Pool.Exec(ctx,
		`DELETE FROM files WHERE id = $1 AND owner_id = $2`,
		fileID, ownerID,
	)
	return err
}

func (d *DB) RenameFileByIDAndOwner(ctx context.Context, fileID, ownerID, newName string) error {
	_, err := d.Pool.Exec(ctx,
		`UPDATE files SET filename = $3 WHERE id = $1 AND owner_id = $2`,
		fileID, ownerID, newName,
	)
	return err
}

func (d *DB) CreatePendingFile(ctx context.Context, ownerID, filename, contentType, storageKey string) (string, error) {
	var id string
	err := d.Pool.QueryRow(ctx,
		`INSERT INTO files (owner_id, filename, content_type, size_bytes, storage_key, status)
		 VALUES ($1, $2, $3, 0, $4, 'pending')
		 RETURNING id`,
		ownerID, filename, contentType, storageKey,
	).Scan(&id)
	return id, err
}

func (d *DB) CompleteFile(ctx context.Context, fileID, ownerID string, sizeBytes int64) error {
	_, err := d.Pool.Exec(ctx,
		`UPDATE files
		 SET size_bytes = $3, status = 'ready'
		 WHERE id = $1 AND owner_id = $2 AND status = 'pending'`,
		fileID, ownerID, sizeBytes,
	)
	return err
}
