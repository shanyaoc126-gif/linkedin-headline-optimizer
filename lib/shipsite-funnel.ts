// The selling funnel's shared browser delegate. SiteEvents installs the first
// delegate on a page; the declaration beside this file is its public contract.
import measurementMode from "./shipsite-measure-mode";

type Props = Record<string, string | number | boolean>;

// Names used by older site code, translated at the one analytics boundary.
export const eventAliases: Readonly<Record<string, string>> = Object.freeze({
  upgrade_clicked: "cta_click",
});

const MOMENTS = new Set(["wait", "limit", "result", "export", "return"]);
let installed = false;

function sessionMeasurementAllowed(): boolean {
  return measurementMode === "session"
    && typeof document !== "undefined"
    && document.documentElement.dataset.shipsiteMeasure === "1";
}

function marks(element: Element): Props {
  const card = element.closest("[data-shipsite-paywall]");
  const source = card ?? element;
  const props: Props = {};
  const moment = source.getAttribute("data-shipsite-moment");
  const offer = source.getAttribute("data-shipsite-offer");
  const variant = source.getAttribute("data-shipsite-variant");
  if (moment && MOMENTS.has(moment)) props.moment = moment;
  if (offer) props.offer = offer;
  if (variant) props.variant = variant;
  return props;
}

function tagCheckout(element: Element, props: Props): void {
  if (!(element instanceof HTMLAnchorElement)) return;
  const url = new URL(element.href);
  if (url.origin !== window.location.origin || !/^\/api\/pay\/checkout\/?$/.test(url.pathname)) return;
  for (const key of ["offer", "variant", "moment"]) {
    const value = props[key];
    if (value !== undefined) url.searchParams.set(key, String(value));
  }
  if (sessionMeasurementAllowed()) {
    const id = window.crypto?.randomUUID?.().replaceAll("-", "").slice(0, 16);
    if (id) {
      url.searchParams.set("ref", "cta_click");
      url.searchParams.set("sfr", id);
    }
  }
  element.href = `${url.pathname}${url.search}${url.hash}`;
}

/** Installs paywall impressions and CTA attribution once for the document. */
export function installShipsiteFunnel(
  track: (name: string, props: Props) => void,
  mayReport: () => boolean = () => true,
): (() => void) | undefined {
  if (installed || typeof document === "undefined") return;
  installed = true;

  const seen = new WeakSet<Element>();
  const pending = new Set<Element>();
  let frame = 0;
  const show = (): void => {
    frame = 0;
    for (const card of pending) {
      pending.delete(card);
      if (seen.has(card) || !card.isConnected || card.closest("[hidden]")) continue;
      const style = window.getComputedStyle(card);
      if (style.display === "none" || style.visibility === "hidden") continue;
      seen.add(card);
      if (mayReport()) track("paywall_shown", marks(card));
    }
  };
  const scan = (root: ParentNode = document): void => {
    if (root instanceof Element && root.matches("[data-shipsite-paywall]")) pending.add(root);
    root.querySelectorAll("[data-shipsite-paywall]").forEach((card) => pending.add(card));
    if (!frame) frame = window.requestAnimationFrame(show);
  };

  const observer = new MutationObserver((records) => {
    for (const record of records) {
      if (record.type === "attributes") scan(record.target as Element);
      record.addedNodes.forEach((node) => { if (node instanceof Element) scan(node); });
    }
  });
  observer.observe(document.documentElement, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ["hidden", "style", "class", "data-shipsite-paywall", "data-shipsite-moment", "data-shipsite-offer", "data-shipsite-variant"],
  });

  document.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target.closest("[data-shipsite-cta]") : null;
    if (!target) return;
    const props = marks(target);
    tagCheckout(target, props);
    if (mayReport()) track("cta_click", props);
  }, true);

  scan();
  return () => {
    observer.disconnect();
    if (frame) window.cancelAnimationFrame(frame);
    installed = false;
  };
}
