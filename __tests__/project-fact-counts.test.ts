import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { getArchitectureData } from "@/app/(portfolio)/projects/[slug]/architecture-config";
import { getFeaturesData } from "@/app/(portfolio)/projects/[slug]/features-config";
import { getGettingStartedData } from "@/app/(portfolio)/projects/[slug]/getting-started-config";
import { getProjectShowcaseConfig } from "@/app/(portfolio)/projects/[slug]/project-showcase-config";

// AIDEV-NOTE: Counts of tests, tools, chunks and modes change with every release of the projects, and
// nobody updates them here. This reads the SOURCE of the pages, so a number filled in from a generated
// file (`${skillStats.count} skills`) passes and a typed one fails. Name the things instead of counting them.
const UNIT = "(?:test files|tests|tools|chunks|modes|assertions)";
const NUMBER = "(?:\\d+(?:,\\d{3})*(?:\\.\\d+)?[KM]?\\+?|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)";
const WORDS = "(?:[a-z][a-z0-9/-]*\\s+){0,3}";
// "Python 3.11 supports these tools" names a version, not a count.
const START = "(?<![\\w.,$#-])(?<!\\b(?:Python|Node(?:\\.js)?|macOS|SQLite|Swift|version)\\s)";
const COUNTS = [
  // "14 MCP tools", "284,000+ conversation chunks", "Two tools"
  `${START}${NUMBER}[\\s-]+(?:[+&]\\s*)?${WORDS}${UNIT}\\b`,
  // "3-mode ingestion", "a 12-tool server"
  `${START}${NUMBER}-(?:test|tool|chunk|mode)\\b`,
  // "Tests passing (47/47)", "Tests: 1,179"
  `\\b${UNIT}(?:\\s+(?:passing|passed|pass|total|count))?\\s*[:(=]+\\s*\\d`,
  // A typed number hidden in an expression: `{stats.tools + 11 + 22} tools`
  `\\+\\s*\\d+\\s*\\}\\s*${WORDS}${UNIT}\\b`,
].map((source) => new RegExp(source, "gi"));
// `{ value: 12, label: "MCP tools" }`
const STAT = /\{[^{}]*\bvalue:\s*["'`]?\d[^{}]*\}/g;
const STAT_LABEL = new RegExp(`\\blabel:\\s*["'\`][^"'\`]*\\b${UNIT}\\b`, "i");

// A markdown column headed "Tools" or "Tests" that holds bare numbers.
const tableCounts = (text: string) => {
  const found: string[] = [];
  let counted: number[] | null = null;
  for (const line of text.split("\n")) {
    if (!line.trim().startsWith("|")) {
      counted = null;
      continue;
    }
    const cells = line.split("|").map((cell) => cell.replace(/[*`]/g, "").trim());
    if (!counted)
      counted = cells.flatMap((cell, i) => (new RegExp(`\\b${UNIT}\\b`, "i").test(cell) ? [i] : []));
    else if (counted.some((i) => /^[~+]?\d/.test(cells[i] ?? ""))) found.push(line.trim());
  }
  return found;
};

const typedCounts = (source: string) => {
  // Terminal demos colour their text with escape codes, and markdown puts ** or ` around numbers.
  const text = source.replace(/\\x1b\[[\d;]*m/g, "").replace(/\*\*|`/g, "");
  return [
    ...COUNTS.flatMap((pattern) => text.match(pattern) ?? []),
    ...(text.match(STAT) ?? []).filter((stat) => STAT_LABEL.test(stat)),
    ...tableCounts(text),
  ].map((hit) => hit.replace(/\s+/g, " "));
};

const files = (dir: string, wanted: RegExp) =>
  (readdirSync(dir, { recursive: true }) as string[])
    .filter((file) => wanted.test(file) && !/(?:^|\/)(?:_archived|__tests__)\//.test(file))
    .map((file) => `${dir}/${file}`);

const PAGES = [
  ...files("app/(portfolio)", /\.tsx?$/),
  ...files("app/(golems)/golems", /\.tsx?$/),
  ...files("app/components", /\.tsx$/),
  ...files("content/golems", /\.md$/),
  "public/llms.txt",
];

describe("hand-typed counts on the project pages", () => {
  it("reads the showcase config, the project tabs and the docs", () => {
    for (const page of [
      "app/(portfolio)/projects/[slug]/project-showcase-config.ts",
      "app/(portfolio)/projects/[slug]/terminal-showcase-config.ts",
      "app/components/GolemsEcosystem.tsx",
      "content/golems/mcp-tools.md",
      "content/golems/packages/zikaron.md",
    ])
      expect(PAGES).toContain(page);
  });

  it.each(PAGES)("%s states none", (page) => {
    expect(typedCounts(readFileSync(page, "utf8"))).toEqual([]);
  });

  it("finds the lines this guard was written for", () => {
    for (const old of [
      "14 MCP tools organized into an Intelligence Layer",
      'title: "12 MCP Tools",',
      "268K+ chunks",
      "268,000+ conversation chunks indexed from 9 projects",
      "**313K+** deduplicated chunks",
      "75 tests, 7 MCP tools",
      "5 voice modes",
      "auto-mode detection. 359 tests.",
      "3-mode ingestion",
      "Two tools, auto-mode detection",
      "\\x1b[90m·\\x1b[0m  284,000+ chunks indexed",
      "Tests passing (47/47)",
      "{golemsStats.brainlayer.mcpTools + 11 + 22} tools.",
      '{ value: 284, suffix: "K+", label: "Indexed chunks" }',
      "| Server | Tools |\n|---|---|\n| brainlayer | 12 |",
    ])
      expect(typedCounts(old), old).not.toEqual([]);
  });

  it("lets generated numbers, list numbers and settings through", () => {
    for (const fine of [
      "`${skillStats.count} skills`",
      "`${golemsStats.brainlayer.chunksDisplay} chunks`",
      "3. Chunk the text\n4. Run tests",
      "targeting about 2,000 characters per chunk",
      "{ value: 5, label: \"Supported CLIs\" }",
      "bge-large 1024-dim",
      "Python 3.11 supports these tools",
      "| Tool | Use |\n|---|---|\n| brain_search | 1. Find |",
    ])
      expect(typedCounts(fine), fine).toEqual([]);
  });
});

// Claude Code loads MCP servers from ~/.claude.json (user) or a repository's .mcp.json, under `mcpServers`.
// https://code.claude.com/docs/en/mcp#configuration-scopes
const misplacedServers = (json: unknown, path: string[] = []): string[] => {
  if (!(json instanceof Object) || Array.isArray(json)) return [];
  if ("command" in json || "url" in json)
    return path.length === 2 && path[0] === "mcpServers" ? [] : [path.join(".") || "(top level)"];
  return Object.entries(json).flatMap(([key, value]) => misplacedServers(value, [...path, key]));
};
const wrongMcpFile = (text: string) => [
  ...(text.match(/\.claude\/\.?mcp\.json/g) ?? []),
  // settings.json is a real file for other settings, so only a mention next to MCP counts.
  ...[...text.matchAll(/\.claude\/settings(?:\.local)?\.json/g)]
    .filter(({ index }) => /\bMCP\b|mcpServers/i.test(text.slice(Math.max(0, index - 200), index + 200)))
    .map(([file]) => file),
];

describe("JSON a visitor copies", () => {
  const SLUGS = ["brainlayer", "voicelayer", "cmuxlayer", "whatsapp-mcp", "golems"];
  const snippets = SLUGS.flatMap((slug) => [
    ...(getGettingStartedData(slug) ?? [])
      .filter((step) => step.language === "json")
      .map((step) => [`${slug} docs, step ${step.step}`, step.command ?? ""]),
    ...[...(getFeaturesData(slug) ?? []), ...(getArchitectureData(slug) ?? [])]
      .filter((section) => section.codeExample?.language === "json")
      .map((section) => [`${slug}, ${section.title}`, section.codeExample?.code ?? ""]),
    // page.tsx colours every tab named "MCP" or "Config" as JSON.
    ...(getProjectShowcaseConfig(slug)?.installTabs ?? [])
      .filter((tab) => /mcp|config|json/i.test(tab.label))
      .map((tab) => [`${slug}, tab ${tab.label}`, tab.command]),
  ]);

  it("covers the docs steps, the code examples and the install tabs", () => {
    expect(snippets.map(([where]) => where)).toEqual(
      expect.arrayContaining([
        expect.stringMatching(/^brainlayer docs, step/),
        "voicelayer, Local Speech-to-Text",
        "brainlayer, tab MCP Config",
      ]),
    );
  });

  it.each(snippets)("%s parses", (_where, code) => {
    expect(() => JSON.parse(code)).not.toThrow();
  });

  it.each(snippets)("%s puts its servers under mcpServers", (_where, code) => {
    expect(misplacedServers(JSON.parse(code))).toEqual([]);
  });

  it.each(files("content/golems", /\.md$/))("%s puts its servers under mcpServers", (page) => {
    const examples = [...readFileSync(page, "utf8").matchAll(/```json\n([\s\S]*?)```/g)];
    expect(examples.flatMap(([, code]) => misplacedServers(JSON.parse(code)))).toEqual([]);
  });

  it("finds a renamed and a missing wrapper", () => {
    const server = { brainlayer: { command: "bridge" } };
    expect(misplacedServers({ mcpServers: server })).toEqual([]);
    expect(misplacedServers({ servers: server })).toEqual(["servers.brainlayer"]);
    expect(misplacedServers(server)).toEqual(["brainlayer"]);
    expect(misplacedServers(server.brainlayer)).toEqual(["(top level)"]);
  });

  it.each(PAGES)("%s sends MCP servers to no wrong file", (page) => {
    expect(wrongMcpFile(readFileSync(page, "utf8"))).toEqual([]);
  });

  it("knows the wrong files from the right ones", () => {
    expect(wrongMcpFile("Add cmuxlayer to your MCP configuration (~/.claude/settings.json).")).not.toEqual([]);
    expect(wrongMcpFile("Other servers are configured globally in `~/.claude/.mcp.json`.")).not.toEqual([]);
    expect(wrongMcpFile("MCP servers go in ~/.claude.json, or in the repository's .mcp.json.")).toEqual([]);
    expect(wrongMcpFile("Permission rules live in ~/.claude/settings.json.")).toEqual([]);
  });
});
