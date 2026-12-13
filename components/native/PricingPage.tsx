import type { NativeRouteProps } from "./registry";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { Closing, Faq, Section } from "../Layout";
import { InlineText } from "./InlineText";
import { uiStringsFor } from "../../lib/ui-strings";

export default function PricingPage({ content, config }: NativeRouteProps) {
  const strings = uiStringsFor(config.language);
  const plans = content.sections.find((section) => section.id === "plans");
  const comparison = content.sections.find((section) => section.id === "comparison");
  const paidNote = content.sections.find((section) => section.id === "paid-note");
  const freeCta = content.ctas.find((cta) => !cta.action || cta.action === "link");
  return <>
    <SiteHeader config={config} path="/pricing/" />
    <main id="main-content" className="ho-pricing">
      <Section level={1} title={content.h1} lead={content.heroText} className="ho-pricing-hero">
        {freeCta ? <a className="ss-primary ss-primary-link" href={freeCta.href}>{freeCta.label}</a> : null}
      </Section>
      {plans ? <Section id={plans.id} title={plans.title} lead={plans.body} className="ho-plan-section">
        <div className="ho-plan-grid">
          {plans.items?.map((plan, index) => <article className={`ho-plan-card${index === 1 ? " is-featured" : ""}`} key={plan.title}>
            <div className="ho-plan-heading"><h3>{plan.title}</h3>{index === 1 ? <span>{strings.recommended}</span> : null}</div>
            <p className="ho-plan-copy"><InlineText text={plan.body} /></p>
            {index === 0 && freeCta ? <a className="ss-primary ss-primary-link" href={freeCta.href}>{freeCta.label}</a> : <p className="ho-plan-availability">{strings.pricingComingSoon}</p>}
          </article>)}
        </div>
      </Section> : null}
      {comparison?.table ? <Section id={comparison.id} title={comparison.title} lead={comparison.body} band className="ho-comparison-section">
        <div className="ss-scroll"><table className="ss-table ho-comparison-table"><caption className="ss-visually-hidden">{comparison.table.caption ?? comparison.title}</caption><thead><tr>{comparison.table.columns.map((column) => <th scope="col" key={column}>{column}</th>)}</tr></thead><tbody>{comparison.table.rows.map((row, index) => <tr key={`${index}-${row.cells[0]}`}>{row.cells.map((cell, cellIndex) => cellIndex === 0 ? <th scope="row" key={cellIndex}>{cell}</th> : <td key={cellIndex}>{cell}</td>)}</tr>)}</tbody></table></div>
      </Section> : null}
      {paidNote ? <Section id={paidNote.id} title={paidNote.title} lead={paidNote.body} className="ho-paid-note" /> : null}
      {content.faq ? <Section id="faq" title={strings.faq} className="ho-pricing-faq"><Faq items={content.faq} /></Section> : null}
      <Closing title={strings.pricingClosingTitle} line={strings.pricingClosingLine} action={<a className="ss-primary ss-primary-link" href="/#headline-tool">{strings.pricingClosingAction}</a>} />
    </main>
    <SiteFooter config={config} />
  </>;
}
