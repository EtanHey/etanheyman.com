"use client";

import {
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Wrench, Check, ChevronDown, ChevronRight } from "lucide-react";

/* ── Types ────────────────────────────────────────────────── */

type ConversationMessage =
  | { type: "user"; text: string }
  | { type: "tool_call"; name: string; params: Record<string, string> }
  | { type: "tool_result"; lines: string[] }
  | { type: "assistant"; text: string };

interface ClaudeUIMockupProps {
  /** Accent color for tool calls and highlights */
  accentColor?: string;
  /** Play the introductory source flight on the built-in transcript. */
  autoplay?: boolean;
  /** Conversation script to render */
  messages?: ConversationMessage[];
}

/* ── Default conversation ─────────────────────────────────── */

const DEFAULT_MESSAGES: ConversationMessage[] = [
  {
    type: "user",
    text: "How did I implement the auth middleware?",
  },
  {
    type: "tool_call",
    name: "brain_search",
    params: {
      query: '"auth middleware implementation"',
      project: '"golems"',
    },
  },
  {
    type: "tool_result",
    lines: [
      "Found 8 results across 2 projects",
      "",
      "#1  JWT middleware in shared/auth.ts",
      "    Score: 0.91 \u00b7 Importance: 8 \u00b7 Intent: implementing",
      '    "Created verifyToken() with RS256 + refresh rotation..."',
      "",
      "#2  RLS policies for user tables",
      "    Score: 0.86 \u00b7 Importance: 7 \u00b7 Intent: configuring",
    ],
  },
  {
    type: "assistant",
    text: "Based on your codebase history, you implemented JWT auth middleware in `shared/auth.ts` on Feb 12. The pattern uses RS256 signing with refresh token rotation. The middleware calls `verifyToken()` which checks the Supabase JWT and extracts the user ID for downstream handlers.",
  },
];

const defaultResults = DEFAULT_MESSAGES.find(
  (message) => message.type === "tool_result",
)!.lines;
const secondResult = defaultResults.findIndex((line) => line.startsWith("#2 "));

type Reference = {
  key: string;
  term: string;
  row: string;
  offset: number;
};

