package auth

import (
	"net/http"

	"github.com/labstack/echo/v4"
)

func Middleware(secret string) echo.MiddlewareFunc {
	return func(next echo.HandlerFunc) echo.HandlerFunc {
		return func(c echo.Context) error {

			cookie, err := c.Cookie("session")
			if err != nil {
				return c.String(http.StatusUnauthorized, "missing session")
			}

			claims, err := ParseToken(cookie.Value, secret)
			if err != nil {
				return c.String(http.StatusUnauthorized, "invalid session")
			}

			c.Set("userID", claims.UserID)

			return next(c)
		}
	}
}
