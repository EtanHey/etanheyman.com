"use client";

import {
  useLayoutEffect,
  useRef,
  type MouseEvent,
  type ReactNode,
} from "react";
import { animateProject, measureProject } from "./project-flight";

interface Trip {
  destination: "card" | "heading";
  list: string;
  detail: string;
  scroll: number;
  detailScroll?: number;
  motion: boolean;
  from?: ReturnType<typeof measureProject>;
}

// AIDEV-NOTE: One handoff between the two mounts. Next owns the link, history,
// and focus. Never hold the current page or start a timer waiting for a route.
let pending: Trip | undefined;

function departure(element: HTMLElement, motion: boolean) {
  if (
    !motion ||
    typeof element.animate !== "function" ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    return;
  return measureProject(element);
}

export function rememberProject(event: MouseEvent<HTMLAnchorElement>) {
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  )
    return;
  const link = event.currentTarget;
  const panel = link.querySelector<HTMLElement>("[data-project-panel]");
  if (!panel) return;
  const motion = event.detail > 0;
  pending = {
    destination: "heading",
    list: location.href,
    detail: link.href,
    scroll: scrollY,
    motion,
    from: departure(panel, motion),
  };
}

export function useProjectPanel(
  role: "card" | "heading",
  onHover?: (active: boolean) => void,
  onReturn?: (returned: boolean) => void,
) {
  const back = role === "card";
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const trip = pending;
    const panel = ref.current;
    if (
      !trip ||
      trip.destination !== role ||
      !panel ||
      location.href !== (back ? trip.list : trip.detail)
    )
      return;
    if (back && panel.closest("a")?.href !== trip.detail) return;

    if (back) onReturn?.(true);
    const controller = new AbortController();
    const { signal } = controller;
    let arrival: Trip["from"];
    // Let Next's parent layout effect finish scrolling, still before paint.
    queueMicrotask(() => {
      if (signal.aborted || pending !== trip) return;
      pending = undefined;
      const top = back ? trip.scroll : trip.detailScroll;
      if (top !== undefined) window.scrollTo({ top, behavior: "instant" });
      // A stationary pointer can re-enter the card without a mouseenter event.
      if (back && onHover && matchMedia("(hover: hover)").matches) {
        requestAnimationFrame(() => {
          if (!signal.aborted && panel.closest("a")?.matches(":hover"))
            onHover(true);
        });
      }
      const from = trip.from;
      trip.from = undefined;
      arrival = departure(panel, trip.motion);
      if (from && arrival)
        animateProject(trip.detail, trip.list, from, arrival, back);
    });

    // On a history traversal the address has already changed at unmount.
    // Read the outgoing DOM here: Next can commit before a popstate listener runs.
    let keyboard = false;
    window.addEventListener(
      "keydown",
      () => {
        keyboard = true;
      },
      { signal },
    );
    window.addEventListener(
      "pointerdown",
      () => {
        keyboard = false;
      },
      { signal },
    );
    return () => {
      controller.abort();
      if (pending || location.href !== (back ? trip.detail : trip.list)) return;
      // The project's sticky subnav may already have unmounted by now.
      // Keep the painted coordinates while the viewport is unchanged.
      const unchanged =
        arrival?.viewport === innerWidth && arrival.scroll === scrollY;
      pending = {
        ...trip,
        destination: back ? "heading" : "card",
        scroll: back ? scrollY : trip.scroll,
        detailScroll: back ? trip.detailScroll : scrollY,
        from: keyboard
          ? undefined
          : unchanged
            ? arrival
            : departure(panel, trip.motion),
      };
    };
  }, [back, onHover, onReturn, role]);
  return ref;
}

export function ProjectHeading({ children }: { children: ReactNode }) {
  const ref = useProjectPanel("heading");
  return (
    <div ref={ref} className="flex-1" data-project-heading>
      {children}
    </div>
  );
}
