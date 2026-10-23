/*
 * Calls to the APIs behind this panel.
 *
 * Signing in happens at login.cadegray.dev, which leaves the browser holding a
 * cg_session cookie scoped to .cadegray.dev. This page never sees the token:
 * the cookie is HttpOnly, so there is nothing here for a bug in this app to
 * leak. Every request just sets credentials: "include" and lets the browser
 * attach it.
 *
 * Because the cookie travels on its own, requests that change state also echo
 * the readable cg_csrf cookie in an X-CSRF-Token header. A cross-site page can
 * make the browser send cookies but cannot read them, so it cannot forge that
 * header.
 */

const ADMIN_API = trimSlash(import.meta.env.VITE_API_URL);
const JOKEDLE_API = trimSlash(import.meta.env.VITE_JOKEDLE_API_URL);
const LOGIN_URL = trimSlash(import.meta.env.VITE_LOGIN_URL);

const CSRF_COOKIE = "cg_csrf";
const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

function trimSlash(value: string | undefined): string {
  return (value ?? "").replace(/\/+$/, "");
}

/** Thrown when a request comes back 401. The redirect is already under way. */
export class UnauthorizedError extends Error {}

function readCookie(name: string): string | null {
  const match = document.cookie.match(
    new RegExp(`(?:^|; )${name.replace(/([.*+?^${}()|[\]\\])/g, "\\$1")}=([^;]*)`),
  );
  return match ? decodeURIComponent(match[1]) : null;
}

/**
 * Hands the visitor to the login page, telling it where to send them back to.
 * The current URL is passed whole, so they return to the page they asked for
 * rather than the top of the app.
 */
export function redirectToLogin(): void {
  const target = `${LOGIN_URL}/?redirect_uri=${encodeURIComponent(window.location.href)}`;
  // replace, not assign: the unauthenticated page should not sit in history
  // waiting for the back button.
  window.location.replace(target);
}

async function request(base: string, path: string, init: RequestInit = {}): Promise<Response> {
  const method = (init.method ?? "GET").toUpperCase();
  const headers = new Headers(init.headers);

  if (!SAFE_METHODS.has(method)) {
    const csrf = readCookie(CSRF_COOKIE);
    if (csrf) headers.set("X-CSRF-Token", csrf);
  }

  const response = await fetch(`${base}${path}`, { ...init, method, credentials: "include", headers });

  // One place decides what an expired session means, so no call site has to.
  if (response.status === 401) {
    redirectToLogin();
    throw new UnauthorizedError("Your session has ended");
  }

  return response;
}

/** A call to admin-site-api. */
export function adminFetch(path: string, init?: RequestInit): Promise<Response> {
  return request(ADMIN_API, path, init);
}

/*
 * A call to jokedle-api, which is a separate service that validates against
 * the same auth_db. It is reached with the same shared cookie, so it must
 * accept cookie sessions and list this origin in its CORS_ORIGINS; sending a
 * bearer token from here is no longer possible, since the page cannot read one.
 */
export function jokedleFetch(path: string, init?: RequestInit): Promise<Response> {
  return request(JOKEDLE_API, path, init);
}

/** The username of the current session, or null when there isn't one. */
export async function currentUser(): Promise<string | null> {
  try {
    const response = await fetch(`${ADMIN_API}/me`, { credentials: "include" });
    if (!response.ok) return null;
    const body = await response.json();
    return typeof body?.username === "string" ? body.username : null;
  } catch {
    return null;
  }
}

/**
 * Ends the session everywhere. The API deletes the token and clears the shared
 * cookie, so this signs the browser out of every app under cadegray.dev, not
 * just this one.
 */
export async function logout(): Promise<void> {
  try {
    await adminFetch("/logout", { method: "POST" });
  } catch {
    // Already signed out, or the API is unreachable. Either way the visitor
    // still goes to the login page below.
  }
}
