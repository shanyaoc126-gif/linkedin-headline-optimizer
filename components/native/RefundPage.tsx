import type { NativeRouteProps } from "./registry";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { Section, Closing } from "../Layout";
import { InlineText } from "./InlineText";
import { uiStringsFor } from "../../lib/ui-strings";

export default function RefundPage({ content, config }: NativeRouteProps) {
  const strings = uiStringsFor(config.language);
  return <><SiteHeader config={config} path="/refund/" /><main id="main-content" className="ho-legal ho-refund">
    <Section level={1} title={content.h1} lead={content.heroText} className="ho-legal-hero">
      <div className="ho-refund-start"><a className="ss-primary ss-primary-link" href="/contact/?topic=billing">{strings.refundStart}</a><p>{strings.refundStartHint}</p></div>
    </Section>
    {content.sections.map((section, index) => <Section id={section.id} title={section.title} lead={section.body} band={index === 2} key={section.id} className={`ho-refund-section ho-refund-section-${index + 1}`}>
      {section.items ? <div className="ho-refund-reviews">{section.items.map((item) => <article key={item.title}><h3>{item.title}</h3><p><InlineText text={item.body} /></p></article>)}</div> : <div className="ho-refund-request"><a className="ss-primary ss-primary-link" href="/contact/?topic=billing">{strings.refundRequest}</a></div>}
    </Section>)}
    <Closing title={strings.legalClosingTitle} line={strings.legalClosingLine} action={<a className="ss-primary ss-primary-link" href="/#headline-tool">{strings.legalClosingAction}</a>} />
  </main><SiteFooter config={config} /></>;
}
