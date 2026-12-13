// Payments for the site's own Worker, on the owner's Stripe account (the
// platform's payment contract): checkout for the three paid tiers, the
// webhook that grants them, the post-checkout return, the billing-portal
// redirect and the two read routes (plan, status). Every path picks its key
// by the environment it runs in ([env.preview] test, [env.production] live),
// never by which keys it happens to find. Without Stripe keys the routes
// degrade by the contract: checkout answers 503 payments_not_connected and
// the browser-facing checkout link redirects to a human page, never raw JSON.

import { getCookie, getSession, hex, isBrowserNavigation, json, keptPath, originOf, redirect, resolvePlan } from "./db.mjs";

export function monthKey() {
  return new Date().toISOString().slice(0, 7);
}

const TIERS = {
  pro: { mode: "subscription", label: "Pro monthly" },
  "pro-annual": { mode: "subscription", label: "Pro annual" },
  pack: { mode: "payment", label: "Credit pack" },
};

const STRIPE_API = "https://api.stripe.com/v1";

function keyFor(env) {
  const live = env.SHIPSITE_ENVIRONMENT === "production";
  return {
    live,
    secret: live ? env.PAYMENT_SECRET_KEY : env.PAYMENT_TEST_SECRET_KEY,
    webhookSecret: live ? env.PAYMENT_WEBHOOK_SECRET : env.PAYMENT_TEST_WEBHOOK_SECRET,
  };
}

function priceFor(env, tier) {
  return tier === "pro" ? env.PAYMENT_PRICE_PRO : tier === "pro-annual" ? env.PAYMENT_PRICE_PRO_ANNUAL : env.PAYMENT_PRICE_PACK;
}

export function productsFor(env) {
  const products = {};
  for (const tier of Object.keys(TIERS)) {
    const price = priceFor(env, tier);
    if (price) products[tier] = price;
  }
  return products;
}

/** GET /api/pay/status — the owner's payment setup as Shipsite reads it. */
export function payStatus(env) {
  const { live, secret } = keyFor(env);
  const keysBound = Boolean(secret && String(secret).startsWith("sk_"));
  return json({ keysBound, mode: live ? "live" : "test", project: env.SHIPSITE_PROJECT_ID || "", products: productsFor(env) });
}

/** GET /api/pay/plan — probe_safe: the signed-in visitor's tier, limit and remaining uses. */
export async function payPlan(request, env) {
  const session = await getSession(request, env);
  if (!session) return json({ tier: "free", billing_period: "none", limit: 0, remaining: 0 });
  const plan = await resolvePlan(env, session.accountId);
  return json({ tier: plan.tier, billing_period: plan.billing_period, limit: plan.limit, remaining: plan.remaining });
}

/** POST /api/pay/checkout {tier} — a session, a tier, Stripe keys: the hosted checkout URL. */
export async function payCheckout(request, env) {
  const session = await getSession(request, env);
  if (!session) return json({ error: "auth_required" }, 401);
  let body = {};
  try { body = await request.json(); } catch { body = {}; }
  const tier = String(body.tier || "");
  const result = await createCheckout(request, env, session, tier, body);
  if (result.url) return json(result, 201);
  return result.response ?? json({ error: "payments_not_connected" }, 503);
}

/** GET /api/pay/checkout?plan=… — the browser-facing checkout link: sign in if needed, then Stripe. */
export async function payCheckoutLink(request, env) {
  const url = new URL(request.url);
  const tier = url.searchParams.get("plan") || "";
  const offer = url.searchParams.get("offer") || "";
  const moment = url.searchParams.get("moment") || "";
  const variant = url.searchParams.get("variant") || "";
  const sfr = url.searchParams.get("sfr") || "";
  const landing = keptPath(url.searchParams.get("landing") || url.searchParams.get("from") || "/", "/");
  if (!TIERS[tier]) {
    return redirect(`/pricing/?checkout=invalid_plan${offer ? `&offer=${encodeURIComponent(offer)}` : ""}`, 303);
  }
  const session = await getSession(request, env);
  const here = url.pathname + url.search;
  if (!session) {
    return redirect(`/api/auth/google/start?returnTo=${encodeURIComponent(here)}`, 303);
  }
  const { secret } = keyFor(env);
  const price = priceFor(env, tier);
  if (!secret || !price) {
    const separator = landing.includes("?") ? "&" : "?";
    return redirect(`${landing}${separator}checkout=unavailable&plan=${tier}`, 303);
  }
  const result = await createCheckout(request, env, session, tier, {
    offer, moment, variant, sfr, landing, source: "link",
  });
  if (result.url) return redirect(result.url, 303);
  const separator = landing.includes("?") ? "&" : "?";
  return redirect(`${landing}${separator}checkout=unavailable&plan=${tier}`, 303);
}

