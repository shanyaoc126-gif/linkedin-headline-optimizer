import { Closing, Faq, Points, Section, inline } from "../Layout";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { uiStringsFor } from "../../lib/ui-strings";
import type { NativeRouteProps } from "./registry";

// /about/ — a content page in the same family as /pricing/: the same header,
// footer, type scale and section kit. The words are content/about.json as
// approved; this component only arranges them.
export default function AboutPage({ content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language);
  const faq = content.faq ?? [];
  const cta = content.ctas?.[0];
  const updated = config.routes?.find((r) => r.path === "/about/")?.lastModified;
  return (
    <>
      <SiteHeader config={config} path="/about/" />
      <main id="main-content" className="about-page">
        <section className="ss-section ss-lines" aria-labelledby="about-hero-title">
          <div className="ss-container">
            <div className="ss-head">
              <h1 id="about-hero-title" className="text-display">{content.h1}</h1>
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
              {cta ? (
                <div className="ss-closing-action">
                  <a className="ss-primary ss-primary-link" href={cta.href}>{cta.label}</a>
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
            band={section.id === "your-data"}
            key={section.id}
          >
            {section.items ? (
              <Points items={section.items.map((item) => ({ title: item.title, text: item.body }))} />
            ) : null}
          </Section>
        ))}
        {faq.length > 0 && <Section id="about-faq" title={t.aboutFaqTitle}><Faq items={faq} /></Section>}
        <Closing
          title={t.aboutClosingTitle}
          line={t.aboutClosingLine}
          action={<a className="ss-primary ss-primary-link" href="/#headline-tool">{t.aboutClosingAction}</a>}
        />
      </main>
      <SiteFooter config={config} />
    </>
  );
}
