import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { getArchitectureData } from "@/app/(portfolio)/projects/[slug]/architecture-config";
import { getFeaturesData } from "@/app/(portfolio)/projects/[slug]/features-config";
import { getGettingStartedData } from "@/app/(portfolio)/projects/[slug]/getting-started-config";
import { getProjectShowcaseConfig } from "@/app/(portfolio)/projects/[slug]/project-showcase-config";

// AIDEV-NOTE: edge-tts is Microsoft's online voice, Wispr Flow is a cloud recognizer and BrainLayer can
// back up to Drive. A flat "no cloud" is false for both projects and "never leaves" holds only for
// microphone audio, in a sentence that names the exception.
const CLAIM =
  /\b(?:no|zero|without)\s+(?:any\s+)?cloud\b(?! required)|\bno data\s+(?:\w+\s+)?leav|\bnothing\s+(?:\w+\s+)?leav|\bnever leaves? (?:the|your|this) (?:machine|mac|device|computer)\b|\beverything (?:runs|stays|is) (?:fully )?local/i;
const AUDIO_EXCEPTION = /\baudio\b.*\b(?:except|unless|only if|only when)\b/i;
const falseClaims = (text: string) =>
  text.split(/(?<=[.!?])\s+/).filter((s) => CLAIM.test(s) && !AUDIO_EXCEPTION.test(s));

const strings = (value: unknown): string[] =>
  typeof value === "string"
    ? [value]
    : value && typeof value === "object"
      ? Object.values(value).flatMap(strings)
      : [];

const configs = (slug: string) => [
  getProjectShowcaseConfig(slug),
  getFeaturesData(slug),
  getArchitectureData(slug),
  getGettingStartedData(slug),
];

// Only the new text of an UPDATE counts: its WHERE holds the old one, and comments hold the way back.
const migrationTexts = (sql: string) =>
  sql
    .replace(/^--.*$/gm, "")
    .split(/;\s*$/m)
    .filter((s) => /slug = '(?:voicelayer|brainlayer)'/.test(s))
    .map((s) => s.slice(s.indexOf("SET "), s.search(/^WHERE /m)));

describe("what leaves your machine", () => {
  it.each(["voicelayer", "brainlayer"])("%s configs make no flat no-cloud claim", (slug) => {
    expect(configs(slug)).not.toContain(null);
    expect(strings(configs(slug)).flatMap(falseClaims)).toEqual([]);
  });

  it("never calls edge-tts local", () => {
    const cards = getProjectShowcaseConfig("voicelayer")?.features ?? [];
    const edge = cards.filter((card) => /edge-tts/i.test(card.title));
    expect(edge).toHaveLength(1);
    expect(edge[0].description).not.toMatch(/\blocal(?:ly)?\b/i);
  });

  it("the newest VoiceLayer and BrainLayer migration makes none either", () => {
    const dir = "supabase/migrations/";
    const newest = readdirSync(dir)
      .sort()
      .map((file) => migrationTexts(readFileSync(dir + file, "utf8")))
      .filter((texts) => texts.length > 0)
      .at(-1);
    expect(newest?.length).toBeGreaterThan(0);
    expect(newest?.flatMap(falseClaims)).toEqual([]);
  });

  it("finds the sentences this guard was written for, and lets a named audio exception through", () => {
    for (const old of [
      "Everything runs locally with zero cloud APIs.",
      "No cloud APIs, no data leaving your machine.",
      "No Docker, no database servers, no cloud accounts.",
      "Processing runs locally — no data leaves your machine.",
      "Zero cloud dependency.",
      "Your data never leaves your machine.",
      "Recordings never leave the device.",
      "No data leaves your machine unless you set a Wispr Flow key.",
    ])
      expect(falseClaims(old)).toEqual([old]);
    for (const verb of ["stays on", "never leaves"])
      expect(falseClaims(`Your audio ${verb} your machine unless you set a Wispr Flow key.`)).toEqual([]);
  });
});
