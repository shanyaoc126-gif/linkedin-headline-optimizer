"use client";

// The home page: the headline optimizer first (HeroTool's one screen), then the
// page's sections in content order, then the FAQ. The tool is the free lane of
// the tool spec: it scores the headline against the target role and skills
// entirely in the browser (lib/headline-engine.ts), shows the 80-character
// mobile window and a 220-character rewrite. Nothing is uploaded.
import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, FormEvent, ReactNode } from "react";
import { Cards, Closing, Faq, HeroTool, Points, Section, inline } from "../Layout";
import { ToolFrame } from "../Layout";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { uiStringsFor, type UiStrings } from "../../lib/ui-strings";
import type { PageContent, PageSection } from "../../lib/content";
import type { SiteConfig } from "../../lib/site-config";
import {
  canScore,
  diagnose,
  FIRST_WINDOW,
  HEADLINE_LIMIT,
  type HeadlineInputs,
  type HeadlineReport,
} from "../../lib/headline-engine";

/** The tool opens filled with the first acceptance sample, so one press runs it. */
const SAMPLE: HeadlineInputs = {
  currentRole: "Marketing Manager at Acme",
  currentHeadline: "Marketing Manager at Acme",
  targetRole: "Product Marketing Manager",
  skills: "SEO, email marketing",
  jobDescription: "",
};

type ToolState = "idle" | "working" | "success" | "error";

/** Loads one concrete input into the tool; the real-example section holds it. */
type ExampleLoader = ((inputs: HeadlineInputs) => void) | null;

