// The words the site's own code writes, in every language the site serves.
//
// Page copy lives in content/*.json. Everything else a visitor reads comes
// from here: a tool's labels, buttons, placeholders, progress and result
// states, error messages and their fixes, aria-labels, the header's and the
// footer's own words. A component never writes a sentence inline.
//
// How a page uses it: the page (a server component) knows its language
// (the resolved locale's code, or siteConfig.language) and passes
// `uiStringsFor(language)` to its "use client" tool as a prop; the tool
// renders `t.someKey`. This module imports nothing, so a client component
// that does import it ships only these strings, never lib/site-config.json.
// A new language is then a data change: add its entry below and its pages
// under /{code}/, and no component changes.

/** Every string the site's code uses, in the primary language. */
const primary = {
  // chrome
  skipToTool: "Skip to the tool",
  skipToContent: "Skip to content",
  menuLabel: "Menu",
  primaryNavLabel: "Primary",

  // the headline tool
  toolLabel: "Headline diagnosis tool",
  fieldCurrentRoleLabel: "Current role",
  fieldCurrentRolePlaceholder: "e.g. Marketing Manager at Acme",
  fieldCurrentHeadlineLabel: "Current headline",
  fieldCurrentHeadlinePlaceholder: "e.g. Marketing Manager at Acme",
  fieldTargetRoleLabel: "Target role",
  fieldTargetRolePlaceholder: "e.g. Product Marketing Manager",
  fieldSkillsLabel: "Skills (comma separated)",
  fieldSkillsPlaceholder: "e.g. SEO, email marketing",
  fieldJobDescriptionLabel: "Job description (optional)",
  fieldJobDescriptionHint: "Paste a posting to sharpen the keyword list",
  fieldJobDescriptionPlaceholder: "Paste a job posting here",
  actionReady: "Generate headlines & score",
  actionNotReadyHeadline: "Add your current headline",
  actionNotReadyTarget: "Add your target role",
  actionNotReadyBoth: "Add your headline and target role",
  actionWorking: "Scoring your headline…",
  freeNote: "Free and instant in your browser — no account, nothing uploaded.",
  toneLaneLink: "See cloud plans",
  moreOptions: "More options",
  cloudError: "Cloud writing is unavailable right now. Your free result is still here; please try again.",
  billingReady: "Your paid plan is ready. Choose a tone and write five alternatives.",
  remainingGenerations: "cloud generations remaining this period",
  progressLine: "Checking your headline against the target role…",
  scoreLine: "Match score: {score}%",
  scoreNote: "The keywords your target role expects that your headline already carries.",
  missingLine: "Missing keywords: {keywords}",
  allFoundLine: "Every keyword from your target role and skills is already in your headline.",
  rewriteLabel: "Your rewritten headline",
  rewriteNote: "The marker band covers the first 80 characters — what a recruiter sees before tapping through.",
  charCount: "{used} / 220 characters",
  budgetLabel: "Character budget bar: {used} of 220 characters, the 80-character mobile cutoff marked",
  copyAction: "Copy",
  copiedAction: "Copied",
  downloadAction: "Download .txt",
  copyFailed: "Your browser blocked copying — select the headline and copy it by hand.",
  resetAction: "Start over",
  runtimeError: "Something went wrong while scoring. Check your fields and try again.",

  // contact and plan states
  contactSending: "Sending your message…",
  contactStored: "Message stored. We read every note and reply by email.",
  contactFailed: "We couldn’t send your message. Please try again.",
  contactIntro: "Tell us what happened and include the headline or job details that help us reproduce it.",
  contactFormTitle: "Send a message",
  contactEmail: "Email for our reply",
  contactEmailPlaceholder: "you@example.com",
  contactMessage: "How can we help?",
  contactMessagePlaceholder: "Describe the score, headline, billing question, or privacy request.",
  contactSend: "Send message",
  contactClosingTitle: "Ready to try another headline?",
  contactClosingLine: "The free generator scores your next version in your browser.",
  contactClosingAction: "Optimize a headline",
  pricingComingSoon: "Paid checkout is not available yet.",
  planComingSoon: "Coming soon",
  freeCta: "Use the free optimizer",
  pricingFaqTitle: "Pricing questions",
  recommended: "Recommended",
  faq: "Pricing questions",
  pricingClosingTitle: "Start with the free optimizer",
  pricingClosingLine: "Score a real headline now; no account or card is needed.",
  pricingClosingAction: "Open the headline generator",
  cookieSummary: "A plain-language summary of storage on this site.",
  cookieContact: "Questions about cookies? Contact support.",
  legalClosingTitle: "Put the policy into practice",
  legalClosingLine: "Use the free browser-based tool with your own headline.",
  legalClosingAction: "Optimize a headline",
  aboutFaqTitle: "Questions about the optimizer",
  aboutClosingTitle: "See your own match score",
  aboutClosingLine: "Run the free check on a real headline in your browser, with no sign-up.",
  aboutClosingAction: "Open the headline generator",
  examplesFaqTitle: "Common questions about this example list",
  examplesClosingTitle: "Score your sentence with the free generator",
  examplesClosingLine: "Open the free generator on the homepage, paste your adapted sentence with the role you are targeting, and read its match score — the check runs in your browser, no sign-up.",
  examplesClosingAction: "Open the headline generator",
  methodologyFaqTitle: "Questions about the score",
  methodologyClosingTitle: "Fix your headline, then test it in the generator",
  methodologyClosingLine: "Paste your headline and target role into the free generator on the homepage: it shows the live match score, the missing-keyword list, the first-80-character preview and a rewrite for every gap — in your browser, no sign-up. Run the default “Job Title at Company Name” against the same role first, then your rewrite, and compare the two scores side by side; add only the keywords your profile can back up.",
  methodologyClosingAction: "Score your headline now",
  privacyDiagram: "Where free headline scoring happens",
  privacyYourWords: "Your words",
  privacyBrowser: "Your browser",
  privacyLocalResult: "Your result stays with you",
  privacyIntroNote: "The free tool needs no account and sends no headline text to our server.",
  refundStart: "Start a refund request",
  refundStartHint: "Include the purchase email and receipt so support can find the transaction.",
  refundRequest: "Request a refund",
  termsIndex: "On this page",
  checkoutChecking: "Checking checkout availability…",
  checkoutUnavailable: "Paid checkout is not available yet.",
} satisfies Record<string, string>;

