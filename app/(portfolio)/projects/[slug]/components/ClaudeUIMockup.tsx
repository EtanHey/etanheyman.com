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
  /** @deprecated The entire transcript is always visible. */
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
const exit = "cubic-bezier(0.23, 1, 0.32, 1)";

function fragment(node: Element | null) {
  if (!node) return;
  const range = document.createRange();
  range.selectNodeContents(node);
  const rects = range.getClientRects();
  if (rects.length === 1 && rects[0].width && rects[0].height) return rects[0];
}

function measure(root: HTMLElement) {
  const source = root.querySelector("[data-source]");
  const from = fragment(source);
  const to = fragment(root.querySelector("button[aria-pressed=true] code"));
  const result = source?.closest("[data-result]")?.getBoundingClientRect();
  if (!from || !to || !result || to.bottom <= from.bottom) return;
  const box = root.getBoundingClientRect();
  const start = Math.round(from.bottom - box.top);
  const end = Math.round(to.bottom - box.top);
  // Stay just outside the column so even a flush-left answer stays legible.
  const edge = Math.round(result.left - box.left) - 3;
  if (edge < 0 || !box.width || !box.height) return;
  const x = (left: number, top: number, width: number) =>
    `translate(${Math.round(left)}px, ${top}px) scaleX(${Math.round(width)})`;
  const y = (height: number) =>
    `translate(${edge}px, ${start}px) scaleY(${height})`;
  return [
    {
      start: x(from.right - box.left - 1, start, 1),
      end: x(from.left - box.left, start, from.width),
    },
    { start: y(1), end: y(end - start) },
    {
      start: x(to.left - box.left, end, 1),
      end: x(to.left - box.left, end, to.width),
    },
  ];
}

// AIDEV-NOTE: Reuse exactly three rules. Freeze the composited pose before
// replacing an unfinished trace, and relocate only while a rule is invisible.
function paint(
  rules: HTMLElement[],
  pose: ReturnType<typeof measure>,
  animate: boolean,
  phone: boolean,
) {
  const previous = rules.map((rule) => {
    const style = getComputedStyle(rule);
    return { transform: style.transform, opacity: Number(style.opacity) };
  });
  const clearing = previous.some((p) => p.opacity > 0);
  const fade = clearing ? (phone && pose ? 70 : 110) : 0;
  rules.forEach((rule, i) => {
    rule.getAnimations().forEach((animation) => animation.cancel());
    const target = pose?.[i];
    const gutter = i === 1;
    const rest = {
      transform: target?.end ?? "none",
      opacity: gutter || !target ? 0 : 1,
    };
    Object.assign(rule.style, rest);
    if (!animate) return;

    const old = previous[i];
    if (!target || (phone && gutter)) {
      if (old.opacity)
        rule.animate([old, { ...old, opacity: 0 }], {
          duration: 110,
          easing: exit,
        });
      return;
    }
    const start = fade + (phone ? 0 : [0, 140, 400][i]);
    const duration = phone ? 140 : fade + 540;
    const frames: Keyframe[] = [];
    if (fade)
      frames.push(
        { ...old, offset: 0, easing: exit },
        { ...old, opacity: 0, offset: fade / duration },
      );
    const origin = { transform: phone ? target.end : target.start, opacity: 0 };
    frames.push(
      { ...origin, offset: fade / duration },
      { ...origin, offset: start / duration, easing: travel },
      {
        transform: target.end,
        opacity: 1,
        offset: phone ? 1 : (start + (gutter ? 260 : 140)) / duration,
        easing: exit,
      },
      { ...rest, offset: 1 },
    );
    rule.animate(frames, duration);
  });
}

function useTrace(selected: string | null, messages: ConversationMessage[]) {
  const transcript = useRef<HTMLDivElement>(null);
  const animateNext = useRef(false);
  useLayoutEffect(() => {
    const root = transcript.current!;
    const rules = Array.from(
      root.querySelectorAll<HTMLElement>("[data-trace] > span"),
    );
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const phone = window.matchMedia("(max-width: 639px)");
    let last = "";
    function update(animate: boolean) {
      const pose = selected ? measure(root) : undefined;
      const key = JSON.stringify([pose, reduced.matches, phone.matches]);
      if (key === last) return;
      last = key;
      root.toggleAttribute("data-measured", Boolean(pose));
      paint(
        rules,
        pose,
        animate && !reduced.matches && (!selected || !!pose),
        phone.matches,
      );
    }
    update(animateNext.current);
    animateNext.current = false;

    const settle = () => update(false);
    const observer = new ResizeObserver(settle);
    observer.observe(root);
    root
      .querySelectorAll("[data-result], p")
      .forEach((el) => observer.observe(el));
    document.fonts.addEventListener("loadingdone", settle);
    reduced.addEventListener("change", settle);
    phone.addEventListener("change", settle);
    return () => {
      observer.disconnect();
      document.fonts.removeEventListener("loadingdone", settle);
      reduced.removeEventListener("change", settle);
      phone.removeEventListener("change", settle);
    };
  }, [selected, messages]);
  return { transcript, animateNext };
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
                    ? "underline decoration-2 underline-offset-2 group-data-[measured]/transcript:no-underline"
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
              id={matches.length ? id + row : undefined}
              className="font-mono text-[0.65rem] leading-relaxed text-[#94A3B8] md:text-[0.7rem]"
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
  const { transcript, animateNext } = useTrace(selected, messages);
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
                            className={`cursor-pointer rounded underline decoration-dotted underline-offset-[3px] hover:decoration-solid focus-visible:outline-2 focus-visible:outline-offset-2 active:brightness-125 ${selected === pair.key ? "group-[:not([data-measured])]/transcript:decoration-solid group-[:not([data-measured])]/transcript:decoration-2" : ""}`}
                            style={{ color: ink, outlineColor: ink }}
                            aria-label={`Trace ${pair.term} to its source`}
                            aria-pressed={selected === pair.key}
                            aria-describedby={id + pair.row}
                            onClick={(event) => {
                              animateNext.current = event.detail !== 0;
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
        <div
          aria-hidden="true"
          data-trace
          className="pointer-events-none absolute inset-0"
          style={{ color: ink }}
        >
          {/* AIDEV-NOTE: Even the site's 0.01ms reduced-motion transition
              paints the previous position for one frame. Only WAAPI owns these rules. */}
          <span className="absolute top-0 left-0 h-0.5 w-px origin-top-left bg-current opacity-0 transition-none" />
          <span className="absolute top-0 left-0 h-px w-0.5 origin-top-left bg-current opacity-0 transition-none" />
          <span className="absolute top-0 left-0 h-0.5 w-px origin-top-left bg-current opacity-0 transition-none" />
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
