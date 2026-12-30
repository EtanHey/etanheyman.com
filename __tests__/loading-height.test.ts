import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import AboutLoading from "../app/(portfolio)/about/loading";
import ContactLoading from "../app/(portfolio)/contact/loading";
import Loading from "../app/(portfolio)/loading";

describe("portfolio loading screens", () => {
  it.each([
    ["shared", Loading],
    ["about", AboutLoading],
    ["contact", ContactLoading],
  ])("%s keeps the footer below the screen", (_name, Screen) => {
    // A fixed element takes no space, so the outermost one must hold the height.
    const outer = renderToStaticMarkup(createElement(Screen)).match(
      /^<div class="([^"]*)"/,
    )?.[1];
    expect(outer?.split(" ")).toContain("min-h-screen");
    expect(outer?.split(" ")).not.toContain("fixed");
  });
});
