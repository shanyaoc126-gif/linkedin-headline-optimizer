import type { NativeRouteProps } from "./registry";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { Section, Closing } from "../Layout";
import { InlineText } from "./InlineText";
import { uiStringsFor } from "../../lib/ui-strings";

export default function CookiesPage({ content, config }: NativeRouteProps) {
  const strings = uiStringsFor(config.language);
  return <><SiteHeader config={config} path="/cookies/" /><main id="main-content" className="ho-legal ho-cookies">
    <Section level={1} title={content.h1} lead={content.heroText} className="ho-legal-hero">
      <p className="ho-cookie-summary"><InlineText text={strings.cookieSummary} /></p>
    </Section>
    {content.sections.map((section, index) => <Section id={section.id} title={section.title} lead={index === 0 ? undefined : section.body} band={index === 1} key={section.id}>
      {index === 0 ? <><p><InlineText text={section.body} /></p><div className="ho-storage-ledger">{section.items?.map((item) => <article key={item.title}><div><h3>{item.title}</h3><p><InlineText text={item.body} /></p></div></article>)}</div></> : index === 2 ? <a className="ss-secondary" href="/contact/">{strings.cookieContact}</a> : null}
    </Section>)}
    <Closing title={strings.legalClosingTitle} line={strings.legalClosingLine} action={<a className="ss-primary ss-primary-link" href="/#headline-tool">{strings.legalClosingAction}</a>} />
  </main><SiteFooter config={config} /></>;
}
