"use client";

import { useEffect, useState } from "react";
import { uiStringsFor } from "../../lib/ui-strings";

/** A paid CTA exists only when the Worker has the provider's keys. */
export default function CheckoutLink({ tier, offer, label }: { tier: string; offer: string; label: string }) {
  const strings = uiStringsFor("en");
  const [available, setAvailable] = useState<boolean | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/pay/status", { signal: controller.signal })
      .then((response) => response.json())
      .then((body) => setAvailable(Boolean(body.keysBound)))
      .catch(() => setAvailable(false));
    return () => controller.abort();
  }, []);
  if (available === null) return <span className="ss-plan-unavailable" aria-busy="true">{strings.checkoutChecking}</span>;
  if (!available) return <span className="ss-plan-unavailable">{strings.checkoutUnavailable}</span>;
  return (
    <a
      className="ss-primary ss-primary-link ss-plan-buy"
      href={`/api/pay/checkout?plan=${encodeURIComponent(tier)}`}
      data-shipsite-checkout
      data-product={tier}
      data-shipsite-cta
      data-shipsite-moment="page"
      data-shipsite-offer={offer}
    >{label}</a>
  );
}
