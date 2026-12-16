import { Closing, Faq, Points, Section, inline } from "../Layout";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { uiStringsFor } from "../../lib/ui-strings";
import type { NativeRouteProps } from "./registry";

// The one drawn picture on the page: the three parts of a headline, in the
// order they read — the anatomy the first section's points describe.
function HeadlineAnatomy() {
  return (
    <figure className="ho-media">
      <svg
        viewBox="0 0 960 600"
        role="img"
        aria-label="One headline bar split into its three parts in reading order: target role first, skills and experience behind it, the value point last."
      >
        <rect width="960" height="600" fill="#123A36" />
        <rect x="70" y="220" width="290" height="130" rx="10" fill="#E8A93D" />
        <rect x="380" y="220" width="290" height="130" rx="10" fill="#F4EFE6" />
        <rect x="690" y="220" width="200" height="130" rx="10" fill="#9FBFB9" />
        <rect x="70" y="210" width="290" height="6" rx="3" fill="#E8A93D" />
        <text x="215" y="298" textAnchor="middle" fill="#123A36" fontSize="34" fontWeight="700">1</text>
        <text x="525" y="298" textAnchor="middle" fill="#123A36" fontSize="34" fontWeight="700">2</text>
        <text x="790" y="298" textAnchor="middle" fill="#123A36" fontSize="34" fontWeight="700">3</text>
        <text x="215" y="412" textAnchor="middle" fill="#F4EFE6" fontSize="30" fontWeight="600">Target role</text>
        <text x="525" y="412" textAnchor="middle" fill="#F4EFE6" fontSize="30" fontWeight="600">Skills and experience</text>
        <text x="790" y="412" textAnchor="middle" fill="#F4EFE6" fontSize="30" fontWeight="600">Value point</text>
      </svg>
      <figcaption>
        Every working headline reads in this order — the role you want to be found for, the skills behind it, then the value you deliver.
      </figcaption>
    </figure>
  );
}

// The keyword positions of the profession examples, as a scannable table
// beside the list that tells the same story in prose.
function KeywordPositionTable({ items }: { items: { title: string }[] }) {
  const rows = items
    .map((item) => {
      const [name, placement] = item.title.split(" — ");
      return { name, placement };
    })
    .filter((row): row is { name: string; placement: string } => Boolean(row.name && row.placement));
  return (
    <div className="ss-scroll">
      <table>
        <caption>Where each example above places its keyword</caption>
        <thead>
          <tr>
            <th scope="col">Example</th>
            <th scope="col">Keyword position</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.name}>
              <td>{row.name}</td>
              <td>{row.placement.replace(/^keyword\s+/i, "")}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// /linkedin-headline-examples/ — a guide page in the same family as
// /pricing/: the same header, footer, type scale and section kit. The words
// are content/linkedin-headline-examples.json as approved; this component
// only arranges them.
export default function HeadlineExamplesPage({ content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language);
  const faq = content.faq ?? [];
  const cta = content.ctas?.[0];
  const updated = config.routes?.find((r) => r.path === "/linkedin-headline-examples/")?.lastModified;
  return (
    <>
      <SiteHeader config={config} path="/linkedin-headline-examples/" />
      <main id="main-content">
        <section className="ss-section ss-lines" aria-labelledby="examples-hero-title">
          <div className="ss-container">
            <div className="ss-head">
              <h1 id="examples-hero-title" className="text-display">{content.h1}</h1>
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
            key={section.id}
          >
            {section.items ? (
              <Points items={section.items.map((item) => ({ title: item.title, text: item.body }))} />
            ) : null}
            {section.id === "what-strong-headlines-share" ? <HeadlineAnatomy /> : null}
            {section.id === "examples-by-profession" ? (
              <KeywordPositionTable items={section.items ?? []} />
            ) : null}
          </Section>
        ))}
        {faq.length > 0 && (
          <Section id="examples-faq" title={t.examplesFaqTitle}>
            <Faq items={faq} />
          </Section>
        )}
        <Closing
          title={t.examplesClosingTitle}
          line={t.examplesClosingLine}
          action={<a className="ss-primary ss-primary-link" href="/#headline-tool">{t.examplesClosingAction}</a>}
        />
      </main>
      <SiteFooter config={config} />
    </>
  );
}
