"use client";

import { useState, type ReactNode } from "react";
import styles from "./ConnectionExplorer.module.css";

const routes = {
  VoiceLayer: "Voice",
  BrainLayer: "Memory",
  cmuxLayer: "Orchestrate",
};

type Product = keyof typeof routes;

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
  const [instant, setInstant] = useState(false);

  function control(product: Product) {
    return (
      <button
        type="button"
        className={styles.control}
        data-product={product}
        aria-pressed={active === product}
        onClick={(event) => {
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
      data-selected={active}
      data-instant={instant}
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
      <div className="mb-10 grid grid-cols-1 items-stretch gap-3 sm:grid-cols-3">
        {children}
      </div>
    </div>
  );
}