function OptimizerTool({ t, loadRef }: { t: UiStrings; loadRef: { current: ExampleLoader } }) {
  const [values, setValues] = useState<HeadlineInputs>(SAMPLE);
  const [state, setState] = useState<ToolState>("idle");
  const [report, setReport] = useState<HeadlineReport | null>(null);
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const headlineRef = useRef<HTMLInputElement | null>(null);
  const targetRef = useRef<HTMLInputElement | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
  }, []);

  const headlineMissing = values.currentHeadline.trim().length === 0;
  const targetMissing = values.targetRole.trim().length === 0;
  const ready = !headlineMissing && !targetMissing;

  const primaryLabel =
    state === "working"
      ? t.actionWorking
      : headlineMissing && targetMissing
        ? t.actionNotReadyBoth
        : headlineMissing
          ? t.actionNotReadyHeadline
          : targetMissing
            ? t.actionNotReadyTarget
            : t.actionReady;

  const pointAtFirstGap = () => {
    (headlineMissing ? headlineRef : targetRef).current?.focus();
  };

  const set = (key: keyof HeadlineInputs) =>
    (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const next = event.target.value.slice(0, 4000);
      setValues((prev) => ({ ...prev, [key]: next }));
    };

  const run = (event: FormEvent) => {
    event.preventDefault();
    if (state === "working") return;
    if (!ready) {
      pointAtFirstGap();
      return;
    }
    setState("working");
    timerRef.current = window.setTimeout(() => {
      try {
        setReport(diagnose(values));
        setCopied(false);
        setCopyFailed(false);
        setState("success");
      } catch {
        setState("error");
      }
    }, 450);
  };

  // The job description field sits inside the folded "More options" details;
  // a preset that fills it opens the fold, so the loaded input stays visible.
  const moreRef = useRef<HTMLDetailsElement | null>(null);
  // The real-example section below the tool loads its concrete input here in
  // one click: the same path as the primary button, progress state included.
  const load = (inputs: HeadlineInputs) => {
    if (state === "working") return;
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    setCopied(false);
    setCopyFailed(false);
    if (inputs.jobDescription.trim() && moreRef.current) moreRef.current.open = true;
    setValues(inputs);
    setState("working");
    timerRef.current = window.setTimeout(() => {
      try {
        setReport(diagnose(inputs));
        setCopied(false);
        setCopyFailed(false);
        setState("success");
      } catch {
        setState("error");
      }
    }, 450);
  };

  // Keep the loader current across renders; null it when the tool unmounts.
  useEffect(() => {
    loadRef.current = load;
    return () => {
      loadRef.current = null;
    };
  });

  const copyRewrite = async () => {
    if (!report) return;
    try {
      await navigator.clipboard.writeText(report.rewrite);
      setCopied(true);
      setCopyFailed(false);
    } catch {
      setCopied(false);
      setCopyFailed(true);
      return;
    }
    timerRef.current = window.setTimeout(() => setCopied(false), 2000);
  };

  // The one export action: the finished headline as a .txt download, reported
  // to the site's event record (lib/shipsite-events.ts binds data-shipsite-export).
  const downloadHref = useMemo(() => {
    if (!report || typeof Blob === "undefined" || typeof URL.createObjectURL !== "function") return undefined;
    return URL.createObjectURL(new Blob([report.rewrite], { type: "text/plain;charset=utf-8" }));
  }, [report]);
  const firstWindow = report ? [...report.rewrite].slice(0, FIRST_WINDOW).join("") : "";
  const rest = report ? [...report.rewrite].slice(FIRST_WINDOW).join("") : "";

  return (
    <ToolFrame
      id="optimizer"
      label={t.toolLabel}
      state={state}
      error={state === "error" ? "runtime" : undefined}
    >
      <form noValidate onSubmit={run}>
        <div className="ss-fields">
          <div className="ss-field">
            <label className="ss-field-label" htmlFor="f-role">{t.fieldCurrentRoleLabel}</label>
            <input
              id="f-role"
              className="ss-input"
              data-tool-input="current-role"
              value={values.currentRole}
              onChange={set("currentRole")}
              autoComplete="off"
              placeholder={t.fieldCurrentRolePlaceholder}
            />
          </div>
          <div className="ss-field">
            <label className="ss-field-label" htmlFor="f-headline">{t.fieldCurrentHeadlineLabel}</label>
            <input
              id="f-headline"
              className="ss-input"
              data-tool-input="current-headline"
              ref={headlineRef}
              value={values.currentHeadline}
              onChange={set("currentHeadline")}
              placeholder={t.fieldCurrentHeadlinePlaceholder}
            />
          </div>
          <div className="ss-field">
            <label className="ss-field-label" htmlFor="f-target">{t.fieldTargetRoleLabel}</label>
            <input
              id="f-target"
              className="ss-input"
              data-tool-input="target-role"
              ref={targetRef}
              value={values.targetRole}
              onChange={set("targetRole")}
              placeholder={t.fieldTargetRolePlaceholder}
            />
          </div>
          <div className="ss-field">
            <label className="ss-field-label" htmlFor="f-skills">{t.fieldSkillsLabel}</label>
            <input
              id="f-skills"
              className="ss-input"
              data-tool-input="skills"
              value={values.skills}
              onChange={set("skills")}
              placeholder={t.fieldSkillsPlaceholder}
            />
          </div>
        </div>
        <details ref={moreRef} className="ss-tool-more">
          <summary>{t.moreOptions}</summary>
          <div className="ss-field ss-field-wide">
            <label className="ss-field-label" htmlFor="f-jd">
              {t.fieldJobDescriptionLabel}
              <span className="ss-field-hint">{t.fieldJobDescriptionHint}</span>
            </label>
            <textarea
              id="f-jd"
              className="ss-input"
              data-tool-input="job-description"
              rows={3}
              value={values.jobDescription}
              onChange={set("jobDescription")}
              placeholder={t.fieldJobDescriptionPlaceholder}
            />
          </div>
        </details>
        <div className="ss-action capability-actions">
          <button
            type="submit"
            className="ss-primary primary"
            aria-disabled={!ready || state === "working"}
            aria-busy={state === "working"}
            onClick={() => {
              if (!ready && state !== "working") pointAtFirstGap();
            }}
          >
            {primaryLabel}
          </button>
        </div>
      </form>
      <div className="ho-result" data-tool-output aria-live="polite">
        {state === "working" ? <div className="ho-working"><p className="ho-progress" role="status">{t.progressLine}</p><span className="ho-progress-track" role="progressbar" aria-label={t.actionWorking} aria-valuemin={0} aria-valuemax={100} aria-valuenow={55}><span /></span></div> : null}
        {state === "error" ? <p className="ho-progress" role="alert">{t.runtimeError}</p> : null}
        {state === "success" && report ? (
          <>
            <figure className="ho-score">
              <span className="ho-score-figure" aria-hidden="true">{report.score}%</span>
              <figcaption>
                <span className="ho-score-line">{t.scoreLine.replace("{score}", String(report.score))}</span>
                <span className="ho-score-note">{t.scoreNote}</span>
              </figcaption>
            </figure>
            {report.missing.length > 0 ? (
              <p className="ho-missing">
                {t.missingLine.slice(0, t.missingLine.indexOf("{keywords}"))}
                <span className="ho-key">{report.missing.join(", ")}</span>
              </p>
            ) : (
              <p className="ho-missing">{t.allFoundLine}</p>
            )}
            <div className="ho-rewrite">
              <p className="ho-rewrite-label">{t.rewriteLabel}</p>
              <p className="ho-rewrite-line">
                <mark className="ho-marker-band">{firstWindow}</mark>
                {rest ? <span className="ho-dim">{rest}</span> : null}
              </p>
              <p className="ho-rewrite-note">{t.rewriteNote}</p>
              <div className="ho-rewrite-meta">
                <span
                  className="ho-budget"
                  role="img"
                  aria-label={t.budgetLabel.replace("{used}", String(report.usedChars))}
                >
                  <i style={{ width: `${Math.min(100, (report.usedChars / HEADLINE_LIMIT) * 100)}%` }} />
                  <u style={{ left: `${(FIRST_WINDOW / HEADLINE_LIMIT) * 100}%` }} />
                </span>
                <span className="ho-count">{t.charCount.replace("{used}", String(report.usedChars))}</span>
                <button type="button" className="ss-copy" onClick={() => void copyRewrite()}>
                  {copied ? t.copiedAction : t.copyAction}
                </button>
                {downloadHref ? (
                  <a
                    className="ss-secondary ss-download"
                    data-shipsite-export
                    href={downloadHref}
                    download="linkedin-headline.txt"
                  >
                    {t.downloadAction}
                  </a>
                ) : null}
                {copyFailed ? <span className="ho-copy-failed">{t.copyFailed}</span> : null}
              </div>
            </div>
          </>
        ) : null}
      </div>
    </ToolFrame>
  );
}

