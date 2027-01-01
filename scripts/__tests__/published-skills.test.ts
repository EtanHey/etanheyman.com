import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import manifest from "../../app/(golems)/golems/lib/skills-manifest.json";

const published = new Set(Object.keys(manifest.skills));

// These also use slash syntax, but are dashboard routes, HTTP endpoints,
// Telegram commands, Claude built-ins or the literal placeholder in the docs.
const nonSkills = new Set([
  "ops",
  "notifications",
  "backlog",
  "jobs",
  "emails",
  "recruiter",
  "teller",
  "projects",
  "content",
  "docs",
  "enrichment",
  "tokens",
  "session",
  "settings",
  "login",
  "health",
  "usage",
  "setup",
  "plan",
  "golems",
  "outreach",
  "followup",
  "practice",
  "stats",
  "schedule",
  "tonight",
  "tools",
  "goal",
  "skill-name",
]);

function violations(file: string, source: string) {
  // Limit exceptions to one occurrence in the dated sprint section.
  const sprint =
    file === "content/golems/skills.md"
      ? "## Recent Skill Updates (2026-05-17)"
      : file === "content/golems/journey.md"
        ? "## May 17 2026: Friction-Reduction Sprint"
        : undefined;
  if (sprint && source.includes(sprint)) {
    const start = source.indexOf(sprint);
    const section = source.slice(start).split("\n## ")[0];
    source = source.replace(
      section,
      section
        .replace("- **`/cmux-agents` (since retired) envelope-vs-delivery", "")
        .replace("- **`/presentation-builder` standing-preference", "")
        .replace("### Agent-to-agent message delivery audit (cmux-agents)", "")
        .replace("The new rule in `/cmux-agents` (since retired) pairs", ""),
    );
  }
  source = source.replaceAll("(cmux-agents)", "(/cmux-agents)");
  // The showcase filters these candidates through the manifest before render.
  // golems-stats.test.ts checks every resulting card.
  if (file.endsWith("/SkillsShowcase.tsx")) {
    source = source.replace(/const CURATED_SKILLS:[\s\S]*?\n};/, "");
  }
  const problems: string[] = [];
  const plain = source.replace(/\*\*|<\/?(?:span|strong|b)\b[^>]*>/gi, "");
  // Dated history keeps its numbers in both copies. Still check every command.
  const current =
    file === "content/golems/journey.md"
      ? ""
      : file === "content/golems/llm.md"
        ? plain.replace(
            /^# Engineering Journey$[\s\S]*?(?=^# MCP Tools Reference$)/m,
            "",
          )
        : plain;
  for (const [count] of current.matchAll(
    /\b\d+\+?\s+(?:[a-z-]+\s+){0,4}skills\b/gi,
  )) {
    problems.push(file + ": " + count);
  }
  const references =
    /(?:(?<![\w/])\/golems\/skills\/|\bskills install )([\w-]+)|(?:^|[\s>`"'(])\/([a-z0-9][\w-]*)(?=$|[\s<`"',;!?)\]]|\.(?![\w*.]))/gm;
  for (const [, direct, slash] of plain.matchAll(references)) {
    const name = direct ?? slash;
    if (!published.has(name) && (direct || !nonSkills.has(name))) {
      problems.push(file + ": /" + name);
    }
  }
  return problems;
}

it("keeps public skill counts and commands aligned with the manifest", () => {
  const files = ["app/(golems)", "content/golems", "public"].flatMap((dir) =>
    readdirSync(dir, { recursive: true, encoding: "utf8" })
      .filter((path) => !/(^|\/)(__tests__|_archived)\//.test(path))
      .filter((path) => /\.(tsx?|mdx?|txt|html|svg)$/.test(path))
      .map((path) => join(dir, path)),
  );
  expect(
    files.flatMap((file) => violations(file, readFileSync(file, "utf8"))),
  ).toEqual([]);
});

it("rejects invented skills, including in history files, and wrapped counts", () => {
  expect(
    violations("content/golems/skills.md", "Try `/invented-skill`"),
  ).toEqual(["content/golems/skills.md: /invented-skill"]);
  expect(
    violations("page.tsx", 'href="/golems/skills/invented-skill"'),
  ).toHaveLength(1);
  expect(violations("page.tsx", "61 AI-agnostic\n skills")).toHaveLength(1);
  expect(
    violations("diagram.svg", "<text>/invented-skill</text>"),
  ).toHaveLength(1);
});

it("only exempts historical counts, never unknown commands", () => {
  const history = "16 skills and `/invented-skill`";
  const copy =
    "# Engineering Journey\n" + history + "\n# MCP Tools Reference\n56 skills";
  expect(violations("content/golems/journey.md", history)).toEqual([
    "content/golems/journey.md: /invented-skill",
  ]);
  expect(violations("content/golems/llm.md", copy)).toEqual([
    "content/golems/llm.md: 56 skills",
    "content/golems/llm.md: /invented-skill",
  ]);
});