async function createCheckout(request, env, session, tier, options = {}) {
  if (!TIERS[tier]) return { response: json({ error: "invalid_tier" }, 400) };
  const { secret } = keyFor(env);
  const price = priceFor(env, tier);
  if (!secret || !price) return { response: json({ error: "payments_not_connected" }, 503) };
  const landing = keptPath(options.landing || "/", "/");
  const url = new URL(request.url);
  const successUrl = `${originOf(request)}/api/pay/return?session_id={CHECKOUT_SESSION_ID}&landing=${encodeURIComponent(landing)}&plan=${tier}`;
  const cancelUrl = `${originOf(request)}${landing}${landing.includes("?") ? "&" : "?"}checkout=canceled&plan=${tier}`;
  const form = new URLSearchParams();
  form.set("mode", TIERS[tier].mode);
  form.set("success_url", successUrl);
  form.set("cancel_url", cancelUrl);
  form.set("client_reference_id", session.accountId);
  form.set("line_items[0][price]", price);
  form.set("line_items[0][quantity]", "1");
  form.set("metadata[shipsite_project_id]", env.SHIPSITE_PROJECT_ID || "");
  form.set("metadata[shipsite_tier_id]", tier);
  form.set("metadata[shipsite_plan]", "paid");
  form.set("metadata[shipsite_ref]", String(options.sfr || ""));
  form.set("metadata[shipsite_offer]", String(options.offer || ""));
  form.set("metadata[shipsite_variant]", String(options.variant || ""));
  form.set("metadata[shipsite_moment]", String(options.moment || ""));
  form.set("metadata[shipsite_sid]", String(options.sid || ""));
  form.set("metadata[landing]", landing);
  let checkout = null;
  try {
    const response = await fetch(`${STRIPE_API}/checkout/sessions`, {
      method: "POST",
      headers: { authorization: `Bearer ${secret}`, "content-type": "application/x-www-form-urlencoded" },
      body: form,
    });
    checkout = await response.json();
  } catch {
    checkout = null;
  }
  if (!checkout?.url) return { response: json({ error: "payments_not_connected" }, 503) };
  await recordFunnelEvent(env, "checkout_started", session.accountId, {
    plan: tier, offer_id: String(options.offer || ""), variant: String(options.variant || ""),
    moment: String(options.moment || ""), ref: String(options.sfr || ""), landing,
    session_id: String(checkout.id || ""), source: options.source === "link" ? "link" : "button",
  });
  return { url: checkout.url };
}

/** GET /api/pay/return?session_id=… — grant what the checkout paid, then land the visitor back on the kept page. */
export async function payReturn(request, env) {
  const url = new URL(request.url);
  const sessionId = url.searchParams.get("session_id") || "";
  const landing = keptPath(url.searchParams.get("landing") || "/", "/");
  const tier = url.searchParams.get("plan") || "";
  const { secret } = keyFor(env);
  if (sessionId && secret && env.DB) {
    try {
      const response = await fetch(`${STRIPE_API}/checkout/sessions/${encodeURIComponent(sessionId)}`, {
        headers: { authorization: `Bearer ${secret}` },
      });
      const checkout = await response.json();
      if (checkout && (checkout.payment_status === "paid" || checkout.status === "complete")) {
        await grantPurchase(env, checkout);
      }
    } catch {
      // The webhook is the second chance; never block the visitor on a read failure.
    }
  }
  const separator = landing.includes("?") ? "&" : "?";
  const marker = tier ? `checkout=success&plan=${tier}` : "checkout=success";
  return redirect(`${landing}${separator}${marker}`, 303);
}

