# Drivebox

Drivebox is a full-stack file storage system built with a Go API and a React/Vite frontend. It demonstrates a backend-driven architecture where file metadata is managed in PostgreSQL while file content is stored in S3-compatible object storage (MinIO), using pre-signed URLs for efficient direct browser uploads.

The local development setup keeps infrastructure in Docker while running the application code directly on the host machine.

## Features

- Email/password registration and login
- Cookie-based session auth with JWT-backed sessions
- Direct browser-to-object-storage uploads via pre-signed MinIO URLs
- File listing, download, rename, and delete actions
- PostgreSQL-backed metadata storage
- Docker Compose setup for local infrastructure dependencies

## Tech Stack

- Backend: Go, Echo, pgx, bcrypt, JWT
- Frontend: React, TypeScript, Vite, Tailwind CSS
- Database: PostgreSQL
- Object storage: MinIO (S3-compatible)
- Local infrastructure: Docker Compose for PostgreSQL and MinIO

## Architecture Overview

- `frontend/`: React SPA for authentication and file management
- `backend/`: Go API for auth, file metadata, and pre-signed storage URLs
- PostgreSQL stores users and file metadata
- MinIO stores uploaded file objects
- The browser uploads files directly to MinIO using pre-signed URLs returned by the backend

## Prerequisites

- Docker and Docker Compose
- Go 1.25+
- Node.js and npm

PostgreSQL and MinIO must be running and accessible for the application to work. In local development they run with Docker Compose, while the backend and frontend run directly on the host.

## Environment Variables

Copy the example file before starting the app:

```bash
cp .env.example .env
```

The root `.env` file is used by:

- `docker compose`
- the backend when started locally from `backend/`
- the frontend Vite app

Important variables:

- `FRONTEND_ORIGIN`: allowed browser origin for backend CORS
- `DB_URL`: optional direct PostgreSQL connection string; leave it empty for the default Docker Compose local setup
- `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`: used when `DB_URL` is not set
- `S3_ENDPOINT`: MinIO endpoint used by the backend for storage access and presigned URLs
- `S3_ACCESS_KEY`, `S3_SECRET_KEY`, `S3_BUCKET`, `S3_USE_SSL`: storage credentials and bucket settings
- `VITE_API_BASE`: frontend API base URL

## Running Infrastructure

Start PostgreSQL, MinIO, and the one-shot MinIO bucket initializer:

```bash
docker compose up -d
```

This starts:

- PostgreSQL on `localhost:5432`
- MinIO API on `http://localhost:9000`
- MinIO Console on `http://localhost:9001`
- a one-shot `minio-init` helper that creates the bucket defined by `S3_BUCKET`

On a fresh PostgreSQL volume, the SQL files in `backend/migrations/` are applied automatically during database initialization. If you need to recreate the local database from scratch:

```bash
docker compose down -v
docker compose up -d
```

## Running Backend Locally

Start the API from the host machine:

```bash
cd backend
go run ./cmd/api
```

The backend listens on `http://localhost:8080` by default.

## Running Frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

The frontend will be available at [http://localhost:5173](http://localhost:5173).

## API Overview

Main routes exposed by the backend:

- `GET /healthz`
- `GET /readyz`
- `POST /register`
- `POST /login`
- `GET /me`
- `GET /files`
- `POST /files/init-upload`
- `POST /files/:id/complete`
- `GET /files/:id/download-url`
- `PATCH /files/:id`
- `DELETE /files/:id`
- `POST /logout`

## Notes for Local Development

- The backend uses `FRONTEND_ORIGIN` for CORS and the frontend uses `VITE_API_BASE` for API requests.
- PostgreSQL schema initialization runs automatically only when the Postgres data volume is first created.
- MinIO bucket creation is automatic through the `minio-init` Compose service.
- MinIO API: `http://localhost:9000`
- MinIO Console: `http://localhost:9001`

## Future Improvements

- Add automated tests for the backend handlers and storage flow
- Add a dedicated migration command or container for repeatable schema updates
- Add CI checks for Go formatting, frontend linting, and production builds
