package main

import (
	"bytes"
	"context"
	"encoding/json"
	"log"
	"net/http"
	"time"

	"drivebox/backend/internal/auth"
	"drivebox/backend/internal/config"
	"drivebox/backend/internal/db"
	"drivebox/backend/internal/storage"

	"github.com/google/uuid"
	"github.com/labstack/echo/v4"
	"github.com/labstack/echo/v4/middleware"
)

func main() {
	cfg := config.Load()

	e := echo.New()
	e.Use(middleware.Logger())
	e.Use(middleware.Recover())

	e.Use(middleware.CORSWithConfig(middleware.CORSConfig{
		AllowOrigins:     []string{cfg.FrontendOrigin},
		AllowMethods:     []string{http.MethodGet, http.MethodPost, http.MethodPatch, http.MethodDelete, http.MethodOptions},
		AllowHeaders:     []string{echo.HeaderOrigin, echo.HeaderContentType, echo.HeaderAccept, echo.HeaderAuthorization},
		AllowCredentials: true,
	}))

	var dbConn *db.DB
	if cfg.DBURL != "" {
		ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()

		conn, err := db.Connect(ctx, cfg.DBURL)
		if err != nil {
			log.Printf("db connect failed (will stay not-ready): %v", err)
		} else {
			dbConn = conn
			defer dbConn.Close()
			log.Print("db connected")
		}
	}

	var s3 *storage.S3
	if cfg.S3Endpoint != "" {
		st, err := storage.New(
			cfg.S3Endpoint,
			cfg.S3AccessKey,
			cfg.S3SecretKey,
			cfg.S3Bucket,
			cfg.S3UseSSL,
		)
		if err != nil {
			log.Printf("s3 init failed (storage disabled): %v", err)
		} else {
			s3 = st
			log.Printf("s3 ready: bucket=%s endpoint=%s", cfg.S3Bucket, cfg.S3Endpoint)
		}
	}

	e.GET("/healthz", func(c echo.Context) error {
		return c.String(http.StatusOK, "ok")
	})

	e.GET("/readyz", func(c echo.Context) error {
		if cfg.DBURL == "" {
			//TODO Change hear
			return c.String(http.StatusOK, "ready")
		}
		if dbConn == nil {
			return c.String(http.StatusServiceUnavailable, "not ready")
		}

		ctx, cancel := context.WithTimeout(c.Request().Context(), 1*time.Second)
		defer cancel()

		if err := dbConn.Pool.Ping(ctx); err != nil {
			return c.String(http.StatusServiceUnavailable, "not ready")
		}
		return c.String(http.StatusOK, "ready")
	})

	e.POST("/register", func(c echo.Context) error {
		if dbConn == nil {
			return c.String(http.StatusServiceUnavailable, "db not ready")
		}

		var req struct {
			Email    string `json:"email"`
			Password string `json:"password"`
		}

		if err := c.Bind(&req); err != nil {
			return c.String(http.StatusBadRequest, "invalid json")
		}

		if req.Email == "" || req.Password == "" {
			return c.String(http.StatusBadRequest, "email and password required")
		}

		hash, err := auth.HashPassword(req.Password)
		if err != nil {
			return c.String(http.StatusInternalServerError, "hash error")
		}

		id, err := dbConn.CreateUser(c.Request().Context(), req.Email, hash)
		if err != nil {
			return c.String(http.StatusInternalServerError, "db error")
		}

		return c.JSON(http.StatusOK, map[string]string{
			"id": id,
		})
	})

	e.POST("/login", func(c echo.Context) error {
		if dbConn == nil {
			return c.String(http.StatusServiceUnavailable, "db not ready")
		}

		var req struct {
			Email    string `json:"email"`
			Password string `json:"password"`
		}
		if err := c.Bind(&req); err != nil {
			return c.String(http.StatusBadRequest, "invalid json")
		}
		if req.Email == "" || req.Password == "" {
			return c.String(http.StatusBadRequest, "email and password required")
		}

		userID, hash, err := dbConn.GetUserByEmail(c.Request().Context(), req.Email)
		if err != nil {
			return c.String(http.StatusUnauthorized, "invalid credentials")
		}

		if err := auth.CheckPassword(req.Password, hash); err != nil {
			return c.String(http.StatusUnauthorized, "invalid credentials")
		}

		token, err := auth.CreateToken(userID, cfg.JWTSecret, 24*time.Hour)
		if err != nil {
			return c.String(http.StatusInternalServerError, "token error")
		}

		c.SetCookie(&http.Cookie{
			Name:     "session",
			Value:    token,
			Path:     "/",
			HttpOnly: true,
			SameSite: http.SameSiteLaxMode,
			// Secure: true, // HTTPS'e geçince açacağız
			MaxAge: int((24 * time.Hour).Seconds()),
		})

		return c.JSON(http.StatusOK, map[string]string{"status": "ok"})
	})

	authGroup := e.Group("", auth.Middleware(cfg.JWTSecret))

	authGroup.GET("/me", func(c echo.Context) error {
		userID := c.Get("userID").(string)

		return c.JSON(http.StatusOK, map[string]string{"user": userID})
	})

	authGroup.GET("/files", func(c echo.Context) error {
		if dbConn == nil {
			return c.String(http.StatusServiceUnavailable, "db not ready")
		}

		userID := c.Get("userID").(string)

		files, err := dbConn.ListFilesByOwner(c.Request().Context(), userID, 100, 0)
		if err != nil {
			return c.String(http.StatusInternalServerError, "db error")
		}

		return c.JSON(http.StatusOK, files)
	})

	authGroup.GET("/files/:id/download-url", func(c echo.Context) error {
		if s3 == nil {
			return c.String(http.StatusServiceUnavailable, "storage not ready")
		}
		if dbConn == nil {
			return c.String(http.StatusServiceUnavailable, "db not ready")
		}

		userID := c.Get("userID").(string)
		fileID := c.Param("id")

		f, err := dbConn.GetFileByIDAndOwner(c.Request().Context(), fileID, userID)
		if err != nil {
			return c.String(http.StatusNotFound, "not found")
		}

		u, err := s3.PresignGet(c.Request().Context(), f.StorageKey, 10*time.Minute, f.Filename, f.ContentType)
		if err != nil {
			return c.String(http.StatusInternalServerError, "presign error")
		}

		return c.JSON(http.StatusOK, map[string]string{
			"download_url": u.String(),
		})
	})

	authGroup.DELETE("/files/:id", func(c echo.Context) error {
		if dbConn == nil {
			return c.String(http.StatusServiceUnavailable, "db not ready")
		}
		if s3 == nil {
			return c.String(http.StatusServiceUnavailable, "storage not ready")
		}

		userID := c.Get("userID").(string)
		fileID := c.Param("id")

		f, err := dbConn.GetFileByIDAndOwner(c.Request().Context(), fileID, userID)
		if err != nil {
			return c.String(http.StatusNotFound, "not found")
		}

		// 1) storage sil
		if err := s3.DeleteObject(c.Request().Context(), f.StorageKey); err != nil {
			// burada 500 dönmek doğru; çünkü DB silersek orphan olur.
			return c.String(http.StatusInternalServerError, "storage delete failed")
		}

		// 2) DB kaydını sil
		if err := dbConn.DeleteFileByIDAndOwner(c.Request().Context(), fileID, userID); err != nil {
			return c.String(http.StatusInternalServerError, "db delete failed")
		}

		return c.NoContent(http.StatusNoContent)
	})

	authGroup.PATCH("/files/:id", func(c echo.Context) error {
		if dbConn == nil {
			return c.String(http.StatusServiceUnavailable, "db not ready")
		}

		userID := c.Get("userID").(string)
		fileID := c.Param("id")

		var req struct {
			Filename string `json:"filename"`
		}
		if err := c.Bind(&req); err != nil {
			return c.String(http.StatusBadRequest, "invalid json")
		}
		if req.Filename == "" {
			return c.String(http.StatusBadRequest, "filename required")
		}

		// ownership check implicit
		if err := dbConn.RenameFileByIDAndOwner(c.Request().Context(), fileID, userID, req.Filename); err != nil {
			return c.String(http.StatusInternalServerError, "db update failed")
		}

		return c.JSON(http.StatusOK, map[string]string{"status": "ok"})
	})

	authGroup.POST("/files/init-upload", func(c echo.Context) error {
		if dbConn == nil {
			return c.String(http.StatusServiceUnavailable, "db not ready")
		}
		if s3 == nil {
			return c.String(http.StatusServiceUnavailable, "storage not ready")
		}

		userID := c.Get("userID").(string)

		var req struct {
			Filename    string `json:"filename"`
			ContentType string `json:"content_type"`
		}
		if err := c.Bind(&req); err != nil {
			return c.String(http.StatusBadRequest, "invalid json")
		}
		if req.Filename == "" {
			return c.String(http.StatusBadRequest, "filename required")
		}
		if req.ContentType == "" {
			req.ContentType = "application/octet-stream"
		}

		storageKey := userID + "/" + uuid.NewString() + "/" + req.Filename

		fileID, err := dbConn.CreatePendingFile(c.Request().Context(), userID, req.Filename, req.ContentType, storageKey)
		if err != nil {
			return c.String(http.StatusInternalServerError, "db error")
		}

		u, err := s3.PresignPut(c.Request().Context(), storageKey, 10*time.Minute, req.ContentType)
		if err != nil {
			return c.String(http.StatusInternalServerError, "presign error")
		}

		resp := map[string]string{
			"file_id":     fileID,
			"upload_url":  u.String(),
			"storage_key": storageKey,
		}

		buf := new(bytes.Buffer)
		enc := json.NewEncoder(buf)
		enc.SetEscapeHTML(false)
		if err := enc.Encode(resp); err != nil {
			return c.String(http.StatusInternalServerError, "encode error")
		}
		return c.Blob(http.StatusOK, "application/json", buf.Bytes())
	})

	authGroup.POST("/files/:id/complete", func(c echo.Context) error {
		if dbConn == nil {
			return c.String(http.StatusServiceUnavailable, "db not ready")
		}
		if s3 == nil {
			return c.String(http.StatusServiceUnavailable, "storage not ready")
		}

		userID := c.Get("userID").(string)
		fileID := c.Param("id")

		// DB’den storage_key çek (owner check ile)
		storageKey, err := dbConn.GetFileStorageKeyByIDAndOwner(c.Request().Context(), fileID, userID)
		if err != nil {
			return c.String(http.StatusNotFound, "not found")
		}

		// MinIO’da var mı, size ne?
		info, err := s3.StatObject(c.Request().Context(), storageKey)
		if err != nil {
			// upload gerçekleşmemiş / yanlış key / süre geçti
			return c.String(http.StatusConflict, "upload not found")
		}

		if err := dbConn.CompleteFile(c.Request().Context(), fileID, userID, info.Size); err != nil {
			return c.String(http.StatusInternalServerError, "db error")
		}

		return c.JSON(http.StatusOK, map[string]string{"status": "ready"})
	})

	authGroup.POST("/logout", func(c echo.Context) error {
		c.SetCookie(&http.Cookie{
			Name:     "session",
			Value:    "",
			Path:     "/",
			HttpOnly: true,
			SameSite: http.SameSiteLaxMode,
			MaxAge:   -1,
		})

		return c.JSON(http.StatusOK, map[string]string{"status": "logged_out"})
	})

	log.Printf("api listening on %s", cfg.HTTPAddr)

	if err := e.Start(cfg.HTTPAddr); err != nil {
		log.Fatal(err)
	}
}
