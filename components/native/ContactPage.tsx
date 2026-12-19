"use client";

import { FormEvent, useState } from "react";
import type { NativeRouteProps } from "./registry";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { Closing, Section } from "../Layout";
import { InlineText } from "./InlineText";
import { uiStringsFor } from "../../lib/ui-strings";

export default function ContactPage({ content, config }: NativeRouteProps) {
  const strings = uiStringsFor(config.language);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy(true);
    setStatus(strings.contactSending);
    try {
      const response = await fetch("/api/_site/contact", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: data.get("email"), message: data.get("message"), path: window.location.pathname }) });
      const result = await response.json() as { ok?: boolean; stored?: boolean; message?: string };
      if (!response.ok || !result.stored) throw new Error("contact_failed");
      setStatus(strings.contactStored);
      form.reset();
    } catch {
      setStatus(strings.contactFailed);
    } finally {
      setBusy(false);
    }
  }
  const contactSection = content.sections.find((section) => section.id === "contact");
  const otherSections = content.sections.filter((section) => section.id !== "contact");
  return <>
    <SiteHeader config={config} path="/contact/" />
    <main id="main-content" className="ho-contact">
      <Section level={1} title={content.h1} lead={content.heroText} className="ho-contact-hero" aside={<a className="ho-contact-email" href="mailto:hello@linkedinheadlineoptimizer.com">hello@linkedinheadlineoptimizer.com</a>}>
        <p>{strings.contactIntro}</p>
      </Section>
      <Section id="contact" title={contactSection?.title ?? strings.contactFormTitle} lead={contactSection?.body} className="ho-contact-form-section">
        <form className="ss-contact ho-contact-form" data-shipsite-contact onSubmit={submit}>
          <div className="ss-field"><label className="ss-field-label" htmlFor="contact-email">{strings.contactEmail}</label><input className="ss-input" id="contact-email" type="email" name="email" autoComplete="email" required placeholder={strings.contactEmailPlaceholder} /></div>
          <div className="ss-field"><label className="ss-field-label" htmlFor="contact-message">{strings.contactMessage}</label><textarea className="ss-input" id="contact-message" name="message" rows={7} required minLength={3} maxLength={8000} placeholder={strings.contactMessagePlaceholder} /></div>
          <button className="ss-primary" type="submit" aria-busy={busy} disabled={busy}>{busy ? strings.contactSending : strings.contactSend}</button>
          <p className="ho-contact-status" data-shipsite-status role="status" aria-live="polite">{status}</p>
        </form>
      </Section>
      {otherSections.map((section, index) => <Section id={section.id} title={section.title} lead={section.body} band={index === 0} key={section.id}>{section.items ? <div className="ho-contact-topics">{section.items.map((item) => <article key={item.title}><h3>{item.title}</h3><p><InlineText text={item.body} /></p></article>)}</div> : null}</Section>)}
      <Closing title={strings.contactClosingTitle} line={strings.contactClosingLine} action={<a className="ss-primary ss-primary-link" href="/#headline-tool">{strings.contactClosingAction}</a>} />
    </main>
    <SiteFooter config={config} />
  </>;
}
