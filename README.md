# Admin Site Created With React + TypeScript + Vite

This site was originally created for my fiance to be able to view who had registered for our wedding.

## Future pages for this site:

-

## Signing in

Signing in happens at [login.cadegray.dev](https://github.com/cade-gray/login-site)
(password or Google), not on this site. `src/lib/auth.ts` sends a signed-out
visitor there with a PKCE code challenge, trades the code that comes back for a
bearer token at admin-site-api's `POST /token`, and stores it in
`sessionStorage["cg-admin-token"]` as `{ user, token }`. Every page sends it to
admin-api and jokedle-api as `Authorization: Bearer` plus `X-User`.

Only admin accounts (`is_admin` from `GET /me`) see the panel; anyone else gets
"This account isn't an admin". The APIs enforce the same flag. Logging out ends
both this tab's token and the shared login.cadegray.dev session.

For this to work, admin-site-api's `CODE_REDIRECT_ORIGINS` must include
`https://admin.cadegray.dev`, and login-site's `VITE_ALLOWED_REDIRECTS` must too
(it already does). `VITE_LOGIN_URL` and `VITE_AUTH_API_URL` override the
production URLs for local testing.
