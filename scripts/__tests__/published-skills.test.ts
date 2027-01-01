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
  "docs",
  "enrichment",
  "tokens",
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
  const problems: string[] = [];
  const dashboard =
    file === "content/golems/packages/dashboard.md" ||
    file === "content/golems/llm.md";
  // Preserve the two historical heading anchors. Each note belongs in its own entry.
  if (file === "content/golems/journey.md") {
    for (const entry of source.split(/^#{1,3} /m)) {
      const [heading, ...body] = entry.split("\n");
      for (const name of ["presentation-builder", "cmux-agents"]) {
        if (
          heading.endsWith(name + ")") &&
          !body.join("\n").includes("`/" + name + "` (since retired)")
        ) {
          problems.push(file + ": missing retirement note for /" + name);
        }
      }
    }
  }
  // The showcase filters these candidates through the manifest before render.
  // golems-stats.test.ts checks every resulting card.
  if (file.endsWith("/SkillsShowcase.tsx")) {
    source = source.replace(/const CURATED_SKILLS:[\s\S]*?\n};/, "");
  }
  const plain = source.replace(/\*\*|<\/?(?:span|strong|b)\b[^>]*>/gi, "");
  // Both copies keep dated counts, but What's Next is a current claim.
  const current = [
    "content/golems/journey.md",
    "content/golems/llm.md",
  ].includes(file)
    ? plain.replace(/^# Engineering Journey$[\s\S]*?(?=^## What's Next$)/m, "")
    : plain;
  for (const [count] of current.matchAll(
    /\b\d+\+?\s+(?:[a-z-]+\s+){0,4}skills\b/gi,
  )) {
    problems.push(file + ": " + count);
  }
  // Limits: spelled-out, reversed, singular and split table/block counts, bare names, italic/link labels and em-dash suffixes.
  const references =
    /(?:\bgolem-powers\/|(?:https:\/\/(?:www\.)?etanheyman\.com|(?<![\w/]))\/golems\/skills\/|\bskills install )([\w-]+)|(?:^|[\s>`"'(])\/([a-z0-9][\w-]*)(?=$|[\s<`"',;:!?)\]]|\.(?![\w*.]))/gm;
  for (const match of plain.matchAll(references)) {
    const [, direct, slash] = match;
    const name = direct ?? slash;
    if (published.has(name)) continue;
    if (
      slash &&
      (nonSkills.has(name) ||
        (dashboard && ["session", "content"].includes(name)))
    )
      continue;
    const suffix = plain.slice(match.index + match[0].length);
    if (/^(?:\/[\w./-]*)?`? \(since retired\)/.test(suffix)) continue;
    problems.push(file + ": /" + name);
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

it("checks current claims and all commands in both copies of Journey", () => {
  const text =
    "# Engineering Journey\n16 skills and `/invented-skill`\n## What's Next\n60+ skills";
  for (const file of ["content/golems/journey.md", "content/golems/llm.md"]) {
    expect(violations(file, text)).toEqual([
      file + ": 60+ skills",
      file + ": /invented-skill",
    ]);
  }
});

it("checks paths, absolute links and commands unless directly marked retired", () => {
  for (const ref of [
    "golem-powers/fake/",
    "https://github.com/EtanHey/golems/tree/master/skills/golem-powers/fake",
    "https://etanheyman.com/golems/skills/fake",
    "/fake:",
    "/content",
    "/session",
    "/fake later (since retired)",
  ]) {
    expect(violations("skills.md", ref)).toHaveLength(1);
  }
  expect(
    violations(
      "skills.md",
      "`/fake` (since retired) and `golem-powers/fake/` (since retired)",
    ),
  ).toEqual([]);
});

it("requires the retirement note in the same Journey entry", () => {
  const heading =
    "### Standing-preference binding (coach + presentation-builder)";
  const note = "`/presentation-builder` (since retired)";
  const file = "content/golems/journey.md";
  expect(
    violations(file, [heading, "### Other", note].join("\n")),
  ).toHaveLength(1);
  expect(violations(file, [heading, note].join("\n"))).toEqual([]);
});