function parts(text: string) {
  return text.split(/(`[^`]+`)/g);
}

// AIDEV-NOTE: The example is a transcript. A citation needs one whole,
// literal match in the results preceding this answer, within this turn.
function references(messages: ConversationMessage[]) {
  const pairs: Reference[] = [];
  let rows: { row: string; line: string }[] = [];
  messages.forEach((message, i) => {
    if (message.type === "user") rows = [];
    if (message.type === "tool_result") {
      message.lines.forEach((line, j) => rows.push({ row: i + "-" + j, line }));
    }
    if (message.type !== "assistant") return;
    const chunks = parts(message.text);
    chunks.forEach((chunk, j) => {
      if (j % 2 === 0 || chunks.indexOf(chunk) !== chunks.lastIndexOf(chunk))
        return;
      const term = chunk.slice(1, -1);
      if (!term.trim()) return;
      const hits: Reference[] = [];
      for (const { row, line } of rows) {
        for (
          let at = line.indexOf(term);
          at >= 0;
          at = line.indexOf(term, at + 1)
        ) {
          const before = line.slice(0, at);
          const after = line.slice(at + term.length);
          if (
            /[\p{L}\p{N}_$./-]$/u.test(before) ||
            /^(?:[\p{L}\p{N}_$/-]|\.\w)/u.test(after)
          )
            continue;
          hits.push({ key: i + "-" + j, term, row, offset: at });
        }
      }
      if (hits.length === 1) pairs.push(hits[0]);
    });
    rows = [];
  });
  return pairs.filter(
    (a) =>
      !pairs.some(
        (b) =>
          a !== b &&
          a.row === b.row &&
          a.offset < b.offset + b.term.length &&
          b.offset < a.offset + a.term.length,
      ),
  );
}

const travel = "cubic-bezier(0.77, 0, 0.175, 1)";

function fragment(node: Element | null) {
  if (!node) return;
  const range = document.createRange();
  range.selectNodeContents(node);
  const rects = range.getClientRects();
  if (rects.length === 1 && rects[0].width && rects[0].height) return rects[0];
}

// Keep the real button in flow and hit-testable throughout the flight.
function fly(
  root: HTMLElement,
  interrupted?: { rect: DOMRect; opacity: number },
) {
  const button = root.querySelector<HTMLButtonElement>(
    "button[aria-pressed=true]",
  );
  const code = button?.querySelector("code");
  const from =
    interrupted?.rect ?? fragment(root.querySelector("[data-source]"));
  const to = fragment(code ?? null);
  if (!button || !code || !from || !to) return;

  // Preserve inline code padding, baseline and the button's decoration.
  // Lay the copy out at its final position so landing needs no translation.
  const copy = button.cloneNode(true) as HTMLButtonElement;
  copy.inert = true;
  copy.setAttribute("aria-hidden", "true");
  copy.removeAttribute("aria-pressed");
  copy.removeAttribute("aria-describedby");
  copy.removeAttribute("aria-label");
  const bounds = button.getBoundingClientRect();
  const parent = root.getBoundingClientRect();
  Object.assign(copy.style, {
    position: "absolute",
    pointerEvents: "none",
    left: `${bounds.left - parent.left}px`,
    top: `${bounds.top - parent.top}px`,
    width: `${bounds.width}px`,
    transformOrigin: `${to.left - bounds.left}px ${to.top - bounds.top}px`,
    textDecorationStyle: getComputedStyle(button).textDecorationStyle,
  });
  button.after(copy);
  const chip = copy.querySelector("code")!;
  // Paint the same accent over the answer surface even while crossing text.
  const tint = chip.style.backgroundColor;
  chip.style.background = `linear-gradient(${tint}, ${tint}), #0d0d0d`;
  button.style.opacity = "0";
  root.toggleAttribute("data-departing", !interrupted?.opacity);
  const animation = copy.animate(
    [
      {
        transform: `translate(${from.x - to.x}px, ${from.y - to.y}px) scale(${from.width / to.width}, ${from.height / to.height})`,
      },
      { transform: "none" },
    ],
    { duration: 420, easing: travel, fill: "forwards" },
  );
  // Keep only the source visible until the copy has moved off its origin.
  // A translucent overlap would superimpose two sets of letters.
  const reveal = copy.animate(
    [{ opacity: interrupted?.opacity ?? 0 }, { opacity: 1 }],
    { duration: 105, easing: "step-end", fill: "forwards" },
  );
  reveal.onfinish = () => root.removeAttribute("data-departing");
  const stop = () => {
    animation.onfinish = null;
    animation.cancel();
    reveal.onfinish = null;
    reveal.cancel();
    copy.remove();
    root.removeAttribute("data-departing");
    button.style.removeProperty("opacity");
  };
  animation.onfinish = stop;
  return { chip, copy, stop };
}

function useTrace(selected: string | null, autoplay: boolean) {
  const transcript = useRef<HTMLDivElement>(null);
  const interacted = useRef(false);
  const animateNext = useRef(false);
  const flight = useRef<ReturnType<typeof fly>>(undefined);
  useLayoutEffect(() => {
    const root = transcript.current!;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const settle = () => {
      flight.current?.stop();
      flight.current = undefined;
      root.removeAttribute("data-transition");
    };
    const input = () => {
      interacted.current = true;
    };
    const keyboard = () => {
      input();
      settle();
    };
    const resize = new ResizeObserver(() => {
      if (root.clientWidth !== width || root.clientHeight !== height) settle();
      width = root.clientWidth;
      height = root.clientHeight;
    });
    let width = root.clientWidth,
      height = root.clientHeight;
    resize.observe(root);
    root.addEventListener("pointerdown", input);
    root.addEventListener("keydown", keyboard);
    root.addEventListener("focusin", input);
    reduced.addEventListener("change", keyboard);
    document.fonts.addEventListener("loadingdone", settle);
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || entry.intersectionRatio < 0.99) return;
        observer.disconnect();
        if (interacted.current || reduced.matches) return;
        interacted.current = true;
        flight.current = fly(root);
      },
      { threshold: 0.99 },
    );
    if (autoplay && !reduced.matches) observer.observe(root);
    return () => {
      observer.disconnect();
      resize.disconnect();
      root.removeEventListener("pointerdown", input);
      root.removeEventListener("keydown", keyboard);
      root.removeEventListener("focusin", input);
      reduced.removeEventListener("change", keyboard);
      document.fonts.removeEventListener("loadingdone", settle);
      settle();
    };
  }, [autoplay]);

  useLayoutEffect(() => {
    const previous = flight.current;
    const rect = previous?.chip.isConnected
      ? fragment(previous.chip)
      : undefined;
    const origin =
      previous && rect
        ? { rect, opacity: Number(getComputedStyle(previous.copy).opacity) }
        : undefined;
    previous?.stop();
    flight.current =
      selected && animateNext.current
        ? fly(transcript.current!, origin)
        : undefined;
    animateNext.current = false;
  }, [selected]);

  function activate(pointer: boolean) {
    interacted.current = true;
    animateNext.current =
      pointer && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    transcript.current?.toggleAttribute("data-transition", animateNext.current);
  }
  return { transcript, activate };
}

