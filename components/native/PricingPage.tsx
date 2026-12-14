import { Closing, Faq, PlanCard, Plans, Section, inline } from "../Layout";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { uiStringsFor } from "../../lib/ui-strings";
import { InlineText } from "./InlineText";
import type { NativeRouteProps } from "./registry";

export default function PricingPage({ content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language);
  const free = content.sections[0]?.items?.[0];
  const monthly = content.sections[0]?.items?.[1];
  const annual = content.sections[0]?.items?.[2];
  const pack = content.sections[0]?.items?.[3];
  const comparison = content.sections.find((section) => section.id === "compare")?.table;
  const features = (item: { body: string } | undefined) => item?.body.split("; ").map((line) => line.trim()) ?? [];
  const faq = content.faq ?? [];
  const updated = config.routes?.find((r) => r.path === "/pricing/")?.lastModified;
  const comingSoon = <span className="ho-plan-status">{t.planComingSoon}</span>;

  return (
    <>
      <SiteHeader config={config} path="/pricing/" />
      <main id="main-content" className="ho-pricing">
        <section className="ss-section ss-lines ho-pricing-hero" aria-labelledby="pricing-hero-title">
          <div className="ss-container">
            <div className="ss-head">
              <h1 id="pricing-hero-title" className="text-display">{content.h1}</h1>
              <p className="ss-lead lead">{inline(content.heroText)}</p>
            </div>
          </div>
        </section>
        {content.sections.map((section) => (
          <Section id={section.id === "compare" ? undefined : section.id} title={section.title} lead={section.id === "plans" ? undefined : section.body} key={section.id}>
            {section.id === "plans" && (
              <>
                <p className="ho-section-intro"><InlineText text={section.body} /></p>
                <Plans>
                  {free && <PlanCard name={free.title} price="$0" period="" terms={free.body} features={["In-browser diagnosis", "One rewrite each run", "No account or upload"]} action={<a className="ss-secondary" href="/#headline-tool">{t.freeCta}</a>} />}
                  {monthly && <PlanCard name={monthly.title} price="$19" period="/month" terms={t.planComingSoon} features={features(monthly)} action={comingSoon} billing="month" />}
                  {annual && <PlanCard name={annual.title} price="$190" period="/year" terms={t.planComingSoon} features={features(annual)} action={comingSoon} billing="year" />}
                  {pack && <PlanCard name={pack.title} price="$9.99" period="one-time" terms={t.planComingSoon} features={features(pack)} action={comingSoon} />}
                </Plans>
              </>
            )}
            {section.id === "compare" && comparison && (
              <div id="compare" className="ss-scroll" tabIndex={0} role="region" aria-label={comparison.caption}>
                <table className="ss-table">
                  <caption>{comparison.caption}</caption>
                  <thead><tr>{comparison.columns.map((column) => <th scope="col" key={column}>{column}</th>)}</tr></thead>
                  <tbody>{comparison.rows.map((row, index) => <tr key={index}>{row.cells.map((cell, cellIndex) => cellIndex === 0 ? <th scope="row" key={cellIndex}><InlineText text={cell} /></th> : <td key={cellIndex}><InlineText text={cell} /></td>)}</tr>)}</tbody>
                </table>
              </div>
            )}
          </Section>
        ))}
        {faq.length > 0 && <Section id="pricing-faq" title={t.pricingFaqTitle}><Faq items={faq} /></Section>}
        <Closing title={t.pricingClosingTitle} line={t.pricingClosingLine} action={<a className="ss-primary ss-primary-link" href="/#headline-tool">{t.pricingClosingAction}</a>} />
        {updated ? (
          <p className="ho-updated">
            Last updated{" "}
            <time dateTime={updated}>
              {new Date(updated).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}
            </time>
          </p>
        ) : null}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
