// Static showcase data per featured project.
// Stats, features, install commands — things not in Supabase.

import { skillStats } from "@/app/(golems)/golems/lib/skill-stats";

export interface ProjectStat {
  value: number;
  suffix?: string;
  prefix?: string;
  label: string;
}

export interface ProjectFeature {
  iconName: string;
  title: string;
  description: string;
}

export interface InstallTab {
  label: string;
  command: string;
  // A line under the code, for what must not be in the copied text.
  note?: string;
  highlightedHtml?: string;
}

export interface ProjectAccent {
  color: string;
  colorRgb: string;
}

export interface ArchitectureNode {
  icon: string;
  title: string;
  subtitle: string;
  children?: string[];
}

export interface ProjectShowcaseConfig {
  accent: ProjectAccent;
  tagline?: string;
  isMiniSite?: boolean;
  maintenanceNotice?: {
    beforeLink: string;
    link: { text: string; href: string };
    afterLink: string;
  };
  stats?: ProjectStat[];
  features: ProjectFeature[];
  installTabs: InstallTab[];
  architectureFlow?: ArchitectureNode[];
}

const configs: Record<string, ProjectShowcaseConfig> = {
  brainlayer: {
    accent: { color: "#6366F1", colorRgb: "99, 102, 241" },
    tagline: "brew install etanhey/layers/brainlayer",
    isMiniSite: true,
    features: [
      {
        iconName: "Search",
        title: "Hybrid Search",
        description:
          "Search runs by meaning (bge-large-en-v1.5 vectors) and by keyword (SQLite FTS5), and weighted Reciprocal Rank Fusion merges the two lists. When there is no vector for the query, it uses keywords alone.",
      },
      {
        iconName: "Cpu",
        title: "BrainBar Daemon",
        description:
          "A native Swift app for macOS that serves BrainLayer to your agents over a Unix socket. launchd keeps it running, so agents can search without starting a server each time.",
      },
      {
        iconName: "Database",
        title: "MCP Tools",
        description:
          "A session starts with a small core: search, store, recall and expand. When an agent needs more, expand_palette adds the rest, such as people, tags and digest.",
      },
      {
        iconName: "Brain",
        title: "Local Knowledge Graph",
        description:
          "brain_digest stores a long text and links it to the people and projects the graph already knows. brain_entity looks one up, with its relations and the notes behind them.",
      },
    ],
    installTabs: [
      {
        label: "Homebrew",
        command:
          "brew install etanhey/layers/brainlayer\nbrainlayer setup\nbrainlayer bootstrap-db\nbrainlayer index\nbrew install --cask etanhey/layers/brainbar\nbrainlayer brainbar activate",
        note: "No Claude Code sessions on this Mac yet? Leave out brainlayer index: without their folder it stops with an error.",
      },
      {
        label: "MCP Config",
        command:
          '{\n  "mcpServers": {\n    "brainlayer": {\n      "command": "/opt/homebrew/opt/brainlayer/bin/brainlayer-mcp-stdio-bridge"\n    }\n  }\n}',
        note: "Goes in ~/.claude.json. On an Intel Mac the path starts with /usr/local instead of /opt/homebrew.",
      },
      {
        label: "First search",
        command: 'brainlayer search "how did I implement auth"',
      },
    ],
    architectureFlow: [
      {
        icon: "MessageSquare",
        title: "Conversation",
        subtitle: "Agent sessions, JSONL",
      },
      { icon: "FileText", title: "Indexing", subtitle: "Classify + chunk" },
      { icon: "Binary", title: "Embedding", subtitle: "bge-large 1024-dim" },
      { icon: "Search", title: "Hybrid Search", subtitle: "Vec + FTS5 + RRF" },
      { icon: "Wrench", title: "BrainBar", subtitle: "MCP over Unix socket" },
    ],
  },

  voicelayer: {
    accent: { color: "#38BDF8", colorRgb: "56, 189, 248" },
    tagline: "brew install etanhey/layers/voicebar",
    isMiniSite: true,
    features: [
      {
        iconName: "Mic",
        title: "Bi-directional TTS + STT",
        description:
          "voice_speak and voice_ask cover the full range: short spoken updates to spoken questions, and voice_speak picks its mode from the text. The VoiceBar notch app drives both directions from a menu-bar surface.",
      },
      {
        iconName: "Sparkles",
        title: "Liquid-Glass notch UI",
        description:
          "VoiceBar renders around the MacBook camera notch: Liquid-Glass wings, morph animations between idle/recording/speaking, a karaoke-highlighting teleprompter, truthful waveform, and a right-click menu. Hover to summon; F5 to record.",
      },
      {
        iconName: "Radio",
        title: "Local STT",
        description:
          "whisper.cpp runs on your machine and takes about 200 to 400 ms on Apple Silicon. Audio goes to Wispr Flow's cloud only if you set its key.",
      },
      {
        iconName: "Zap",
        title: "One Shared Daemon",
        description:
          "One voice daemon serves every session, so each one only opens a small connection to it. VoiceBar starts it and keeps it running, so it can use the app's microphone permission.",
      },
      {
        iconName: "Volume2",
        title: "Edge-TTS + Smart Chunking",
        description:
          "Microsoft's neural voices, free. Long texts are split at the end of a sentence where possible, so nothing is cut off. This voice is online: the spoken text goes to Microsoft.",
      },
    ],
    installTabs: [
      {
        label: "Homebrew",
        command:
          "brew tap etanhey/layers\nbrew trust etanhey/layers\nbrew install etanhey/layers/voicelayer\nbrew install --cask etanhey/layers/voicebar\nvoicelayer setup",
      },
      {
        label: "MCP Config",
        command:
          '{\n  "mcpServers": {\n    "voicelayer": {\n      "command": "socat",\n      "args": ["STDIO", "UNIX-CONNECT:/tmp/voicelayer-mcp.sock"]\n    }\n  }\n}',
      },
    ],
    architectureFlow: [
      { icon: "Mic", title: "Speech", subtitle: "User voice input" },
      { icon: "Radio", title: "STT", subtitle: "whisper.cpp, local" },
      {
        icon: "Bot",
        title: "Voice Tools",
        subtitle: "Speak, ask, results",
      },
      { icon: "Lock", title: "Session Mgr", subtitle: "Lockfile mutex" },
      { icon: "Volume2", title: "TTS Output", subtitle: "edge-tts neural" },
    ],
  },

  cmuxlayer: {
    accent: { color: "#10B981", colorRgb: "16, 185, 129" },
    tagline: "@golems/cmux-mcp",
    isMiniSite: true,
    maintenanceNotice: {
      beforeLink: "cmuxLayer is no longer maintained. We used it before moving to ",
      link: { text: "T3 Code", href: "https://github.com/pingdotgg/t3code" },
      afterLink: ", which now covers most of what it did.",
    },
    stats: [
      { value: 5, label: "Supported CLIs" },
      { value: 3, label: "API layers" },
    ],
    features: [
      {
        iconName: "Terminal",
        title: "MCP Tools in Layers",
        description:
          "Terminal panes (split, read, send, send_key, notify, rename), agent lifecycle (spawn_agent, stop_agent, send_to_agent, wait_for), and a short V2 facade (interact and kill).",
      },
      {
        iconName: "Bot",
        title: "Terminal Orchestration for AI",
        description:
          "Spawn Claude, Codex, Cursor, Gemini, or Kiro agents into terminal panes. Each gets a tracked state machine: spawning → booting → ready → working → done. Native MCP with 1,423x socket speedup.",
      },
      {
        iconName: "Globe",
        title: "Playwright Browser Surface",
        description:
          "browser_surface tool opens Playwright-controlled browser panes alongside terminal agents. Enables visual verification, screenshot capture, and automated testing within the same orchestration flow.",
      },
      {
        iconName: "GitBranch",
        title: "Agent Hierarchy & Quality",
        description:
          "Parent-child tracking with spawn depth limits (max 2) and per-parent child caps (max 10). Quality field tracks verified/suspect/degraded agent output.",
      },
    ],
    installTabs: [
      {
        label: "Clone",
        command:
          "git clone https://github.com/EtanHey/cmuxlayer.git\ncd cmuxlayer && npm install && npm run build",
      },
      {
        label: "MCP Config",
        command:
          '{\n  "mcpServers": {\n    "cmux": {\n      "command": "node",\n      "args": ["path/to/cmuxlayer/dist/index.js"]\n    }\n  }\n}',
      },
    ],
    architectureFlow: [
      {
        icon: "Terminal",
        title: "CLI Command",
        subtitle: "spawn / interact / kill",
      },
      { icon: "Wrench", title: "MCP Server", subtitle: "Typed tools" },
      { icon: "Monitor", title: "cmux Socket", subtitle: "Terminal control" },
      {
        icon: "Bot",
        title: "Agent Engine",
        subtitle: "State machine lifecycle",
      },
      {
        icon: "Database",
        title: "State Store",
        subtitle: "JSON file persistence",
      },
    ],
  },

  "whatsapp-mcp": {
    accent: { color: "#25D366", colorRgb: "37, 211, 102" },
    tagline: "Fork of lharries/whatsapp-mcp",
    isMiniSite: true,
    stats: [
      { value: 2, label: "Bridge support" },
      { value: 3, label: "Unicode search fixes" },
    ],
    features: [
      {
        iconName: "Globe",
        title: "Unicode/Hebrew Search",
        description:
          "Replaced SQLite LOWER()+LIKE (ASCII-only) with instr()-based matching. Works for Hebrew, Arabic, emoji, CJK — any Unicode text.",
      },
      {
        iconName: "Smartphone",
        title: "Dual-Bridge Support",
        description:
          "Auto-detects business bridge database. Run personal (port 8741) and business (port 8742) WhatsApp accounts simultaneously without manual config.",
      },
      {
        iconName: "Shield",
        title: "Self-Chat Safety",
        description:
          "Optional WHATSAPP_OWNER_JID restricts sends to your own Saved Messages. Safe for LLM interactions — Claude can read all chats but only send to you.",
      },
      {
        iconName: "MessageSquare",
        title: "MCP Tools",
        description:
          "Read: search contacts, list messages, get a chat, download media. Write: send a message, a file, or audio with automatic Opus conversion.",
      },
    ],
    installTabs: [
      {
        label: "Clone",
        command:
          "git clone https://github.com/EtanHey/whatsapp-mcp.git\ncd whatsapp-mcp && cd whatsapp-bridge && go build",
      },
      {
        label: "MCP Config",
        command:
          '{\n  "mcpServers": {\n    "whatsapp": {\n      "command": "uv",\n      "args": ["--directory", "path/to/whatsapp-mcp-server", "run", "main.py"]\n    }\n  }\n}',
      },
    ],
    architectureFlow: [
      {
        icon: "Smartphone",
        title: "WhatsApp",
        subtitle: "Personal + Business",
      },
      { icon: "Code", title: "Go Bridge", subtitle: "whatsmeow + REST API" },
      { icon: "Database", title: "SQLite", subtitle: "Message store" },
      {
        icon: "Wrench",
        title: "Python MCP",
        subtitle: "instr() search",
      },
      { icon: "Bot", title: "AI Agent", subtitle: "Claude / Cursor" },
    ],
  },

  golems: {
    accent: { color: "#94A3B8", colorRgb: "148, 163, 184" },
    isMiniSite: true,
    stats: [
      { value: 11, label: "Packages" },
      { value: skillStats.count, label: "Skills" },
      { value: 4, label: "Supported CLIs" },
      { value: 321, suffix: "+", label: "PRs merged" },
    ],
    features: [
      {
        iconName: "Layers",
        title: "AI-Agnostic Skills",
        description: `${skillStats.count} skills with 3-layer architecture: SKILL.md (universal) + adapters/ (per-CLI) + capabilities.yaml (routing).`,
      },
      {
        iconName: "Shield",
        title: "Eval Framework",
        description: `${skillStats.withEvalSuites} skills ship eval suites with structured assertions and fixture-based testing. No results are published until runs on current models record the model used.`,
      },
      {
        iconName: "Bot",
        title: "OrcClaude v2.0",
        description:
          "Orchestrator agent with planning topology, response markers, and multi-agent sprint coordination. Spawns and monitors parallel Claude workers.",
      },
      {
        iconName: "Package",
        title: "Autonomous Loop",
        description:
          "Night Shift runs improvements at 4am with CodeRabbit review gates. PR loop v2 enforces review on every commit. Morning Briefing at 8am.",
      },
      {
        iconName: "Cloud",
        title: "Cloud + Local Split",
        description:
          "Railway for cloud worker (email, jobs, briefings). Mac for Telegram bot, memory, voice. ~$5/month total.",
      },
    ],
    installTabs: [
      {
        label: "Clone",
        command:
          "git clone https://github.com/EtanHey/golems.git\ncd golems && bun install",
      },
      {
        label: "Telegram Bot",
        command: "bun run packages/claude/src/telegram-bot.ts",
      },
      { label: "Docsite", command: "cd packages/docsite && bun dev" },
    ],
    architectureFlow: [
      { icon: "Send", title: "Telegram", subtitle: "User commands" },
      { icon: "Bot", title: "OrcClaude v2", subtitle: "Multi-agent sprints" },
      {
        icon: "Layers",
        title: `${skillStats.count} Skills`,
        subtitle: "4 CLI adapters",
        children: ["Claude", "Codex", "Cursor", "Gemini"],
      },
      {
        icon: "Shield",
        title: "Eval Framework",
        subtitle: `${skillStats.withEvalSuites} eval suites`,
      },
      { icon: "Cloud", title: "Cloud + Local", subtitle: "Railway + Mac" },
    ],
  },
};

export function getProjectShowcaseConfig(
  slug: string,
): ProjectShowcaseConfig | null {
  return configs[slug] ?? null;
}

export function getDefaultAccent(): ProjectAccent {
  return { color: "#0F82EB", colorRgb: "15, 130, 235" };
}

export function isArchived(config: ProjectShowcaseConfig | null): boolean {
  return Boolean(config?.maintenanceNotice);
}

export const getProjectSiteLink = (config: ProjectShowcaseConfig | null, href: string | null) =>
  href ? { href, label: isArchived(config) ? "Site" : "Live" } : null;

export function isMiniSiteProject(slug: string): boolean {
  const config = configs[slug];
  return config?.isMiniSite === true;
}
