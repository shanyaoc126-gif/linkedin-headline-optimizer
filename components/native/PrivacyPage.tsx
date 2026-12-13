import type { NativeRouteProps } from "./registry";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { Section, Cards, Closing } from "../Layout";
import { InlineText } from "./InlineText";
import { uiStringsFor } from "../../lib/ui-strings";

export default function PrivacyPage({ content, config }: NativeRouteProps) {
  const strings = uiStringsFor(config.language);
  return <><SiteHeader config={config} path="/privacy/" /><main id="main-content" className="ho-legal ho-privacy">
    <Section level={1} title={content.h1} lead={content.heroText} className="ho-legal-hero" aside={<div className="ho-privacy-path" role="group" aria-label={strings.privacyDiagram}><span>{strings.privacyYourWords}</span><strong>{strings.privacyBrowser}</strong><span>{strings.privacyLocalResult}</span></div>}>
      <p><InlineText text={strings.privacyIntroNote} /></p>
    </Section>
    {content.sections.map((section, index) => <Section id={section.id} title={section.title} lead={section.body} band={index === 3} key={section.id}>
      {section.items ? <Cards className="ho-privacy-cards">{section.items.map((item) => <article className="ho-legal-card" key={item.title}><h3>{item.title}</h3><p><InlineText text={item.body} /></p></article>)}</Cards> : null}
    </Section>)}
    <Closing title={strings.legalClosingTitle} line={strings.legalClosingLine} action={<a className="ss-primary ss-primary-link" href="/#headline-tool">{strings.legalClosingAction}</a>} />
  </main><SiteFooter config={config} /></>;
}
