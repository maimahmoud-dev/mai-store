# Security notes

- The admin area lives at `/admin` and needs an email + password to get in. Nothing about the
  credentials is printed on the login screen or shipped in the browser bundle.
- The first account is seeded from the `ADMIN_EMAIL` and `ADMIN_PASSWORD` environment variables.
  Set `ADMIN_PASSWORD` on the host, otherwise a fresh database falls back to a development default.
- The seeded account is the store owner: only it can add users, deactivate them or delete them.
- Every user can change their own password from `/admin/password`.
- Passwords are hashed with scrypt and a per-user salt. A password is never returned by the API.
- Deactivated accounts keep their history but cannot sign in.
- Admin sessions are signed tokens (HMAC-SHA256) valid for 12 hours. Set `AUTH_SECRET` on the host.
- `GET /api/analytics/export` is read-only and needs the `x-analytics-key` header matching
  `ANALYTICS_KEY`; it is used by the sales analytics dashboard.

(c) 2026 Mai Mahmoud Kamal Muhammed. All rights reserved.
