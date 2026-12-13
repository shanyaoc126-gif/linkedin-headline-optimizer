// Google sign-in for the site's own Worker: the platform's five fixed auth
// paths (backend-contract.md). Sessions live in the site's D1 database; the
// browser keeps only a session cookie plus a readable hint cookie. Without
// the owner's Google client keys every path degrades by the contract table:
// /api/auth/config answers {"sign_in_ready": false}, start sends a browser
// back to where it came from (302) and scripts a 409, and nothing blocks.

import {
  SESSION_COOKIE, SESSION_HINT_COOKIE, createSession, getCookie, hex,
  isBrowserNavigation, json, keptPath, originOf, redirect, redirectWithCookies,
} from "./db.mjs";
import { resolvePlan } from "./db.mjs";

const STATE_COOKIE = "shipsite_oauth_state";
const AUTH_BASE = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";

function keys(env) {
  return { id: env.GOOGLE_CLIENT_ID || "", secret: env.GOOGLE_CLIENT_SECRET || "" };
}

export function signInReady(env) {
  const { id, secret } = keys(env);
  return Boolean(id && secret);
}

function decodeIdToken(idToken) {
  try {
    const payload = String(idToken).split(".")[1] || "";
    const b64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
}

/** GET /api/auth/config — public, so the header hides its sign-in control while keys are missing. */
export function authConfig(env) {
  return json({ sign_in_ready: signInReady(env) });
}

/** GET /api/auth/me — {"signedIn": true, "user": {...}, "plan", "subscription"} or 401. */
export async function authMe(request, env) {
  const session = await getSessionSafe(request, env);
  if (!session) return json({ error: "auth_required" }, 401);
  const plan = await resolvePlan(env, session.accountId);
  return json({
    signedIn: true,
    user: { email: session.user.email, name: session.user.name, picture: session.user.picture },
    plan: plan.tier,
    subscription: plan.subscription,
  });
}

/** GET /api/auth/google/start?returnTo=… — browser: 302 to Google (or back when unready); script: 409. */
export async function startSignIn(request, env) {
  const url = new URL(request.url);
  const returnTo = keptPath(url.searchParams.get("returnTo"), "/");
  if (!signInReady(env)) {
    if (isBrowserNavigation(request)) return redirect(`${returnTo}${returnTo.includes("?") ? "&" : "?"}signin=unavailable`, 302);
    return json({ error: "signin_unavailable" }, 409);
  }
  const { id } = keys(env);
  const state = hex(16);
  const stateCookie = `${STATE_COOKIE}=${state}.${encodeURIComponent(returnTo)}; Path=/; Max-Age=600; HttpOnly; Secure; SameSite=Lax`;
  const authorizeUrl = new URL(AUTH_BASE);
  authorizeUrl.searchParams.set("client_id", id);
  authorizeUrl.searchParams.set("redirect_uri", `${originOf(request)}/api/auth/google/callback`);
  authorizeUrl.searchParams.set("response_type", "code");
  authorizeUrl.searchParams.set("scope", "openid email profile");
  authorizeUrl.searchParams.set("state", state);
  authorizeUrl.searchParams.set("prompt", "select_account");
  return redirectWithCookies(authorizeUrl.toString(), 302, [stateCookie]);
}

/** GET /api/auth/google/callback — exchange the code, store the account, start a session, return. */
export async function oauthCallback(request, env) {
  const url = new URL(request.url);
  const returnToFromCookie = () => {
    const raw = getCookie(request, STATE_COOKIE) || "";
    const dot = raw.indexOf(".");
    const state = dot > 0 ? raw.slice(0, dot) : "";
    const back = dot > 0 ? keptPath(decodeURIComponentSafe(raw.slice(dot + 1)), "/") : "/";
    return { state, back };
  };
  const { state: expectedState, back } = returnToFromCookie();
  const code = url.searchParams.get("code") || "";
  const state = url.searchParams.get("state") || "";
  const clearState = `${STATE_COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`;
  if (!code || !state || !expectedState || state !== expectedState) {
    return redirectWithCookies(`${back}${back.includes("?") ? "&" : "?"}signin=error`, 302, [clearState]);
  }
  const { id, secret } = keys(env);
  let claims = null;
  try {
    const tokenResponse = await fetch(TOKEN_URL, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code, client_id: id, client_secret: secret,
        redirect_uri: `${originOf(request)}/api/auth/google/callback`,
        grant_type: "authorization_code",
      }),
    });
    const tokens = await tokenResponse.json();
    claims = decodeIdToken(tokens.id_token);
  } catch {
    claims = null;
  }
  if (!claims?.sub || !claims.email) {
    return redirectWithCookies(`${back}${back.includes("?") ? "&" : "?"}signin=error`, 302, [clearState]);
  }
  const accountId = `g_${claims.sub}`;
  const now = Date.now();
  await env.DB.prepare(
    "INSERT INTO accounts (id, email, name, picture, created_at) VALUES (?, ?, ?, ?, ?) " +
    "ON CONFLICT (id) DO UPDATE SET email = excluded.email, name = excluded.name, picture = excluded.picture",
  ).bind(accountId, claims.email, claims.name || null, claims.picture || null, now).run();
  const sessionId = await createSession(env, accountId);
  const cookies = sessionCookiesFor(sessionId, 30 * 24 * 60 * 60);
  return redirectWithCookies(back, 303, [...cookies, clearState]);
}

/** POST /api/auth/logout — end the session; a browser navigation gets 303 home, a fetch gets JSON. */
export async function logout(request, env) {
  const id = getCookie(request, SESSION_COOKIE);
  if (id && env.DB) await env.DB.prepare("DELETE FROM sessions WHERE id = ?").bind(id).run();
  const cleared = sessionCookiesFor("", 0);
  if (isBrowserNavigation(request)) return redirectWithCookies("/", 303, cleared);
  return json({ ok: true }, 200, { "Set-Cookie": cleared.join(", ") });
}

async function getSessionSafe(request, env) {
  const id = getCookie(request, SESSION_COOKIE);
  if (!id || !env.DB) return null;
  const row = await env.DB.prepare(
    "SELECT s.id, s.account_id, a.email, a.name, a.picture FROM sessions s JOIN accounts a ON a.id = s.account_id WHERE s.id = ? AND s.expires_at > ?",
  ).bind(id, Date.now()).first();
  if (!row) return null;
  return { id: row.id, accountId: row.account_id, user: { email: row.email, name: row.name, picture: row.picture } };
}

export { SESSION_COOKIE, SESSION_HINT_COOKIE };

function decodeURIComponentSafe(value) {
  try { return decodeURIComponent(value); } catch { return value; }
}

function sessionCookiesFor(id, maxAgeSeconds) {
  const base = maxAgeSeconds > 0
    ? `${SESSION_COOKIE}=${id}; Path=/; Max-Age=${maxAgeSeconds}; HttpOnly; Secure; SameSite=Lax`
    : `${SESSION_COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`;
  const hint = maxAgeSeconds > 0
    ? `${SESSION_HINT_COOKIE}=1; Path=/; Max-Age=${maxAgeSeconds}; Secure; SameSite=Lax`
    : `${SESSION_HINT_COOKIE}=; Path=/; Max-Age=0; Secure; SameSite=Lax`;
  return [base, hint];
}
