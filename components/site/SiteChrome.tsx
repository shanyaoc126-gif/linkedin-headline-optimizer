"use client";

// The site's chrome: the header (brand, nav, phone drawer) and the footer
// (link columns, smallprint), styled in globals.css from the approved comp.
import { usePathname } from "next/navigation";
import { Footer } from "../Layout";
import { SiteEvents } from "../SiteEvents";
import { uiStringsFor } from "../../lib/ui-strings";
import type { SiteConfig } from "../../lib/site-config";

/** A path reduced to what aria-current compares: no hash, no trailing slash. */
const normalized = (path: string) => {
  const bare = path.split("#")[0] || "/";
  return bare.length > 1 && bare.endsWith("/") ? bare.slice(0, -1) : bare;
};

function navLinks(config: SiteConfig, here: string) {
  return config.nav.map((entry) => (
    <a
      key={entry.href}
      href={entry.href}
      aria-current={normalized(entry.href) === here ? "page" : undefined}
    >
      {entry.label}
    </a>
  ));
}

export function SiteHeader({
  config,
  currentPath,
  path = "/",
  skipHref = "#main-content",
  skipLabel,
}: {
  config: SiteConfig;
  currentPath?: string;
  path?: string;
  skipHref?: string;
  skipLabel?: string;
}) {
  const words = uiStringsFor(config.language);
  const pathname = usePathname();
  const here = normalized(pathname || currentPath || path);
  return (
    <>
      <a className="ss-skip" href={skipHref}>{skipLabel ?? words.skipToContent}</a>
      <header className="ss-header">
        <div className="ss-header-row">
          <a className="ss-brand" href="/" aria-label={config.brandName}>
            <span className="ss-brand-mark" aria-hidden="true">
              <img src={config.brandLogo ?? undefined} alt="" width={34} height={34} />
            </span>
            <span className="ss-brand-name">{config.brandName}</span>
          </a>
          <nav className="ss-header-nav" aria-label={words.primaryNavLabel}>
            {navLinks(config, here)}
          </nav>
          <div className="ss-header-actions">
            <a className="ss-header-tool" href="/#headline-tool">Open free tool</a>
            <details className="ss-header-menu">
              <summary aria-label={words.menuLabel}>
                <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
                  <path d="M3 5h14M3 10h14M3 15h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </summary>
              <nav className="ss-header-drawer" aria-label={words.primaryNavLabel}>
                {navLinks(config, here)}
                <a href="/contact/" aria-current={here === "/contact" ? "page" : undefined}>Contact</a>
              </nav>
            </details>
          </div>
        </div>
        <SiteEvents />
      </header>
    </>
  );
}

export function SiteFooter({ config }: { config: SiteConfig }) {
  return (
    <Footer smallprint={config.footerNote}>
      {(config.footerGroups ?? []).map((group) => (
        <div key={group.title} className="ss-footer-column">
          <h3>{group.title}</h3>
          <ul>
            {group.links.map((link) => (
              <li key={link.href}>
                <a href={link.href}>{link.label}</a>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </Footer>
  );
}
