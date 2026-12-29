"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import styles from "./ConnectionExplorer.module.css";

const routes = {
  VoiceLayer: "Voice",
  BrainLayer: "Memory",
  cmuxLayer: "Orchestrate",
};

type Product = keyof typeof routes;

// One wait for starting a card preview and for ending it.
const PREVIEW_WAIT = 120;

function cardAt(target: EventTarget | null) {
  if (!(target instanceof Element)) return null;
  const name =
    target.closest<HTMLAnchorElement>("a[data-product]")?.dataset.product;
  return name && Object.hasOwn(routes, name) ? (name as Product) : null;
}

// AIDEV-NOTE: The map and cards have different orders. Keep one selection
// by product name across both layouts. The SVG and links stay server-rendered.
export default function ConnectionExplorer({
  diagram,
  children,
}: {
  diagram: ReactNode;
  children: ReactNode;
}) {
  const [active, setActive] = useState<Product | null>(null);
  const [hovered, setHovered] = useState<Product | null>(null);
  const [focused, setFocused] = useState<Product | null>(null);
  const [instant, setInstant] = useState(false);
  const wait = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(wait.current), []);

  function clearPreview() {
    window.clearTimeout(wait.current);
    setHovered(null);
    // Restore a pinned route without replaying its entire trace.
    if (hovered && active) setInstant(true);
  }

  function control(product: Product) {
    return (
      <button
        type="button"
        className={styles.control}
        data-product={product}
        aria-pressed={active === product}
        onClick={(event) => {
          clearPreview();
          setFocused(null);
          // Keyboard and assistive activation have no pointer click count.
          setInstant(event.detail === 0);
          setActive((previous) => (previous === product ? null : product));
        }}
      >
        {routes[product]}
      </button>
    );
  }

  function arrow(product: Product) {
    return (
      <span
        aria-hidden="true"
        data-arrow={product}
        data-product={product}
        className="sm:hidden"
      >
        &rarr;
      </span>
    );
  }

  return (
    <div
      className={styles.explorer}
      data-selected={focused ?? hovered ?? active}
      data-preview={focused ?? hovered}
      data-instant={focused !== null || instant}
    >
      <div
        role="group"
        aria-label="Trace a connection"
        className="-mt-5 mb-3 flex flex-col items-center text-sm font-bold text-[#f0ebe0] sm:absolute sm:inset-x-0 sm:-top-6 sm:my-0 sm:flex-row sm:justify-center sm:gap-3 sm:font-mono sm:text-[0.8125rem]"
      >
        <div className="flex items-center gap-2 sm:contents">
          {control("VoiceLayer")}
          {arrow("VoiceLayer")}
          <span className="sm:hidden">Claude</span>
          {arrow("BrainLayer")}
          {control("BrainLayer")}
        </div>
        <div className="flex items-center gap-2 sm:contents">
          <span className="sm:hidden">Claude</span>
          {arrow("cmuxLayer")}
          {control("cmuxLayer")}
        </div>
      </div>
      <div className="mb-10 hidden sm:block">{diagram}</div>
      {/* AIDEV-NOTE: Preview never changes the pressed word. Keep keyboard
          focus ahead of a parked pointer and ignore moves inside one link.
          One preview lasts until the next takes over, so the pressed route
          never shows between two cards or in the gap that separates them. */}
      <div
        className="mb-10 grid grid-cols-1 items-stretch gap-3 sm:grid-cols-3"
        onPointerOver={(event) => {
          const product = cardAt(event.target);
          if (
            !product ||
            product === cardAt(event.relatedTarget) ||
            event.pointerType === "touch" ||
            !window.matchMedia("(hover: hover) and (pointer: fine)").matches
          )
            return;
          window.clearTimeout(wait.current);
          wait.current = window.setTimeout(() => {
            setInstant(false);
            setHovered(product);
          }, PREVIEW_WAIT);
        }}
        onPointerOut={(event) => {
          if (
            event.pointerType === "touch" ||
            !cardAt(event.target) ||
            cardAt(event.relatedTarget)
          )
            return;
          window.clearTimeout(wait.current);
          wait.current = window.setTimeout(clearPreview, PREVIEW_WAIT);
        }}
        onPointerCancel={clearPreview}
        onFocus={(event) => {
          if (event.target.matches(":focus-visible")) {
            clearPreview();
            setFocused(cardAt(event.target));
          }
        }}
        onBlur={() => {
          setFocused(null);
          setInstant(true);
        }}
      >
        {children}
      </div>
    </div>
  );
}