/** The steps box that shares a row with the prose section before it. */
function StepsBox({ section }: { section: PageSection }) {
  return (
    <div className="ho-steps">
      <ol>
        {(section.steps ?? []).map((step) => (
          <li key={step.title}>
            <strong>{step.title}</strong>
            <span>{inline(step.body)}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** The one drawn picture on the page: the recruiter-preview cutoff, in the site's colours. */
function WindowFigure({ captioned }: { captioned: boolean }) {
  return (
    <figure className="ho-media">
      <svg
        viewBox="0 0 960 600"
        role="img"
        aria-label="A wide amber band crossing a deep pine field, stopping at a thin vertical line — the recruiter preview cutoff."
      >
        <rect width="960" height="600" fill="#123A36" />
        <rect x="0" y="210" width="640" height="180" fill="#E8A93D" />
        <rect x="640" y="150" width="4" height="300" fill="#F4EFE6" />
        <rect x="120" y="266" width="380" height="26" rx="6" fill="#123A36" opacity="0.55" />
        <rect x="120" y="312" width="260" height="26" rx="6" fill="#123A36" opacity="0.35" />
      </svg>
      {captioned ? (
        <figcaption>
          The amber band marks the recruiter preview cutoff — everything left of the line is what a recruiter sees before tapping your profile.
        </figcaption>
      ) : null}
    </figure>
  );
}

/** The loadable real example: one job seeker's actual input (target role,
 *  skills, current headline — content/home.json, section "real-example"),
 *  its plain before headline beside the rewrite with target role, skills and
 *  a value point, and the keyword-coverage change the rewrite brings. */
function RealExampleSection({
  section,
  loadRef,
}: {
  section: PageSection;
  loadRef: { current: ExampleLoader };
}) {
  const itemBody = (label: string) =>
    section.items?.find((item) => item.title.toLowerCase() === label)?.body.trim() ?? "";

  const targetRole = itemBody("target role") || "Data Analyst";
  const skills = itemBody("skills") || "SQL, Tableau";
  const beforeHeadline = itemBody("current headline") || "Data analyst looking for opportunities";
  const valuePoint = itemBody("value point") || "Turning messy data into decisions leaders act on";

  const example: HeadlineInputs = {
    currentRole: targetRole,
    currentHeadline: beforeHeadline,
    targetRole,
    skills,
    jobDescription: "",
  };
  const before = diagnose(example);
  const afterHeadline = `${before.rewrite} · ${valuePoint}`;
  const after = diagnose({ ...example, currentHeadline: afterHeadline });
  const afterFirst = [...afterHeadline].slice(0, FIRST_WINDOW).join("");
  const afterRest = [...afterHeadline].slice(FIRST_WINDOW).join("");

  const loadExample = () => {
    loadRef.current?.(example);
    document.getElementById("headline-tool")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <Section id={section.id} title={section.title}>
      {section.body}
      <p className="ho-example-input">
        The example: target role <strong>{targetRole}</strong> · skills <strong>{skills}</strong> ·
        current headline “{beforeHeadline}”
      </p>
      <Cards>
        <article className="ho-card">
          <strong>Before</strong>
          <p className="ho-example-line">{beforeHeadline}</p>
          <p className="ho-example-score">
            Keyword match <strong>{before.score}%</strong>
            {before.missing.length > 0 ? (
              <>
                {" — "}
                <span className="ho-key">{before.missing.join(", ")}</span> missing
              </>
            ) : null}
          </p>
        </article>
        <article className="ho-card">
          <strong>After</strong>
          <p className="ho-example-line ho-rewrite-line">
            <mark className="ho-marker-band">{afterFirst}</mark>
            {afterRest ? <span className="ho-dim">{afterRest}</span> : null}
          </p>
          <p className="ho-example-score">
            Keyword match <strong>{after.score}%</strong>
          </p>
        </article>
      </Cards>
      <div className="ho-example-actions">
        <button type="button" className="ss-secondary ss-primary-link" onClick={loadExample}>
          Load this example into the tool
        </button>
        <p className="ho-example-delta">
          Keyword coverage{" "}
          <strong>
            {before.score}% → {after.score}%
          </strong>
        </p>
      </div>
    </Section>
  );
}

/** The job-description preset from content/home.json ("jd-preset-example"):
 *  one real-format posting excerpt plus the role, skills and current headline
 *  it feeds, loadable into the tool in one click. */
type JdPreset = {
  targetRole: string;
  skills: string;
  currentHeadline: string;
  jobDescription: string;
};

function jdPresetOf(sections: PageSection[]): JdPreset | null {
  const section = sections.find((s) => s.id === "jd-preset-example");
  if (!section?.items) return null;
  const itemBody = (label: string) =>
    section.items?.find((item) => item.title.toLowerCase() === label)?.body.trim() ?? "";
  const targetRole = itemBody("target role");
  const skills = itemBody("skills");
  const currentHeadline = itemBody("current headline");
  const jobDescription = itemBody("job description");
  if (!targetRole || !skills || !currentHeadline || !jobDescription) return null;
  return { targetRole, skills, currentHeadline, jobDescription };
}

function presetInputs(preset: JdPreset): HeadlineInputs {
  return {
    currentRole: preset.targetRole,
    currentHeadline: preset.currentHeadline,
    targetRole: preset.targetRole,
    skills: preset.skills,
    jobDescription: preset.jobDescription,
  };
}

function JdPresetSection({
  section,
  preset,
  loadRef,
}: {
  section: PageSection;
  preset: JdPreset;
  loadRef: { current: ExampleLoader };
}) {
  const inputs = presetInputs(preset);
  const load = () => {
    loadRef.current?.(inputs);
    document.getElementById("headline-tool")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <Section id={section.id} title={section.title}>
      {section.body}
      <p className="ho-example-input">
        The preset: target role <strong>{preset.targetRole}</strong> · skills{" "}
        <strong>{preset.skills}</strong> · current headline “{preset.currentHeadline}” — plus the
        job description snippet below, in the format a posting actually arrives in.
      </p>
      <pre className="ho-jd-snippet">{preset.jobDescription}</pre>
      <div className="ho-example-actions">
        <button type="button" className="ss-secondary ss-primary-link" onClick={load}>
          Load the preset into the tool
        </button>
        <p className="ho-example-delta">
          Fills all four fields — the job description under the tool's “More options” fold opens
          with it — and runs the check.
        </p>
      </div>
    </Section>
  );
}

/** Whole-word, case-insensitive keyword presence — the same match the engine's
 *  score is built on, minus the position. */
function hasWord(haystack: string, needle: string): boolean {
  const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^\\p{L}\\p{N}])${escaped}([^\\p{L}\\p{N}]|$)`, "iu").test(haystack);
}

/** The before/after table for the preset: where each keyword sits in the
 *  current headline and in the tool's rewrite, and the score change. */
function KeywordCompareSection({ section, preset }: { section: PageSection; preset: JdPreset }) {
  const before = diagnose(presetInputs(preset));
  const after = diagnose({ ...presetInputs(preset), currentHeadline: before.rewrite });

  const position = (headline: string, keyword: string): string | null => {
    if (!hasWord(headline, keyword)) return null;
    const at = headline.toLowerCase().indexOf(keyword.toLowerCase());
    return at >= 0 && at < FIRST_WINDOW
      ? `inside the first ${FIRST_WINDOW} characters`
      : `past the ${FIRST_WINDOW}-character cutoff`;
  };

  return (
    <Section id={section.id} title={section.title}>
      {section.body}
      <div className="ss-scroll">
        <table>
          <caption>Keyword positions for the preset, before and after the tool's rewrite</caption>
          <thead>
            <tr>
              <th scope="col">Keyword</th>
              <th scope="col">In the current headline</th>
              <th scope="col">In the rewrite</th>
            </tr>
          </thead>
          <tbody>
            {before.keywords.map((keyword) => (
              <tr key={keyword}>
                <th scope="row">{keyword}</th>
                <td>
                  {position(preset.currentHeadline, keyword) ?? (
                    <span className="ho-key">missing</span>
                  )}
                </td>
                <td>
                  {position(before.rewrite, keyword) ?? <span className="ho-key">missing</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="ho-example-score">
        Keyword match for the preset: <strong>{before.score}% → {after.score}%</strong> — the
        rewrite places every keyword of the target role and skills inside the first{" "}
        {FIRST_WINDOW} characters.
      </p>
    </Section>
  );
}

/** The page's sections, rendered in content order; a prose section followed by a steps section shares one row. */
function pageSections(sections: PageSection[], loadRef?: { current: ExampleLoader }): ReactNode[] {
  const rows: ReactNode[] = [];
  const consumed = new Set<string>();
  const points = (items: NonNullable<PageSection["items"]>) =>
    items.map((item) => ({ title: item.title, text: item.body }));
  let windowShown = false;

  sections.forEach((section, index) => {
    if (consumed.has(section.id)) return;
    const next = sections[index + 1];

    // The loadable real example renders its own before/after comparison;
    // its next section keeps its own pairing.
    if (section.id === "real-example" && loadRef) {
      rows.push(<RealExampleSection key={section.id} section={section} loadRef={loadRef} />);
      return;
    }

    // The job-description preset section renders its own one-click example,
    // and the compare section after it computes its table from the same preset.
    const preset =
      section.id === "jd-preset-example" || section.id === "keyword-position-compare"
        ? jdPresetOf(sections)
        : null;
    if (section.id === "jd-preset-example" && preset && loadRef) {
      rows.push(<JdPresetSection key={section.id} section={section} preset={preset} loadRef={loadRef} />);
      return;
    }
    if (section.id === "keyword-position-compare" && preset) {
      rows.push(<KeywordCompareSection key={section.id} section={section} preset={preset} />);
      return;
    }

    // prose + points, then the steps box in the flow below (the steps section
    // keeps its own id as an anchor, so links to it land at the steps box).
    if (section.body && next && next.steps) {
      consumed.add(next.id);
      rows.push(
        <Section key={section.id} id={section.id} title={section.title}>
          {section.body}
          {section.items ? <Points items={points(section.items)} /> : null}
          <div id={next.id}><StepsBox section={next} /></div>
        </Section>,
      );
      return;
    }

    // prose + points beside the drawn preview-cutoff window; the caption is
    // shown once, beside the first section that decides with it
    if (section.body && section.items && next && !next.steps) {
      const captioned = !windowShown;
      windowShown = true;
      rows.push(
        <Section key={section.id} id={section.id} title={section.title} aside={<WindowFigure captioned={captioned} />}>
          {section.body}
          <Points items={points(section.items)} />
        </Section>,
      );
      return;
    }

    if (section.table) {
      rows.push(
        <Section key={section.id} id={section.id} title={section.title}>
          {section.body}
          <div className="ss-scroll">
            <table>
              {section.table.caption ? <caption>{section.table.caption}</caption> : null}
              <thead>
                <tr>
                  {section.table.columns.map((column) => (
                    <th key={column} scope="col">{column}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {section.table.rows.map((row) => (
                  <tr key={row.cells[0]}>
                    {row.cells.map((cell, cellIndex) => (
                      <td key={cellIndex}>{inline(cell)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>,
      );
      return;
    }

    if (section.items && section.id === "headline-formulas") {
      rows.push(
        <Section key={section.id} id={section.id} title={section.title}>
          {section.body}
          <Cards>
            {section.items.map((item) => (
              <article className="ho-card" key={item.title}>
                <strong>{item.title}</strong>
                <p>{inline(item.body)}</p>
              </article>
            ))}
          </Cards>
        </Section>,
      );
      return;
    }

    if (section.items && section.id === "free-vs-cloud") {
      const [free, pro, both] = section.items;
      rows.push(
        <Section key={section.id} id={section.id} title={section.title}>
          {section.body}
          <div className="ss-scroll">
            <table className="ho-compare">
              <thead>
                <tr>
                  <th scope="col">{free.title}</th>
                  <th scope="col">{pro.title}</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>{inline(free.body)}</td>
                  <td>{inline(pro.body)}</td>
                </tr>
                <tr>
                  <td colSpan={2}>
                    <strong>{both.title}.</strong> {inline(both.body)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </Section>,
      );
      return;
    }

    if (section.items) {
      rows.push(
        <Section key={section.id} id={section.id} title={section.title}>
          {section.body}
          <Points items={points(section.items)} />
        </Section>,
      );
      return;
    }

    rows.push(
      <Section key={section.id} id={section.id} title={section.title}>
        {section.body}
      </Section>,
    );
  });

  return rows;
}

export default function HomePage({ content, config }: { content: PageContent; config: SiteConfig }) {
  const t = uiStringsFor(config.language);
  // The loadable real example pushes its input into the tool through this ref.
  const exampleLoad = useRef<ExampleLoader>(null);
  const last = content.sections[content.sections.length - 1];
  const updated = config.routes?.find((r) => r.path === "/")?.lastModified;
  const faqSection = content.faq?.length ? (
    <Section id="faq" title="Questions people ask">
      <Faq items={content.faq} />
    </Section>
  ) : null;

  return (
    <>
      <SiteHeader config={config} path="/" skipHref="#tool" skipLabel={t.skipToTool} />
      <main id="main" data-composition="native-authored" data-capability="headline" data-operation="generate" data-operation-ready="true">
        <HeroTool
          id="tool"
          title="LinkedIn Headline Generator & Optimizer"
          intro={
            <>
              <p>{renderCopy(content.heroText)}</p>
              {content.heroHint ? <p className="ss-hint">{content.heroHint}</p> : null}
              <p>{t.freeNote} <a href="/pricing/">{t.toneLaneLink}</a></p>
            </>
          }
          className="ho-home-hero"
        >
          {/* The tool's public anchor: the header's "Open free tool" and every
              page's closing action link /#headline-tool. */}
          <span id="headline-tool" aria-hidden="true"></span>
          <OptimizerTool t={t} loadRef={exampleLoad} />
        </HeroTool>
        {/* The last section is the page's Closing, rendered below; it must not render twice. */}
        {pageSections(content.sections.slice(0, -1), exampleLoad)}
        {faqSection}
        {last ? (
          <Closing
            id={last.id}
            title={last.title}
            line={last.body}
            action={<a className="ss-secondary ss-primary-link" href="#tool">Score my headline</a>}
          />
        ) : null}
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


function renderCopy(value: string) {
  const text = String(value ?? "");
  const chunks = text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\))/g);
  return chunks.map((chunk, index) => {
    const bold = /^\*\*([^*]+)\*\*$/.exec(chunk);
    if (bold) return <strong key={index}>{bold[1]}</strong>;
    const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(chunk);
    if (!link) return chunk;
    const label = link[1];
    const href = link[2];
    if (href.startsWith("https://")) {
      return <a key={index} href={href} data-prose-link="" rel="nofollow noopener" target="_blank">{label}</a>;
    }
    return <a key={index} href={href} data-prose-link="">{label}</a>;
  });
}
