import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";

const docs = "content/golems";
const published = [
  "app/(golems)/golems/lib/skills-manifest.json",
  "public/llms.txt",
  ...readdirSync(docs, { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(".md") && !file.startsWith("_archived/"))
    .map((file) => join(docs, file)),
];

it("publishes GitHub links without unresolved owner placeholders", () => {
  const placeholder = /\bgithub\.com\/(?:\{GITHUB_USER\}|YOUR_USERNAME)\//i;
  const broken = published.filter((file) =>
    placeholder.test(readFileSync(file, "utf8")),
  );
  expect(broken).toEqual([]);
});
