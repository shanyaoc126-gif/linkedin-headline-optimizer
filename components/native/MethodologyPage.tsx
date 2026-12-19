import { Closing, Faq, Points, Section, inline } from "../Layout";
import type { PageTable } from "../../lib/content";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { uiStringsFor } from "../../lib/ui-strings";
import type { NativeRouteProps } from "./registry";

// The one drawn picture on the page: the 220-character headline bar with the
// first-80-character mobile window marked — the limit check Step 4 of the
// scoring steps talks about.
function MobileCutFigure() {
  return (
    <figure className="ho-media">
      <svg
        viewBox="0 0 960 340"
        role="img"
        aria-label="A 220-character headline bar with its first 80 characters highlighted before the mobile preview cut."
      >
        <rect width="960" height="340" fill="#123A36" />
        <rect x="70" y="140" width="820" height="90" rx="10" fill="#F4EFE6" />
        <rect x="70" y="140" width="298" height="90" rx="10" fill="#E8A93D" />
        <rect x="70" y="130" width="298" height="6" rx="3" fill="#E8A93D" />
        <line x1="368" y1="100" x2="368" y2="270" stroke="#9FBFB9" strokeWidth="4" strokeDasharray="12 10" />
        <text x="219" y="70" textAnchor="middle" fill="#F4EFE6" fontSize="28" fontWeight="600">First 80 characters: the mobile preview</text>
        <text x="70" y="312" fill="#F4EFE6" fontSize="26">Character 0</text>
        <text x="382" y="312" fill="#9FBFB9" fontSize="26">The cut</text>
        <text x="890" y="312" textAnchor="end" fill="#F4EFE6" fontSize="26">Character 220</text>
      </svg>
      <figcaption>
        Keywords past character 80 still count in the score, but a recruiter on a phone may never see them.
      </figcaption>
    </figure>
  );
}

/** The worked-example table: one row per check item, rendered through the
 *  layout kit's .ss-scroll wrapper so the step-by-step score recomputation has
 *  something on every screen (route-8 text-run advisory). */
function tableFor(table: PageTable) {
  return (
    <div className="ss-scroll">
      <table>
        {table.caption ? <caption>{table.caption}</caption> : null}
        <thead>
          <tr>
            {table.columns.map((column) => (
              <th key={column} scope="col">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row, index) => (
            <tr key={index}>
              {row.cells.map((cell, cellIndex) => (
                <td key={cellIndex}>{inline(cell)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// /methodology/ — a guide page in the same family as
// /linkedin-headline-examples/: the same header, footer, type scale and
// section kit. The words are content/methodology.json as approved; this
// component only arranges them.
export default function MethodologyPage({ content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language);
  const faq = content.faq ?? [];
  const ctas = content.ctas ?? [];
  const primary = ctas[0];
  const secondary = ctas[1];
  const updated = config.routes?.find((r) => r.path === "/methodology/")?.lastModified;
  return (
    <>
      <SiteHeader config={config} path="/methodology/" />
      <main id="main-content">
        <section className="ss-section ss-lines" aria-labelledby="methodology-hero-title">
          <div className="ss-container">
            <div className="ss-head">
              <h1 id="methodology-hero-title" className="text-display">{content.h1}</h1>
              <p className="ss-lead lead">{inline(content.heroText)}</p>
              {updated ? (
                <p className="ss-updated">
                  Last updated{" "}
                  <time dateTime={updated}>
                    {new Date(`${updated}T00:00:00Z`).toLocaleDateString("en-US", {
                      timeZone: "UTC",
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}
                  </time>
                </p>
              ) : null}
              {primary || secondary ? (
                <div className="ss-closing-action">
                  {primary ? (
                    <a className="ss-primary ss-primary-link" href={primary.href}>{primary.label}</a>
                  ) : null}
                  {secondary ? (
                    <a className="ss-secondary" href={secondary.href}>{secondary.label}</a>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>
        </section>
        {content.sections.map((section) => (
          <Section
            id={section.id}
            title={section.title}
            lead={section.body}
            key={section.id}
          >
            {section.id === "four-verifiable-steps" ? null : section.table ? tableFor(section.table) : null}
            {section.id === "four-verifiable-steps" && section.items ? (
              <>
                <Points items={section.items.slice(0, 3).map((item) => ({ title: item.title, text: item.body }))} />
                <MobileCutFigure />
                <Points items={section.items.slice(3).map((item) => ({ title: item.title, text: item.body }))} />
              </>
            ) : null}
            {section.items && section.id !== "four-verifiable-steps" ? (
              <Points items={section.items.map((item) => ({ title: item.title, text: item.body }))} />
            ) : null}
          </Section>
        ))}
        {faq.length > 0 && (
          <Section id="methodology-faq" title={t.methodologyFaqTitle}>
            <Faq items={faq} />
          </Section>
        )}
        <Closing
          title={t.methodologyClosingTitle}
          line={t.methodologyClosingLine}
          action={<a className="ss-primary ss-primary-link" href="/#headline-tool">{t.methodologyClosingAction}</a>}
        />
      </main>
      <SiteFooter config={config} />
    </>
  );
}
