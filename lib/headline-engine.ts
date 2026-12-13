// The headline optimizer's free lane, computed entirely in the visitor's
// browser (tool spec: execution "client", privacy "in-browser").
//
// Keywords are the unique word tokens of the target role plus the skills,
// matched as whole words (case-insensitive) against the current headline.
// The score is the matched share, the missing list keeps each keyword's
// original casing, and the rewrite is deterministic: target role, then the
// typed skills, with every keyword inside the first 80 of at most 220
// characters.

export const HEADLINE_LIMIT = 220;
export const FIRST_WINDOW = 80;

export type HeadlineInputs = {
  currentRole: string;
  currentHeadline: string;
  targetRole: string;
  skills: string;
  jobDescription: string;
};

export type HeadlineReport = {
  score: number; // 0-100
  keywords: string[]; // original casing, target-role tokens first, then skills
  matched: string[];
  missing: string[];
  rewrite: string;
  usedChars: number;
  firstWindowChars: number;
};

const TOKEN_RE = /[A-Za-z0-9][A-Za-z0-9+#./&'-]*/g;

function tokens(text: string): string[] {
  return text.match(TOKEN_RE) ?? [];
}

/** Skills as typed, split on the separators people actually type. */
export function splitSkills(skills: string): string[] {
  return skills
    .split(/[,;/·•\n]+/)
    .map((part) => part.trim())
    .filter(Boolean);
}

function keywordsFor(targetRole: string, skills: string): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const raw of [...tokens(targetRole), ...tokens(skills)]) {
    const key = raw.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(raw);
    }
  }
  return out;
}

/** The deterministic free-lane rewrite: "Target Role | Skill, Skill". */
export function buildRewrite(targetRole: string, skills: string): string {
  const role = targetRole.trim();
  const parts: string[] = [role];
  const skillList = splitSkills(skills).slice(0, 4);
  if (skillList.length) parts.push(skillList.join(", "));
  let line = parts.join(" | ");
  if (line.length > HEADLINE_LIMIT) {
    line = line.slice(0, HEADLINE_LIMIT - 1).trimEnd() + "…";
  }
  return line;
}

export function diagnose(input: HeadlineInputs): HeadlineReport {
  const keywords = keywordsFor(input.targetRole, input.skills);
  const headlineTokens = new Set(tokens(input.currentHeadline).map((token) => token.toLowerCase()));
  const matched = keywords.filter((keyword) => headlineTokens.has(keyword.toLowerCase()));
  const missing = keywords.filter((keyword) => !headlineTokens.has(keyword.toLowerCase()));
  const score = keywords.length ? Math.round((matched.length / keywords.length) * 100) : 0;
  const rewrite = buildRewrite(input.targetRole, input.skills);
  return {
    score,
    keywords,
    matched,
    missing,
    rewrite,
    usedChars: rewrite.length,
    firstWindowChars: Math.min(FIRST_WINDOW, rewrite.length),
  };
}

/** True when the two fields the score needs are filled. */
export function canScore(input: HeadlineInputs): boolean {
  return input.currentHeadline.trim().length > 0 && input.targetRole.trim().length > 0;
}
