/*
 * Signing in through login.cadegray.dev, the shared sign-in for every app.
 *
 * The pages here call admin-api and jokedle-api with a bearer token plus an
 * X-User header, read from sessionStorage["cg-admin-token"] as
 * { user, token }. jokedle-api only understands that header form, so this
 * site gets a bearer token of its own with the authorization code flow and
 * PKCE, the same way PlateFind does:
 *
 *   1. startSignIn() keeps a random verifier and state, and goes to the login
 *      page with a challenge derived from the verifier.
 *   2. login.cadegray.dev signs the visitor in (password or Google; a visitor
 *      already signed in there goes straight through) and sends them back
 *      here with ?code= and the same ?state=.
 *   3. finishSignIn() trades the code and verifier for a token at the auth
 *      API's POST /token and stores it where the pages expect it.
 *
 * Whether the account may use this panel is the API's is_admin flag, read
 * from GET /me. The APIs enforce it too; this only spares a non-admin a
 * panel full of errors.
 */

const LOGIN_URL = (import.meta.env.VITE_LOGIN_URL ?? "https://login.cadegray.dev").replace(/\/+$/, "");
export const AUTH_API_URL = (import.meta.env.VITE_AUTH_API_URL ?? "https://admin-api.cadegray.dev").replace(/\/+$/, "");

/** Where every page reads the session from. Keep the shape: { user, token }. */
const TOKEN_KEY = "cg-admin-token";
/** A sign-in this tab started: { verifier, state, returnTo }. */
const PENDING_KEY = "cg-admin-signin";
/** Set by signing out, so the panel waits for a click instead of signing straight back in. */
const SIGNED_OUT_KEY = "cg-admin-signed-out";
/** When the last sign-in came back, to stop a redirect loop if the new token is refused at once. */
const RETURNED_AT_KEY = "cg-admin-signin-returned-at";
const LOOP_WINDOW_MS = 15_000;

export type Session = { user: string; token: string };
export type Me = { username: string; isAdmin: boolean };

export function readSession(): Session | null {
  try {
    const parsed = JSON.parse(sessionStorage.getItem(TOKEN_KEY) ?? "null");
    return typeof parsed?.user === "string" && typeof parsed?.token === "string" ? parsed : null;
  } catch {
    return null;
  }
}

export function clearSession() {
  sessionStorage.removeItem(TOKEN_KEY);
}

export function isSignedOut() {
  return sessionStorage.getItem(SIGNED_OUT_KEY) === "1";
}

/** The redirect_uri, identical on both legs; where to go after is kept separately. */
function redirectUri() {
  return `${window.location.origin}/`;
}