/** GET /api/pay/portal — the Stripe billing portal for a signed-in subscriber. */
export async function payPortal(request, env) {
  const session = await getSession(request, env);
  if (!session) {
    if (isBrowserNavigation(request)) return redirect("/pricing/?portal=signin", 303);
    return json({ error: "auth_required" }, 401);
  }
  const { secret } = keyFor(env);
  if (!secret) {
    if (isBrowserNavigation(request)) return redirect("/pricing/?checkout=unavailable", 303);
    return json({ error: "payments_not_connected" }, 503);
  }
  let portal = null;
  try {
    const response = await fetch(`${STRIPE_API}/billing_portal/sessions`, {
      method: "POST",
      headers: { authorization: `Bearer ${secret}`, "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        customer: await stripeCustomerFor(env, session.accountId, secret),
        return_url: `${originOf(request)}/pricing/`,
      }),
    });
    portal = await response.json();
  } catch {
    portal = null;
  }
  if (portal?.url) return redirect(portal.url, 303);
  return json({ error: "payments_not_connected" }, 503);
}

async function stripeCustomerFor(env, accountId, secret) {
  const row = await env.DB.prepare(
    "SELECT stripe_customer_id FROM subscriptions WHERE account_id = ? AND stripe_customer_id != '' ORDER BY created_at DESC LIMIT 1",
  ).bind(accountId).first();
  const known = row?.stripe_customer_id;
  if (known) return known;
  const response = await fetch(`${STRIPE_API}/customers`, {
    method: "POST",
    headers: { authorization: `Bearer ${secret}`, "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ "metadata[shipsite_account_id]": accountId }),
  });
  const customer = await response.json();
  return customer?.id || "";
}

/** POST /api/pay/webhook — Stripe's grant path: verify the signature, then record and grant. */
export async function payWebhook(request, env) {
  const { secret, webhookSecret } = keyFor(env);
  const signatureHeader = request.headers.get("Stripe-Signature") || "";
  if (!webhookSecret) return json({ error: "payments_not_connected" }, 503);
  const body = await request.text();
  if (!await verifyStripeSignature(body, signatureHeader, webhookSecret)) {
    return json({ error: "invalid_signature" }, 400);
  }
  let event = null;
  try { event = JSON.parse(body); } catch { event = null; }
  const type = event?.type || "";
  const object = event?.data?.object || {};
  try {
    if (type === "checkout.session.completed") {
      await grantPurchase(env, object);
      const granted = await findAccountForGrant(env, object);
      if (granted) {
        await recordFunnelEvent(env, "checkout_completed", granted.accountId, {
          plan: object?.metadata?.shipsite_tier_id || "",
          offer_id: object?.metadata?.shipsite_offer || "",
          variant: object?.metadata?.shipsite_variant || "",
          ref: object?.metadata?.shipsite_ref || "",
          amount_usd: amountUsd(object),
        }, "evs_");
      }
    } else if (type === "customer.subscription.updated" || type === "customer.subscription.deleted") {
      const subscriptionId = object?.id || "";
      if (subscriptionId) {
        const active = object?.status === "active" || object?.status === "trialing";
        await env.DB.prepare(
          "UPDATE subscriptions SET status = ?, renews_at = ? WHERE stripe_subscription_id = ?",
        ).bind(active ? "active" : "canceled", (object?.current_period_end || 0) * 1000, subscriptionId).run();
        if (!active) {
          const row = await env.DB.prepare(
            "SELECT account_id, tier FROM subscriptions WHERE stripe_subscription_id = ?",
          ).bind(subscriptionId).first();
          if (row) {
            await recordFunnelEvent(env, "refund", row.account_id, { plan: row.tier, reason: "subscription_ended", amount_usd: 0 }, "evs_");
          }
        }
      }
    } else if (type === "charge.refunded") {
      const accountId = await accountIdFromCustomer(env, object?.customer);
      await recordFunnelEvent(env, "refund", accountId, {
        plan: object?.metadata?.shipsite_tier_id || "", reason: "charge_refunded", amount_usd: amountUsd(object),
      }, "evs_");
      if (accountId) {
        await env.DB.prepare("UPDATE subscriptions SET status = 'refunded' WHERE account_id = ?").bind(accountId).run();
      }
    }
  } catch {
    // A storage failure answers 500 so Stripe retries; but never leak internals.
    return json({ error: "storage_failed" }, 500);
  }
  return json({ received: true });
}

function amountUsd(object) {
  const amount = Number(object?.amount_total ?? object?.amount ?? 0);
  return amount ? Math.round((amount / 100) * 100) / 100 : 0;
}

async function accountIdFromCustomer(env, customerId) {
  if (!customerId) return "";
  const row = await env.DB.prepare(
    "SELECT account_id FROM subscriptions WHERE stripe_customer_id = ? ORDER BY created_at DESC LIMIT 1",
  ).bind(customerId).first();
  return row?.account_id || "";
}

async function findAccountForGrant(env, checkout) {
  const clientRef = checkout?.client_reference_id || "";
  if (clientRef) return { accountId: clientRef };
  const accountId = await accountIdFromCustomer(env, checkout?.customer);
  return accountId ? { accountId } : null;
}

/** Idempotent grant for a paid checkout session. */
export async function grantPurchase(env, checkout) {
  if (!env.DB) return;
  const tier = checkout?.metadata?.shipsite_tier_id || "";
  if (!TIERS[tier]) return;
  const accountId = checkout?.client_reference_id || checkout?.metadata?.shipsite_account_id || "";
  if (!accountId) return;
  const purchaseId = checkout?.subscription || checkout?.payment_intent || checkout?.id || "";
  if (!purchaseId) return;
  const existing = await env.DB.prepare("SELECT purchase_id FROM subscriptions WHERE purchase_id = ?").bind(purchaseId).first();
  if (existing) return;
  const now = Date.now();
  const monthEnd = checkout?.current_period_end ? checkout.current_period_end * 1000 : now + (tier === "pro-annual" ? 365 : 30) * 24 * 60 * 60 * 1000;
  await env.DB.prepare(
    "INSERT INTO subscriptions (account_id, purchase_id, tier, billing_period, status, stripe_customer_id, stripe_subscription_id, renews_at, created_at) VALUES (?, ?, ?, ?, 'active', ?, ?, ?, ?)",
  ).bind(
    accountId, purchaseId, tier,
    tier === "pro-annual" ? "year" : tier === "pro" ? "month" : "none",
    checkout?.customer || "", checkout?.subscription || "", monthEnd, now,
  ).run();
  await recordFunnelEvent(env, "purchase", accountId, {
    plan: tier, amount_usd: amountUsd(checkout), offer_id: checkout?.metadata?.shipsite_offer || "",
  }, "evs_");
}

async function verifyStripeSignature(body, header, secret) {
  if (!header || !secret) return false;
  const parts = header.split(",").map((part) => part.split("="));
  const timestamp = parts.find(([name]) => name.trim() === "t")?.[1] || "";
  const given = parts.find(([name]) => name.trim() === "v1")?.[1] || "";
  if (!timestamp || !given || Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) return false;
  const expected = await hmacSha256Hex(secret, `${timestamp}.${body}`);
  if (expected.length !== given.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i += 1) diff |= expected.charCodeAt(i) ^ given.charCodeAt(i);
  return diff === 0;
}

async function hmacSha256Hex(secret, message) {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(message));
  return Array.from(new Uint8Array(signature)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** The funnel events only the Worker writes: ids are "evs_" + 16 hex. */
export async function recordFunnelEvent(env, name, accountId, props = {}, prefix = "evt_") {
  if (!env.DB) return;
  const id = `${prefix}${hex(8)}`;
  const storedProps = { ...props };
  if (!accountId) { /* aggregate rows never carry a reference */ } else storedProps.account = undefined;
  if (!storedProps.account) delete storedProps.account;
  await env.DB.prepare(
    "INSERT INTO shipsite_events (id, name, path, props, occurred_at, sid) VALUES (?, ?, ?, ?, ?, ?)",
  ).bind(
    id, name, String(props.landing || "/"), JSON.stringify({ ...storedProps, account_ref: accountId ? "set" : "" }),
    new Date().toISOString(), String(props.sid || ""),
  ).run();
}