export type UiStringKey = keyof typeof primary;
export type UiStrings = Record<UiStringKey, string>;

/** Each secondary language, keyed by its locale code ("es", "pt"). Written
 * for that market, not translated word for word: its examples, units and
 * genres are the ones its visitors know. A key left out shows the primary
 * text, which QA reports on that locale's pages. */
const translations: Record<string, Partial<UiStrings>> = {
};

/** The strings of one language, the primary text filling any key it lacks. */
export function uiStringsFor(language: string): UiStrings {
  const code = (language || "").trim().toLowerCase();
  const own = translations[code] ?? translations[code.split("-")[0]] ?? {};
  return { ...primary, ...own } as UiStrings;
}

/** Fill "{name}" slots: formatMessage(t.toolErrorTooLarge, { limit: "50 MB" }). */
export function formatMessage(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (slot, name: string) => (name in values ? String(values[name]) : slot));
}

/** A number as this language writes it (1,234.5 or 1.234,5). */
export function formatNumber(value: number, language: string, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(language || "en", options).format(value);
}

/** A price in its own currency, as this language writes it (R$ 29,90, 9,99 €). */
export function formatPrice(amount: number, currency: string, language: string): string {
  return new Intl.NumberFormat(language || "en", { style: "currency", currency }).format(amount);
}
