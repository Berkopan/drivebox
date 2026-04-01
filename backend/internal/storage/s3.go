package storage

import (
	"context"
	"fmt"
	"net/url"
	"strings"
	"time"

	"github.com/minio/minio-go/v7"
	"github.com/minio/minio-go/v7/pkg/credentials"
)

type S3 struct {
	Client *minio.Client
	Bucket string
}

func New(endpoint, accessKey, secretKey, bucket string, useSSL bool) (*S3, error) {
	c, err := minio.New(endpoint, &minio.Options{
		Creds:  credentials.NewStaticV4(accessKey, secretKey, ""),
		Secure: useSSL,
	})
	if err != nil {
		return nil, err
	}

	return &S3{Client: c, Bucket: bucket}, nil
}

func (s *S3) PresignPut(ctx context.Context, objectKey string, expiry time.Duration, contentType string) (*url.URL, error) {
	reqParams := make(url.Values)
	if contentType != "" {
		reqParams.Set("Content-Type", contentType)
	}
	return s.Client.PresignedPutObject(ctx, s.Bucket, objectKey, expiry)
}

func (s *S3) PresignGet(ctx context.Context, objectKey string, expiry time.Duration, filename string, contentType string) (*url.URL, error) {
	reqParams := make(url.Values)

	// Force download instead of inline open (pdf/txt/etc.)
	if filename != "" {
		reqParams.Set(
			"response-content-disposition",
			fmt.Sprintf("attachment; filename=%q", filename),
		)
	}

	// Help browsers interpret text correctly (also useful for correct headers)
	if contentType != "" {
		if strings.HasPrefix(contentType, "text/") && !strings.Contains(contentType, "charset=") {
			contentType = contentType + "; charset=utf-8"
		}
		reqParams.Set("response-content-type", contentType)
	}

	return s.Client.PresignedGetObject(ctx, s.Bucket, objectKey, expiry, reqParams)
}

func (s *S3) DeleteObject(ctx context.Context, objectKey string) error {
	return s.Client.RemoveObject(ctx, s.Bucket, objectKey, minio.RemoveObjectOptions{})
}

func (s *S3) StatObject(ctx context.Context, objectKey string) (minio.ObjectInfo, error) {
	return s.Client.StatObject(ctx, s.Bucket, objectKey, minio.StatObjectOptions{})
}