function UserMessage({
  text,
  accentColor,
}: {
  text: string;
  accentColor: string;
}) {
  return (
    <div className="flex gap-2 py-2">
      <span
        className="shrink-0 font-mono text-xs font-bold md:text-[0.76rem]"
        style={{ color: accentColor }}
      >
        &gt;
      </span>
      <span className="font-mono text-xs text-[#e0e0e0] md:text-[0.76rem]">
        {text}
      </span>
    </div>
  );
}

function ToolCallBlock({
  name,
  params,
  accentColor,
}: {
  name: string;
  params: Record<string, string>;
  accentColor: string;
}) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div
      className="my-2 overflow-hidden rounded-lg"
      style={{
        borderLeft: `2px solid ${accentColor}33`,
        backgroundColor: `${accentColor}06`,
      }}
    >
      <button
        type="button"
        aria-expanded={!collapsed}
        className="flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left transition-colors"
        style={{ backgroundColor: `${accentColor}08` }}
        onClick={() => setCollapsed(!collapsed)}
      >
        <Wrench className="h-3 w-3 shrink-0" style={{ color: accentColor }} />
        <span
          className="font-mono text-[0.7rem] font-medium md:text-[0.73rem]"
          style={{ color: accentColor }}
        >
          {name}
        </span>
        {collapsed ? (
          <ChevronRight className="ml-auto h-3 w-3 text-[#555]" />
        ) : (
          <ChevronDown className="ml-auto h-3 w-3 text-[#555]" />
        )}
      </button>

      {!collapsed && (
        <div className="px-4 pt-1 pb-3">
          {Object.entries(params).map(([key, value]) => (
            <div
              key={key}
              className="font-mono text-[0.65rem] leading-relaxed md:text-[0.7rem]"
            >
              <span className="text-[#94A3B8]">{key}: </span>
              <span style={{ color: "#28c840" }}>{value}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ToolResultBlock({
  lines,
  rowPrefix,
  id,
  pairs,
  selected,
}: {
  lines: string[];
  rowPrefix: number;
  id: string;
  pairs: Reference[];
  selected: string | null;
}) {
  // Only the built-in sample has known result boundaries.
  const isolateFirst = lines === defaultResults && selected !== null;
  return (
    <div
      data-result
      className="my-2 overflow-hidden rounded-lg"
      style={{
        borderLeft: "2px solid #28c84033",
        backgroundColor: "#28c84006",
      }}
    >
      <div
        className="flex items-center gap-2 px-3 py-2"
        style={{ backgroundColor: "#28c84008" }}
      >
        <Check className="h-3 w-3 shrink-0 text-[#28c840]" />
        <span className="font-mono text-[0.7rem] font-medium text-[#28c840] md:text-[0.73rem]">
          Result
        </span>
      </div>

      <div className="px-4 pt-1 pb-3">
        {lines.map((line, i) => {
          const row = rowPrefix + "-" + i;
          const matches = pairs
            .filter((pair) => pair.row === row)
            .sort((a, b) => a.offset - b.offset);
          const content: ReactNode[] = [];
          let cursor = 0;
          for (const pair of matches) {
            const active = selected === pair.key;
            content.push(
              line.slice(cursor, pair.offset),
              <span
                key={pair.key}
                data-source={active ? "" : undefined}
                className={
                  active
                    ? "text-white underline decoration-2 underline-offset-2 group-data-[departing]/transcript:text-inherit group-data-[departing]/transcript:no-underline"
                    : undefined
                }
              >
                {pair.term}
              </span>,
            );
            cursor = pair.offset + pair.term.length;
          }
          return (
            <div
              key={i}
              style={{ opacity: isolateFirst && i >= secondResult ? 0.55 : 1 }}
              id={matches.length ? id + row : undefined}
              className="font-mono text-[0.65rem] leading-relaxed text-[#94A3B8] motion-safe:group-data-[transition]/transcript:transition-opacity motion-safe:group-data-[transition]/transcript:duration-[160ms] md:text-[0.7rem]"
            >
              {content}
              {line === "" ? "\u00A0" : line.slice(cursor)}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function ClaudeUIMockup({
  accentColor = "#6366F1",
  messages = DEFAULT_MESSAGES,
  autoplay = true,
}: ClaudeUIMockupProps) {
  const id = useId();
  const pairs = useMemo(() => references(messages), [messages]);
  const [choice, setChoice] = useState<Reference | undefined>(() =>
    messages === DEFAULT_MESSAGES
      ? pairs.find((pair) => pair.term === "verifyToken()")
      : undefined,
  );
  const selected =
    pairs.find(
      (pair) => choice && pair.key === choice.key && pair.term === choice.term,
    )?.key ?? null;
  const { transcript, activate } = useTrace(
    selected,
    autoplay && messages === DEFAULT_MESSAGES,
  );
  const ink = `color-mix(in srgb, ${accentColor} 68%, white)`;

  return (
    <div
      className="overflow-hidden rounded-xl shadow-[0_20px_60px_rgba(0,0,0,0.5),0_0_0_1px_rgba(255,255,255,0.03)]"
      style={{
        border: `1px solid ${accentColor}26`,
        backgroundColor: "#0d0d0d",
      }}
      role="group"
      aria-label="Claude Code conversation mockup showing BrainLayer MCP tool usage"
    >
      {/* ── Title bar ── */}
      <div
        className="flex items-center px-3 py-2"
        style={{
          backgroundColor: "#1a1a1a",
          borderBottom: `1px solid ${accentColor}0f`,
        }}
      >
        <div className="flex gap-1.5">
          <span className="block h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
          <span className="block h-2.5 w-2.5 rounded-full bg-[#ffbd2e]" />
          <span className="block h-2.5 w-2.5 rounded-full bg-[#28c840]" />
        </div>
        <span className="flex-1 text-center font-mono text-[0.72rem] text-[#555]">
          Claude Code
        </span>
        <span
          className="rounded bg-[#1a1a1a] px-1.5 py-0.5 font-mono text-[0.65rem] text-[#444]"
          style={{ border: "1px solid #333" }}
        >
          opus-4.6
        </span>
      </div>

      <div ref={transcript} className="group/transcript relative">
        <div className="space-y-1 p-4 md:px-5">
          {messages.map((msg, i) => {
            switch (msg.type) {
              case "user":
                return (
                  <UserMessage
                    key={i}
                    text={msg.text}
                    accentColor={accentColor}
                  />
                );
              case "tool_call":
                return (
                  <ToolCallBlock
                    key={i}
                    name={msg.name}
                    params={msg.params}
                    accentColor={accentColor}
                  />
                );
              case "tool_result":
                return (
                  <ToolResultBlock
                    key={i}
                    rowPrefix={i}
                    lines={msg.lines}
                    id={id}
                    pairs={pairs}
                    selected={selected}
                  />
                );
              case "assistant":
                return (
                  <div className="py-2" key={i}>
                    <p className="text-[0.72rem] leading-relaxed text-[#c0c0c0] md:text-[0.78rem]">
                      {parts(msg.text).map((part, j) => {
                        if (j % 2 === 0) return <span key={j}>{part}</span>;
                        const pair = pairs.find((p) => p.key === i + "-" + j);
                        const code = (
                          <code
                            key={j}
                            className="rounded px-1.5 py-0.5 font-mono text-[0.7rem] md:text-[0.73rem]"
                            style={{
                              color: pair ? ink : accentColor,
                              backgroundColor: `${accentColor}12`,
                            }}
                          >
                            {part.slice(1, -1)}
                          </code>
                        );
                        if (!pair) return code;
                        return (
                          <button
                            key={j}
                            type="button"
                            className={`cursor-pointer rounded underline decoration-dotted underline-offset-[3px] hover:decoration-solid focus-visible:outline-2 focus-visible:outline-offset-2 active:brightness-125 ${selected === pair.key ? "decoration-solid decoration-2" : ""}`}
                            style={{ color: ink, outlineColor: ink }}
                            aria-label={`Trace ${pair.term} to its source`}
                            aria-pressed={selected === pair.key}
                            aria-describedby={id + pair.row}
                            onClick={(event) => {
                              activate(event.detail !== 0);
                              setChoice(
                                selected === pair.key ? undefined : pair,
                              );
                            }}
                          >
                            {code}
                          </button>
                        );
                      })}
                    </p>
                  </div>
                );
            }
          })}
          <div className="pt-1">
            <span
              className="inline-block font-mono text-xs"
              style={{ color: accentColor }}
            >
              _
            </span>
          </div>
        </div>
      </div>

      {/* ── Input bar ── */}
      <div
        className="mx-4 mb-4 rounded-lg border px-3 py-2 font-mono text-[0.7rem] text-[#444] md:mx-5 md:text-[0.73rem]"
        style={{
          borderColor: "#333",
          backgroundColor: "#141414",
        }}
      >
        &gt; Type your message...
      </div>
    </div>
  );
}