function base64url(bytes: Uint8Array) {
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function randomString() {
  return base64url(crypto.getRandomValues(new Uint8Array(32)));
}

async function challengeFor(verifier: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  return base64url(new Uint8Array(digest));
}

/**
 * Leaves for the login page. Refuses (throws) when a sign-in came back moments
 * ago, since going round again would only loop.
 */
let leaving = false;

export async function startSignIn(returnTo: string) {
  // React runs effects twice in development; only the first may leave, or
  // the two would race over which state the login page sends back.
  if (leaving) return;
  const returnedAt = Number(sessionStorage.getItem(RETURNED_AT_KEY) ?? 0);
  if (Date.now() - returnedAt < LOOP_WINDOW_MS) {
    sessionStorage.removeItem(RETURNED_AT_KEY);
    throw new Error("Signing in didn't stick: the new session was refused straight away. Try again in a moment.");
  }

  leaving = true;
  const verifier = randomString();
  const state = randomString();
  sessionStorage.setItem(PENDING_KEY, JSON.stringify({ verifier, state, returnTo }));
  sessionStorage.removeItem(SIGNED_OUT_KEY);

  const url = new URL(LOGIN_URL);
  url.searchParams.set("redirect_uri", redirectUri());
  url.searchParams.set("state", state);
  url.searchParams.set("code_challenge", await challengeFor(verifier));
  url.searchParams.set("code_challenge_method", "S256");
  window.location.assign(url.href);
}

let finishing: Promise<boolean> | null = null;

/**
 * Completes a sign-in if this page load is the return from the login page.
 * Resolves true when it stored a new session. Safe to call more than once
 * (React runs effects twice in development); a code works only once.
 */
export function finishSignIn(): Promise<boolean> {
  finishing ??= exchange();
  return finishing;
}

async function exchange(): Promise<boolean> {
  const params = new URLSearchParams(window.location.search);
  const code = params.get("code");
  if (!code) return false;
  const state = params.get("state");

  let pending: { verifier: string; state: string; returnTo?: string } | null = null;
  try {
    pending = JSON.parse(sessionStorage.getItem(PENDING_KEY) ?? "null");
  } catch {
    pending = null;
  }
  sessionStorage.removeItem(PENDING_KEY);

  // Take the code out of the address bar now, and go back to the page the
  // visitor wanted, so a reload or a copied link never tries the code again.
  const returnTo = pending?.returnTo?.startsWith("/") ? pending.returnTo : "/home";
  window.history.replaceState(null, "", returnTo);

  // A state that doesn't match is a sign-in this tab never started.
  if (!pending || pending.state !== state) throw new Error("That sign-in didn't start here. Please sign in again.");

  let response: Response;
  try {
    response = await fetch(`${AUTH_API_URL}/token`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, code_verifier: pending.verifier, redirect_uri: redirectUri() }),
    });
  } catch {
    throw new Error("Couldn't reach the sign-in service. Check your connection and try again.");
  }
  if (!response.ok) throw new Error("Sign-in didn't go through. Please try again.");

  const body = await response.json();
  if (typeof body?.username !== "string" || typeof body?.token !== "string") {
    throw new Error("Sign-in didn't go through. Please try again.");
  }
  sessionStorage.setItem(TOKEN_KEY, JSON.stringify({ user: body.username, token: body.token }));
  sessionStorage.setItem(RETURNED_AT_KEY, String(Date.now()));
  return true;
}

/** Who the stored token belongs to, or null when the API no longer accepts it. */
export async function whoAmI(session: Session): Promise<Me | null> {
  let response: Response;
  try {
    response = await fetch(`${AUTH_API_URL}/me`, {
      headers: { Authorization: `Bearer ${session.token}`, "X-User": session.user },
    });
  } catch {
    throw new Error("Couldn't reach the sign-in service. Check your connection and try again.");
  }
  if (response.status === 401) return null;
  if (!response.ok) throw new Error(`The sign-in service answered ${response.status}. Please try again.`);
  const body = await response.json();
  return { username: String(body?.username ?? session.user), isAdmin: body?.is_admin === true };
}

/** The cg_csrf cookie, the readable half of the auth API's double-submit pair. */
function csrfToken(): string {
  const match = document.cookie.split("; ").find((pair) => pair.startsWith("cg_csrf="));
  return match ? decodeURIComponent(match.slice("cg_csrf=".length)) : "";
}

/**
 * Ends this panel's token and the shared login.cadegray.dev session, so
 * signing out here really signs out (otherwise the next visit would sign
 * straight back in). Best effort: whatever the network does, this browser
 * ends up signed out.
 */
export async function signOutEverywhere() {
  const session = readSession();
  clearSession();
  sessionStorage.setItem(SIGNED_OUT_KEY, "1");

  const calls: Promise<unknown>[] = [
    fetch(`${AUTH_API_URL}/logout`, {
      method: "POST",
      credentials: "include",
      headers: { "X-CSRF-Token": csrfToken() },
    }),
  ];
  if (session) {
    calls.push(
      fetch(`${AUTH_API_URL}/logout`, {
        method: "POST",
        headers: { Authorization: `Bearer ${session.token}`, "X-User": session.user },
      }),
    );
  }
  await Promise.allSettled(calls);
}
