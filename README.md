# Admin Site Created With React + TypeScript + Vite

This site was originally created for my fiance to be able to view who had registered for our wedding.

## Signing in

This app has no login page of its own. Sign-in lives at
[login.cadegray.dev](https://github.com/cade-gray/login-site), shared with every
other app under `cadegray.dev`.

```
1. You open https://admin.cadegray.dev/jokes
2. This app calls GET /me on admin-site-api and gets 401
3. It sends you to login.cadegray.dev/?redirect_uri=https://admin.cadegray.dev/jokes
4. You sign in there; the API sets the cg_session cookie on .cadegray.dev
5. You land back on /jokes, and GET /me now returns your username
```

The session is a cookie, not a token in `sessionStorage`. It is `HttpOnly`, so
this app never sees it — the browser just attaches it to every request made with
`credentials: "include"`. Nothing here can leak a credential it cannot read.

Because the cookie travels on its own, requests that change state also echo the
readable `cg_csrf` cookie in an `X-CSRF-Token` header. `src/lib/api.ts` handles
that, and handles a 401 in one place by sending you back to sign in, so no call
site deals with sessions itself.

Logging out ends the session **everywhere** under `cadegray.dev`, not just here.

## Configuration

Build-time and **public** — anything in a Vite bundle is readable by every
visitor, so none of it is a secret. See `.env.example`.

| Variable | Purpose |
| --- | --- |
| `VITE_API_URL` | Base URL of admin-site-api |
| `VITE_JOKEDLE_API_URL` | Base URL of jokedle-api |
| `VITE_LOGIN_URL` | Where to send visitors to sign in |

In CI these come from repo **variables**, passed as Docker build args.

Each API this app calls must list `https://admin.cadegray.dev` in its
`CORS_ORIGINS` and accept cookie sessions, and the login page must list this
origin in its `VITE_ALLOWED_REDIRECTS`.

## Local development

```sh
npm ci
cp .env.example .env.local   # then point it at your local API and login page
npm run dev
npm run lint
npm run build
```

For cookies to work over plain HTTP locally, run admin-site-api with
`COOKIE_SECURE=false`, leave `COOKIE_DOMAIN` empty, and add your dev origin to
its `CORS_ORIGINS`.

## Deployment

| | |
| --- | --- |
| Domain | `admin.cadegray.dev` |
| Host port | `3003` → container `80` |
| Image | `ghcr.io/cade-gray/admin-site` |
| Droplet folder | `/srv/admin-site` |

**Repo variables:** `VITE_API_URL`, `VITE_JOKEDLE_API_URL`, `VITE_LOGIN_URL`.
Set them before the next deploy, or the build bakes in empty URLs and sign-in
will not work.

## Future pages for this site:

-
