import { posix } from "node:path";

export function docHref(slug: string, href: string, published: Set<string>) {
  if (/^(?:https?:|mailto:|#|\/)/.test(href)) return href;
  const [path, suffix = ""] = href.split(/([?#].*)/u, 2);
  const target = posix.join(posix.dirname(slug), path).replace(/\.md$/, "");
  return published.has(target) ? `/golems/docs/${target}${suffix}` : null;
}

// A few section titles changed since the published SKILL.md snapshot.
const renamedSections = new Map([
  ["skills/golem-powers/pr-loop/references/pr-creation.md#merge-authority", "merge-authority-etans-ruling-2026-08-04--mechanism-not-prose"],
  ["skills/golem-powers/pr-loop/references/review-loop.md#8a2--the-cursor-diff-pass-is-read-only", "8a2--retired-cursor-endpoint"],
  ["skills/golem-powers/research-lifecycle/references/coordinator.md#api-key-section-verifiers", "visible-section-verifiers"],
]);

// AIDEV-NOTE: SKILL.md links are relative to each skill's source directory.
// Several skills use the same filename for entirely different documents.
export function skillHref(name: string, href: string) {
  if (/^(?:https?:|mailto:|#|\/)/.test(href)) return href;
  const [path, suffix = ""] = href.split(/([?#].*)/u, 2);
  const target = posix.join("skills/golem-powers", name, path);
  if (target.startsWith("../")) return null;
  if (target.startsWith("skills/golem-powers/audio-dashboard/")) {
    // The public audio-dashboard directory contains only the entry point.
    if (target !== "skills/golem-powers/audio-dashboard/SKILL.md") return null;
  }
  const renamed = renamedSections.get(target + suffix);
  const kind = path.endsWith("/") ? "tree" : "blob";
  return `https://github.com/EtanHey/golems/${kind}/master/${target}${renamed ? "#" + renamed : suffix}`;
}
