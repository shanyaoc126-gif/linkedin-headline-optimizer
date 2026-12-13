// Shared D1 and request helpers for the site's own Worker backend.
// The origin a visitor used is always the request's own origin: the preview
// and the owner's domain (once attached) each keep their own URLs.

export const SESSION_COOKIE = "shipsite_session";
export const SESSION_HINT_COOKIE = "shipsite_session_hint";
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...extraHeaders },
  });
}

export async function readJson(request) {
  try {
    const body = await request.json();
    return body && typeof body === "object" && !Array.isArray(body) ? body : null;
  } catch {
    return null;
  }
}

export function text(value, limit = 500) {
  return typeof value === "string" ? value.trim().slice(0, limit) : "";
}

export async function hashValue(value) {
  const bytes = new TextEncoder().encode(String(value));
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function redirect(location, status = 303, extraHeaders = {}) {
  return new Response(null, { status, headers: { Location: location, "Cache-Control": "no-store", ...extraHeaders } });
}

export function redirectWithCookies(location, status, cookies = []) {
  const headers = new Headers({ Location: location, "Cache-Control": "no-store" });
  for (const cookie of cookies) headers.append("Set-Cookie", cookie);
  return new Response(null, { status, headers });
}

export function getCookie(request, name) {
  const header = request.headers.get("Cookie") || "";
  for (const part of header.split(/;\s*/)) {
    const eq = part.indexOf("=");
    if (eq > -1 && part.slice(0, eq).trim() === name) {
      try { return decodeURIComponent(part.slice(eq + 1)); } catch { return part.slice(eq + 1); }
    }
  }
  return "";
}

/** A path we may send the visitor back to: same-origin and root-relative only. */
export function keptPath(raw, fallback = "/") {
  let value = raw;
  if (typeof value !== "string" || !value) return fallback;
  try { value = decodeURIComponent(value); } catch { /* keep raw */ }
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("://") || value.includes("\\")) return fallback;
  return value;
}

export function hex(n) {
  const bytes = new Uint8Array(n);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

/** The visitor's request is a browser navigation (not the page's fetch). */
export function isBrowserNavigation(request) {
  const accept = request.headers.get("Accept") || "";
  const requested = request.headers.get("X-Requested-With") || "";
  const mode = request.headers.get("Sec-Fetch-Mode") || "";
  return accept.includes("text/html") && !requested.toLowerCase().includes("fetch") && mode !== "cors";
}

export function originOf(request) {
  return new URL(request.url).origin;
}

/** The signed-in account for this request's session cookie, or null. */
export async function getSession(request, env) {
  if (!env.DB) return null;
  const id = getCookie(request, SESSION_COOKIE);
  if (!id || !/^[0-9a-f]{32}$/.test(id)) return null;
  const row = await env.DB.prepare(
    "SELECT s.id, s.account_id, s.expires_at, a.email, a.name, a.picture FROM sessions s JOIN accounts a ON a.id = s.account_id WHERE s.id = ? AND s.expires_at > ?",
  ).bind(id, Date.now()).first();
  if (!row) return null;
  return { id: row.id, accountId: row.account_id, user: { email: row.email, name: row.name, picture: row.picture } };
}

export async function currentUser(request, env) {
  const session = await getSession(request, env);
  return session ? { ...session.user, id: session.accountId } : null;
}

export async function createSession(env, accountId) {
  const id = hex(16);
  const now = Date.now();
  await env.DB.prepare("INSERT INTO sessions (id, account_id, created_at, expires_at) VALUES (?, ?, ?, ?)")
    .bind(id, accountId, now, now + SESSION_TTL_MS).run();
  // Occasional sweep of expired sessions on the same write path.
  if (Math.random() < 0.05) await env.DB.prepare("DELETE FROM sessions WHERE expires_at < ?").bind(now).run();
  return id;
}

export function sessionCookies(id, maxAgeSeconds) {
  const base = maxAgeSeconds > 0
    ? `${SESSION_COOKIE}=${id}; Path=/; Max-Age=${maxAgeSeconds}; HttpOnly; Secure; SameSite=Lax`
    : `${SESSION_COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`;
  const hint = maxAgeSeconds > 0
    ? `${SESSION_HINT_COOKIE}=1; Path=/; Max-Age=${maxAgeSeconds}; Secure; SameSite=Lax`
    : `${SESSION_HINT_COOKIE}=; Path=/; Max-Age=0; Secure; SameSite=Lax`;
  return [base, hint];
}

const MONTH_LIMIT = 1400; // pricing.md: pro and pro-annual, per month
const PACK_CREDITS = 350; // pricing.md: pack, credits that never expire

export async function usageCount(env, accountId, period) {
  const row = await env.DB.prepare("SELECT count FROM usage_counters WHERE visitor_or_account_id = ? AND period = ?")
    .bind(accountId, period).first();
  return Number(row?.count || 0);
}

export async function incrementUsage(env, accountId, period) {
  await env.DB.prepare(
    "INSERT INTO usage_counters (visitor_or_account_id, period, count) VALUES (?, ?, 1) " +
    "ON CONFLICT (visitor_or_account_id, period) DO UPDATE SET count = count + 1",
  ).bind(accountId, period).run();
}

/** The visitor's entitlement: an active subscription first, then pack credits, then free. */
export async function resolvePlan(env, accountId) {
  if (!env.DB || !accountId) return { tier: "free", billing_period: "none", limit: 0, remaining: 0, subscription: false };
  const monthKey = new Date().toISOString().slice(0, 7);
  const sub = await env.DB.prepare(
    "SELECT tier, billing_period FROM subscriptions WHERE account_id = ? AND status = 'active' ORDER BY created_at DESC LIMIT 1",
  ).bind(accountId).first();
  if (sub) {
    const used = await usageCount(env, accountId, monthKey);
    return { tier: sub.tier, billing_period: sub.billing_period, limit: MONTH_LIMIT, remaining: Math.max(0, MONTH_LIMIT - used), subscription: true };
  }
  const packs = await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM subscriptions WHERE account_id = ? AND tier = 'pack' AND status = 'active'",
  ).bind(accountId).first();
  const packCount = Number(packs?.n || 0);
  if (packCount > 0) {
    const used = await usageCount(env, accountId, "pack");
    return { tier: "pack", billing_period: "none", limit: PACK_CREDITS, remaining: Math.max(0, PACK_CREDITS * packCount - used), subscription: false };
  }
  return { tier: "free", billing_period: "none", limit: 0, remaining: 0, subscription: false };
}
