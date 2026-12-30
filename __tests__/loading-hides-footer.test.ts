import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import AboutLoading from "../app/(portfolio)/about/loading";
import ContactLoading from "../app/(portfolio)/contact/loading";
import Loading from "../app/(portfolio)/loading";

// The mark and the class only work as a pair. e2e/loading-footer.spec.ts checks
// in a browser that the footer really stays away and never jumps.
describe("portfolio loading screens", () => {
  it.each([
    ["shared", Loading],
    ["about", AboutLoading],
    ["contact", ContactLoading],
  ])("%s carries the mark that hides the footer", (_name, Screen) => {
    expect(renderToStaticMarkup(createElement(Screen))).toMatch(
      /^<div data-page-loading="true"/,
    );
  });

  it.each(["Footer.tsx", "navigation/mobileBgCover.tsx"])(
    "%s hides while that mark is in the document",
    (file) => {
      expect(readFileSync(`app/components/${file}`, "utf-8")).toContain(
        "[body:has([data-page-loading])_&]:hidden",
      );
    },
  );
});
