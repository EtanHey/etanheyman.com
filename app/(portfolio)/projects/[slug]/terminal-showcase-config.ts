// Terminal showcase content for each project's hero section.
// Uses ANSI escape codes for colored output: \x1b[XXm

import type { TerminalTab } from "./components/TerminalShowcase";
import golemsStats from "@/app/(golems)/golems/lib/golems-stats.json";
import skillsManifest from "@/app/(golems)/golems/lib/skills-manifest.json";

const terminalData: Record<string, { tabs: TerminalTab[]; title: string }> = {
  brainlayer: {
    title: "brainlayer",
    tabs: [
      {
        id: "search",
        label: "search",
        emoji: "\u{1F50D}",
        lines: [
          '\x1b[90m$\x1b[0m brainlayer search \x1b[33m"how did I implement auth"\x1b[0m',
          "",
          "\x1b[1;36m1.\x1b[0m \x1b[90m(score:\x1b[0m \x1b[32m0.016\x1b[0m\x1b[90m)\x1b[0m \x1b[35m(web-app)\x1b[0m",
          "   Created verifyToken() in shared/auth.ts, RS256 with refresh rotation...",
          "   \x1b[90mID: claude-7f3a\x1b[0m",
          "",
          "\x1b[1;36m2.\x1b[0m \x1b[90m(score:\x1b[0m \x1b[32m0.015\x1b[0m\x1b[90m)\x1b[0m \x1b[35m(web-app)\x1b[0m",
          "   Row Level Security on the jobs table, service_role bypass for the worker...",
          "   \x1b[90mID: claude-91c2\x1b[0m",
          "",
          "\x1b[1;36m3.\x1b[0m \x1b[90m(score:\x1b[0m \x1b[32m0.012\x1b[0m\x1b[90m)\x1b[0m \x1b[35m(telegram-bot)\x1b[0m",
          "   Check the allowed user IDs before the bot answers a message...",
          "   \x1b[90mID: claude-c05d\x1b[0m",
        ],
      },
      {
        id: "store",
        label: "store",
        emoji: "\u{1F4DD}",
        lines: [
          "\x1b[90m>\x1b[0m brain_store(",
          '    content: \x1b[33m"Use a token bucket for rate limits. Redis is not needed."\x1b[0m,',
          '    tags: [\x1b[33m"decision"\x1b[0m, \x1b[33m"rate-limit"\x1b[0m]',
          "  )",
          "",
          "\x1b[32m\u2714 STORED\x1b[0m \u2192 \x1b[36mmanual-4b1e\x1b[0m \x1b[90m\u2500 new memory written\x1b[0m",
          "",
          "\x1b[90mA later session can find it with brain_search.\x1b[0m",
        ],
      },
    ],
  },

  voicelayer: {
    title: "voicelayer",
    tabs: [
      {
        id: "speak",
        label: "speak",
        emoji: "\u{1F50A}",
        lines: [
          '\x1b[90m>\x1b[0m voice_speak(\x1b[33m"Build complete. No errors."\x1b[0m)',
          "",
          "\x1b[90m\u250C\u2500\x1b[0m voice_speak",
          '\x1b[90m\u2502\x1b[0m \u{1F50A} announce \u2192 "Build complete. No errors."',
          "\x1b[90m\u2514\u2500\x1b[0m",
        ],
      },
      {
        id: "ask",
        label: "ask",
        emoji: "\u{1F399}\uFE0F",
        lines: [
          '\x1b[90m>\x1b[0m voice_ask(\x1b[33m"What should we test next?"\x1b[0m)',
          "",
          "\x1b[90mSpeaks the question, records until you stop talking,\x1b[0m",
          "\x1b[90mthen transcribes your answer.\x1b[0m",
          "",
          "\x1b[90m\u250C\u2500\x1b[0m voice_ask",
          '\x1b[90m\u2502\x1b[0m \u{1F3A4} \x1b[1;37m"Let\'s check the auth flow on mobile"\x1b[0m',
          "\x1b[90m\u2514\u2500\x1b[0m",
        ],
      },
      {
        id: "think",
        label: "think",
        emoji: "\u{1F4DD}",
        lines: [
          '\x1b[90m>\x1b[0m voice_speak(\x1b[33m"insight: prefers dark mode defaults"\x1b[0m)',
          "",
          "\x1b[90mA silent note. Nothing is spoken. It goes to\x1b[0m",
          "\x1b[36m~/.local/state/voicelayer/media/voicelayer-thinking.md\x1b[0m",
        ],
      },
    ],
  },

  cmuxlayer: {
    title: "cmuxlayer",
    tabs: [
      {
        id: "spawn",
        label: "spawn",
        emoji: "\u{1F680}",
        lines: [
          "\x1b[90m$\x1b[0m cmux spawn_agent \x1b[33m--cli claude --repo brainlayer\x1b[0m",
          "",
          "\x1b[1;34mCmuxLayer\x1b[0m  \x1b[90m·\x1b[0m  Agent lifecycle MCP",
          "",
          "\x1b[36m\u25B6\x1b[0m Creating split pane \x1b[90m(direction: right)\x1b[0m",
          "\x1b[32m\u2713\x1b[0m Agent \x1b[36magent-claude-brainlayer-x7k2\x1b[0m spawned",
          "\x1b[33m\u25CF\x1b[0m State: \x1b[33mbooting\x1b[0m \x1b[90m\u2192 detecting CLI ready...\x1b[0m",
          "",
          "\x1b[32m\u25CF\x1b[0m State: \x1b[32mready\x1b[0m \x1b[90m(2.1s boot time)\x1b[0m",
          "  \x1b[90mCLI:\x1b[0m claude  \x1b[90mRepo:\x1b[0m brainlayer  \x1b[90mPID:\x1b[0m 48291",
          "  \x1b[90mModel:\x1b[0m opus  \x1b[90mContext:\x1b[0m 1M  \x1b[90mParent:\x1b[0m none",
        ],
      },
      {
        id: "interact",
        label: "interact",
        emoji: "\u{1F4AC}",
        lines: [
          "\x1b[90m$\x1b[0m cmux interact \x1b[33m--agent agent-claude-brainlayer-x7k2 --action send\x1b[0m",
          '  \x1b[33m--message "Run the test suite and fix failures"\x1b[0m',
          "",
          "\x1b[1;34mCmuxLayer V2\x1b[0m  \x1b[90m·\x1b[0m  interact",
          "",
          "\x1b[32m\u2713\x1b[0m Message sent to \x1b[36magent-claude-brainlayer-x7k2\x1b[0m",
          "  \x1b[90mAction:\x1b[0m send  \x1b[90mState:\x1b[0m \x1b[32mworking\x1b[0m",
          "",
          "\x1b[90mOther V2 actions:\x1b[0m",
          "  \x1b[36m\u25CF\x1b[0m \x1b[37minterrupt\x1b[0m  \x1b[90m— Ctrl+C to agent\x1b[0m",
          "  \x1b[36m\u25CF\x1b[0m \x1b[37mmodel\x1b[0m      \x1b[90m— switch LLM mid-stream\x1b[0m",
          "  \x1b[36m\u25CF\x1b[0m \x1b[37mresume\x1b[0m     \x1b[90m— resume from session ID\x1b[0m",
          "  \x1b[36m\u25CF\x1b[0m \x1b[37mskill\x1b[0m      \x1b[90m— invoke /commit, /review\x1b[0m",
          "  \x1b[36m\u25CF\x1b[0m \x1b[37musage\x1b[0m      \x1b[90m— query token usage\x1b[0m",
        ],
      },
      {
        id: "list",
        label: "list",
        emoji: "\u{1F4CB}",
        lines: [
          "\x1b[90m$\x1b[0m cmux list_agents",
          "",
          "\x1b[1;34mCmuxLayer\x1b[0m  \x1b[90m·\x1b[0m  3 agents active",
          "",
          "\x1b[32m\u25CF\x1b[0m \x1b[1;37magent-claude-brainlayer-x7k2\x1b[0m",
          "  \x1b[90mCLI:\x1b[0m claude  \x1b[90mState:\x1b[0m \x1b[32mworking\x1b[0m  \x1b[90mQuality:\x1b[0m \x1b[32mverified\x1b[0m",
          "",
          "\x1b[32m\u25CF\x1b[0m \x1b[1;37magent-codex-voicelayer-m3p1\x1b[0m",
          "  \x1b[90mCLI:\x1b[0m codex  \x1b[90mState:\x1b[0m \x1b[32mready\x1b[0m  \x1b[90mQuality:\x1b[0m \x1b[33munknown\x1b[0m",
          "",
          "\x1b[33m\u25CF\x1b[0m \x1b[1;37magent-gemini-golems-r9w4\x1b[0m",
          "  \x1b[90mCLI:\x1b[0m gemini  \x1b[90mState:\x1b[0m \x1b[33mbooting\x1b[0m  \x1b[90mParent:\x1b[0m x7k2",
        ],
      },
    ],
  },

  "whatsapp-mcp": {
    title: "whatsapp-mcp",
    tabs: [
      {
        id: "search",
        label: "search",
        emoji: "\u{1F50D}",
        lines: [
          '\x1b[90m$\x1b[0m whatsapp search_contacts \x1b[33m"\u05D4\u05D9\u05D9\u05DE\u05E0\u05D9\u05DD"\x1b[0m',
          "",
          "\x1b[1;32mWhatsApp MCP\x1b[0m  \x1b[90m·\x1b[0m  Unicode-safe search (instr)",
          "",
          '\x1b[32mFound 3 contacts matching "\u05D4\u05D9\u05D9\u05DE\u05E0\u05D9\u05DD"\x1b[0m',
          "",
          "\x1b[1;36m#1\x1b[0m  \x1b[1;37m\u05E7\u05D1\u05D5\u05E6\u05EA \u05D4\u05D9\u05D9\u05DE\u05E0\u05D9\u05DD\x1b[0m",
          "    \x1b[90mJID:\x1b[0m 972501234567@s.whatsapp.net",
          "    \x1b[90mType:\x1b[0m group  \x1b[90mMessages:\x1b[0m 2,847",
          "",
          "\x1b[1;36m#2\x1b[0m  \x1b[1;37m\u05D0\u05D9\u05EA\u05DF \u05D4\u05D9\u05D9\u05DE\u05DF\x1b[0m",
          "    \x1b[90mJID:\x1b[0m 972521234567@s.whatsapp.net",
          "    \x1b[90mType:\x1b[0m direct  \x1b[90mMessages:\x1b[0m 156",
          "",
          "\x1b[90m\u2139 Using instr() — works for Hebrew, Arabic, emoji, all Unicode\x1b[0m",
        ],
      },
      {
        id: "messages",
        label: "messages",
        emoji: "\u{1F4E8}",
        lines: [
          '\x1b[90m$\x1b[0m whatsapp list_messages \x1b[33m--chat "972521234567@s.whatsapp.net"\x1b[0m',
          "",
          "\x1b[1;32mWhatsApp MCP\x1b[0m  \x1b[90m·\x1b[0m  message history",
          "",
          "\x1b[90m14:32\x1b[0m  \x1b[1;37m\u05D0\u05D9\u05EA\u05DF\x1b[0m  \u05DE\u05D4 \u05E7\u05D5\u05E8\u05D4 \u05E2\u05DD \u05D4\u05E4\u05E8\u05D5\u05D9\u05E7\u05D8?",
          "\x1b[90m14:30\x1b[0m  \x1b[1;37mYou\x1b[0m   \u05E2\u05D5\u05D1\u05D3 \u05E2\u05DC \u05D4\u05E4\u05D5\u05E8\u05D8\u05E4\u05D5\u05DC\u05D9\u05D5",
          "\x1b[90m14:28\x1b[0m  \x1b[1;37m\u05D0\u05D9\u05EA\u05DF\x1b[0m  \u05D0\u05D7\u05DC\u05D4 \u05D0\u05D7\u05D9!",
          "\x1b[90m14:25\x1b[0m  \x1b[1;37mYou\x1b[0m   Hey, are you free?",
          "",
          "\x1b[90m4 messages (newest first) · bridge: personal (8741)\x1b[0m",
        ],
      },
      {
        id: "bridge",
        label: "dual-bridge",
        emoji: "\u{1F310}",
        lines: [
          "\x1b[90m$\x1b[0m whatsapp-bridge \x1b[33m--detect\x1b[0m",
          "",
          "\x1b[1;32mWhatsApp MCP\x1b[0m  \x1b[90m·\x1b[0m  bridge auto-detection",
          "",
          "\x1b[32m\u2713\x1b[0m \x1b[1;37mPersonal bridge\x1b[0m",
          "  \x1b[90mPort:\x1b[0m 8741  \x1b[90mDB:\x1b[0m whatsapp-bridge/store/messages.db",
          "  \x1b[90mSize:\x1b[0m 6.9 MB  \x1b[90mStatus:\x1b[0m \x1b[32mconnected\x1b[0m",
          "",
          "\x1b[32m\u2713\x1b[0m \x1b[1;37mBusiness bridge\x1b[0m",
          "  \x1b[90mPort:\x1b[0m 8742  \x1b[90mDB:\x1b[0m whatsapp-bridge-business/store/messages.db",
          "  \x1b[90mSize:\x1b[0m 8.1 MB  \x1b[90mStatus:\x1b[0m \x1b[32mconnected\x1b[0m",
          "",
          "\x1b[90mAuto-selected: business bridge (WHATSAPP_DB_PATH not set)\x1b[0m",
        ],
      },
    ],
  },

  golems: {
    title: "golems",
    tabs: [
      {
        id: "status",
        label: "status",
        emoji: "\u{1F4CA}",
        lines: [
          "\x1b[90m$\x1b[0m golems status",
          "",
          `\x1b[1;33mGolems Ecosystem\x1b[0m  \x1b[90m·\x1b[0m  ${golemsStats.packages.count} packages, ${golemsStats.agents.count} agents, ${skillsManifest.skillCount} skills`,
          "",
          "\x1b[32m\u25CF\x1b[0m \x1b[1;37mTelegram Bot\x1b[0m      \x1b[32mrunning\x1b[0m  \x1b[90mport 3847\x1b[0m",
          "\x1b[32m\u25CF\x1b[0m \x1b[1;37mCloud Worker\x1b[0m      \x1b[32mrunning\x1b[0m  \x1b[90mRailway\x1b[0m",
          "\x1b[32m\u25CF\x1b[0m \x1b[1;37mBrainLayer MCP\x1b[0m    \x1b[32mrunning\x1b[0m  \x1b[90mBrainBar\x1b[0m",
          "\x1b[32m\u25CF\x1b[0m \x1b[1;37mVoiceLayer MCP\x1b[0m    \x1b[32mrunning\x1b[0m  \x1b[90mVoiceBar\x1b[0m",
          "\x1b[33m\u25CF\x1b[0m \x1b[1;37mNight Shift\x1b[0m       \x1b[33mscheduled\x1b[0m  \x1b[90m4am daily\x1b[0m",
          "\x1b[33m\u25CF\x1b[0m \x1b[1;37mMorning Briefing\x1b[0m  \x1b[33mscheduled\x1b[0m  \x1b[90m8am daily\x1b[0m",
          "",
          "\x1b[90mLast deploy:\x1b[0m 2h ago  \x1b[90mPRs this week:\x1b[0m \x1b[32m12\x1b[0m",
        ],
      },
      {
        id: "nightshift",
        label: "night shift",
        emoji: "\u{1F319}",
        lines: [
          "\x1b[90m$\x1b[0m golems night-shift \x1b[33m--target brainlayer\x1b[0m",
          "",
          "\x1b[1;34mNight Shift\x1b[0m  \x1b[90m·\x1b[0m  4:00 AM autonomous improvements",
          "",
          "\x1b[36m\u25B6\x1b[0m Scanning for TODOs and issues...",
          "\x1b[32m\u2713\x1b[0m Found 3 AIDEV-TODOs, 1 failing test",
          "",
          "\x1b[36m\u25B6\x1b[0m Creating worktree \x1b[90mfix/index-retry\x1b[0m",
          "\x1b[36m\u25B6\x1b[0m Implementing fix...",
          "\x1b[32m\u2713\x1b[0m Tests passing",
          "\x1b[36m\u25B6\x1b[0m Running CodeRabbit review...",
          "\x1b[32m\u2713\x1b[0m Review passed — 0 issues",
          "\x1b[32m\u2713\x1b[0m Committed: \x1b[33mfix: add retry logic to the indexer\x1b[0m",
          "\x1b[32m\u2713\x1b[0m PR #156 created \u2192 merged",
        ],
      },
    ],
  },
};

export function getTerminalShowcaseData(
  slug: string,
): { tabs: TerminalTab[]; title: string } | null {
  return terminalData[slug] ?? null;
}
