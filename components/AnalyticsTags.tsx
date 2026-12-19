"use client";
// The owner's analytics tags (lib/site-config.json, key analyticsTags), loaded
// only on a NEXT_PUBLIC_BUILD_ENV=production build: previews and dev builds
// measure nothing. Renders nothing — the tags are appended to document.head
// in one effect. Every address named here is one of the five vendor
// bootstraps; the CSP (worker.mjs withMeasurementHosts) allows their hosts.
// Vendors already on the page (e.g. Cloudflare's own injected beacon) are
// never duplicated: one data-analytics-tag guard per vendor.
import { useEffect } from "react";
import { siteConfig } from "@/lib/site-config";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    clarity?: ((...args: unknown[]) => void) & { q?: unknown[] };
  }
}

const applied = { ga4: false, gtm: false, clarity: false, cloudflare: false, plausible: false };

function appendScript(id: keyof typeof applied, src: string, attributes: Record<string, string> = {}, defer = false) {
  if (applied[id] || document.querySelector(`script[data-analytics-tag="${id}"]`)) return;
  applied[id] = true;
  const script = document.createElement("script");
  script.src = src;
  if (defer) script.defer = true;
  else script.async = true;
  script.setAttribute("data-analytics-tag", id);
  for (const [name, value] of Object.entries(attributes)) script.setAttribute(name, value);
  document.head.appendChild(script);
}

export function AnalyticsTags() {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;
    const tags = siteConfig.analyticsTags;
    if (!tags || typeof document === "undefined") return;

    if (tags.ga4) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () {
        window.dataLayer?.push(arguments);
      };
      window.gtag("js", new Date());
      window.gtag("config", tags.ga4);
      appendScript("ga4", `https://www.googletagmanager.com/gtag/js?id=${tags.ga4}`);
    }

    if (tags.gtm) {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      appendScript("gtm", `https://www.googletagmanager.com/gtm.js?id=${tags.gtm}`);
    }

    if (tags.clarity) {
      window.clarity = window.clarity || function clarity(...args: unknown[]) {
        (window.clarity!.q = window.clarity!.q || []).push(args);
      };
      appendScript("clarity", `https://www.clarity.ms/tag/${tags.clarity}`);
    }

    if (tags.cloudflare) {
      appendScript("cloudflare", "https://static.cloudflareinsights.com/beacon.min.js", {
        "data-cf-beacon": JSON.stringify({ token: tags.cloudflare }),
      }, true);
    }

    if (tags.plausible?.src) {
      appendScript("plausible", tags.plausible.src, {
        "data-domain": tags.plausible.domain ?? "",
      }, true);
    }
  }, []);

  return null;
}
