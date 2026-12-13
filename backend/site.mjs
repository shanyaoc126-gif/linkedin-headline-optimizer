// The site's contact store and privacy-preserving measurement endpoint.
import { hashValue, json, readJson, text } from "./db.mjs";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function contact(request, env, _session) {
  const body = await readJson(request);
  if (!body) return json({ error: "invalid_json", message: "Send a JSON body." }, 400);
  // A filled honeypot gets a neutral success without storing anything.
  if (text(body.website, 1000) || text(body.company, 200)) return json({ ok: true, stored: true });
  const name = text(body.name, 120);
  const email = text(body.email, 320).toLowerCase();
  const message = text(body.message, 5000);
  const errors = {};
  if (!EMAIL.test(email)) errors.email = "Enter a valid reply email.";
  if (message.length < 10) errors.message = "Tell us a little more so we can help.";
  if (Object.keys(errors).length) return json({ error: "validation", fields: errors, message: "Check the highlighted fields." }, 400);
  const ip = await hashValue(request.headers.get("CF-Connecting-IP") || "unknown");
  const since = Date.now() - 3600000;
  const recent = await env.DB.prepare("SELECT COUNT(*) AS count FROM contact_messages WHERE ip_hash = ? AND created_at >= ?").bind(ip, since).first();
  if (Number(recent?.count || 0) >= 3) return json({ error: "rate_limited", message: "Three messages per hour are allowed. Please try again later." }, 429, { "Retry-After": "3600" });
  const id = `msg_${Array.from(crypto.getRandomValues(new Uint8Array(8)), (byte) => byte.toString(16).padStart(2, "0")).join("")}`;
  const createdAt = new Date().toISOString();
  const path = text(body.path, 500) || "/contact/";
  const payload = JSON.stringify({ name, email, message });
  await env.DB.prepare(`INSERT INTO shipsite_contact_messages (id, path, payload, created_at)
    VALUES (?, ?, ?, ?)`)
    .bind(id, path, payload, createdAt).run();
  return json({ ok: true, stored: true, id, created_at: createdAt }, 201);
}

function safeProps(value, aggregate) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  let clone;
  try { clone = JSON.parse(JSON.stringify(value).slice(0, 7000)); } catch { return {}; }
  if (aggregate) {
    for (const key of ["sid", "attempt_id", "attemptId", "checkout_reference", "checkoutReference", "session_id", "sessionId"]) delete clone[key];
  }
  return clone;
}

export async function siteEvent(request, env) {
  const body = await readJson(request);
  if (!body) return json({ error: "invalid_json", message: "Send a JSON body." }, 400);
  const name = text(body.name, 80);
  const path = text(body.path, 500) || "/";
  if (!/^[a-z][a-z0-9_]{1,79}$/.test(name) || !path.startsWith("/")) {
    return json({ error: "validation", message: "The event name or path is invalid." }, 400);
  }
  // Aggregate measurement is reported by the connected analytics providers;
  // this acknowledgement endpoint deliberately stores no visitor event in D1.
  return json({ ok: true }, 202);
}
