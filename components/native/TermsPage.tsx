import type { NativeRouteProps } from "./registry";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { Section, Closing } from "../Layout";
import { InlineText } from "./InlineText";
import { uiStringsFor } from "../../lib/ui-strings";

export default function TermsPage({ content, config }: NativeRouteProps) {
  const strings = uiStringsFor(config.language);
  return <><SiteHeader config={config} path="/terms/" /><main id="main-content" className="ho-legal ho-terms">
    <Section level={1} title={content.h1} lead={content.heroText} className="ho-legal-hero">
      <nav className="ho-terms-index" aria-label={strings.termsIndex}>{content.sections.map((section) => <a href={`#${section.id}`} key={section.id}>{section.title}</a>)}</nav>
    </Section>
    <div className="ho-terms-sections">{content.sections.map((section, index) => <Section id={section.id} title={section.title} lead={section.body} band={index === 1} key={section.id}>
      {section.items ? <div className="ho-terms-clauses">{section.items.map((item) => <article key={item.title}><h3>{item.title}</h3><p><InlineText text={item.body} /></p></article>)}</div> : null}
    </Section>)}</div>
    <Closing title={strings.legalClosingTitle} line={strings.legalClosingLine} action={<a className="ss-primary ss-primary-link" href="/#headline-tool">{strings.legalClosingAction}</a>} />
  </main><SiteFooter config={config} /></>;
}
