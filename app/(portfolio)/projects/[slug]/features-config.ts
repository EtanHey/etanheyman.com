// Detailed feature content for mini-site /features pages.

import { skillStats } from "@/app/(golems)/golems/lib/skill-stats";

export interface CodeExample {
  language: string;
  code: string;
  caption?: string;
}

export interface FeatureSection {
  iconName: string;
  title: string;
  tagline: string;
  description: string;
  codeExample?: CodeExample;
  highlights?: string[];
}

const featuresData: Record<string, FeatureSection[]> = {
  brainlayer: [
    {
      iconName: "Search",
      title: "Hybrid Search",
      tagline: "Semantic vectors meet keyword precision",
      description:
        "One query runs two searches. bge-large-en-v1.5 embeddings (1024 dimensions) find text with a similar meaning, and FTS5 finds the exact words. Weighted Reciprocal Rank Fusion merges the two ranked lists, so a result found by both moves up.",
      codeExample: {
        language: "python",
        code: `# In the terminal:
# brainlayer search "authentication middleware"

# From an agent, over MCP:
brain_search(
    query="authentication middleware",
    project="golems",
    num_results=10,
)`,
        caption: "The same search from the terminal and from an agent",
      },
    },
    {
      iconName: "Wrench",
      title: "MCP Tools",
      tagline: "A small core first, the rest on request",
      description:
        "A session starts with a short list of tools: search, store, recall and expand. That keeps the start of a session light. When an agent needs more, it calls expand_palette and the other tools appear on the same connection.",
      highlights: [
        "brain_search: search by meaning and by keyword, with filters",
        "brain_store: save a decision or a lesson for later sessions",
        "brain_recall: session context and database statistics",
        "brain_expand: read what was said around a search result",
        "brain_digest: store a long text and link the names it knows",
        "brain_entity / brain_get_person: look up a project or a person",
        "brain_tags: find the tags in use",
        "brain_update / brain_archive / brain_supersede: keep notes current",
        "brain_subscribe / brain_unsubscribe: hear about new notes",
      ],
    },
    {
      iconName: "Cpu",
      title: "BrainBar Daemon",
      tagline: "The native macOS app that serves your agents",
      description:
        "BrainBar is a native Swift app that serves BrainLayer over a Unix socket. launchd keeps it running. Agents connect through a small bridge that reconnects by itself when BrainBar restarts. New sessions are picked up by a separate background job, brainlayer watch.",
      highlights: [
        "Native Swift, with an optional menu bar window",
        "MCP over a Unix socket",
        "launchd starts it and keeps it running",
        "A reconnecting bridge for your MCP clients",
      ],
    },
    {
      iconName: "Brain",
      title: "Knowledge Graph",
      tagline: "People, projects and how they connect",
      description:
        "BrainLayer keeps a local graph of people, projects and technologies, joined by typed relations. Look up an entity and you get its relations and the notes that mention it. Look up a person and you get their profile with their memories. brain_digest links new text to the entities the graph already knows.",
      highlights: [
        "Entities: people, projects, technologies",
        "Relations: typed links between entities",
        "Person lookup: a profile with its memories",
        "Evidence: an entity points back to its notes",
      ],
    },
    {
      iconName: "Database",
      title: "Where Memories Come From",
      tagline: "Sessions from the agents you already use",
      description:
        "BrainLayer reads the session files your coding agents write. brainlayer index reads Claude Code history. An optional background job follows new sessions from Claude Code, Codex, Cursor and Antigravity. Separate commands import Codex CLI sessions and T3 threads. Agents can also save a note themselves.",
      highlights: [
        "Claude Code: brainlayer index",
        "New sessions as they are written: brainlayer watch",
        "Codex CLI: brainlayer ingest-codex",
        "T3 threads: brainlayer ingest-t3",
        "YouTube transcripts: a script in the source checkout",
        "Notes by hand: brain_store and brain_digest",
      ],
    },
    {
      iconName: "FileText",
      title: "Obsidian Export",
      tagline: "Your memories as a navigable vault",
      description:
        "Export your sessions as an Obsidian vault. Each session becomes a markdown note with frontmatter, linked to the files, pull requests and plans it touched.",
      highlights: [
        "One markdown note per session, with frontmatter",
        "Links to files, pull requests and plans",
        "Run it with brainlayer export-obsidian",
      ],
    },
  ],

  voicelayer: [
    {
      iconName: "Mic",
      title: "Speak, Ask, Read Back",
      tagline: "From a short update to a full conversation",
      description:
        "voice_speak says something aloud, or logs a silent note, and returns at once. voice_ask speaks a question, records your answer and sends the text back to the agent. voice_ask_results reads earlier answers again. voice_speak picks its mode from the message when the agent does not name one.",
      highlights: [
        "voice_speak: announce, brief, consult, or a silent think note",
        "voice_ask: one question, your spoken answer, back as text",
        "voice_ask_results: earlier answers, without using the microphone",
      ],
    },
    {
      iconName: "Radio",
      title: "Local Speech-to-Text",
      tagline: "whisper.cpp on your machine by default",
      description:
        "Your answer is recorded at 16kHz, and Silero VAD notices when you stop talking. whisper.cpp then transcribes it on your machine, in about 200 to 400 ms on Apple Silicon. Wispr Flow's cloud is used only if you set its key (QA_VOICE_WISPR_KEY): when you choose it, or when no local Whisper is found.",
      codeExample: {
        language: "json",
        code: `{
  "mcpServers": {
    "voicelayer": {
      "command": "socat",
      "args": ["STDIO", "UNIX-CONNECT:/tmp/voicelayer-mcp.sock"]
    }
  }
}`,
        caption:
          "Each session connects to the shared daemon through socat. Choose a recognizer with QA_VOICE_STT_BACKEND on the daemon host.",
      },
    },
    {
      iconName: "Lock",
      title: "Session Booking",
      tagline: "One microphone, no conflicts",
      description:
        "Only one session can use the microphone at a time. A lock file stores the owner's process ID, session ID and start time. It is created in one atomic step, so two sessions cannot take it together. If the owner has died, the next session clears the lock.",
      codeExample: {
        language: "typescript",
        code: `// Other sessions see:
{
  isError: true,
  content: [{
    type: "text",
    text: "Line is busy — voice booked by " +
          "session abc123 (PID 4821) " +
          "since 2026-12-30T14:30:00.000Z"
  }]
}`,
        caption: '"Line is busy" answer with the owner details',
      },
    },
    {
      iconName: "Volume2",
      title: "Edge-TTS + Smart Chunking",
      tagline: "Microsoft's neural voices, free and online",
      description:
        "Edge-TTS speaks with Microsoft's neural voices at no cost, and the spoken text goes to Microsoft. Long texts are split at the end of a sentence where possible, then between words, so nothing is cut off. Each mode has its own speed, and long texts are read a little slower.",
      highlights: [
        "Neural voices, free of charge",
        "Splits long texts at sentence ends, then between words",
        "Long texts are read a little slower",
        "Each mode has its own default speed",
        "You choose the voice",
      ],
    },
    {
      iconName: "Zap",
      title: "App-owned MCP Daemon",
      tagline: "One voice daemon, owned by VoiceBar",
      description:
        "VoiceLayer runs as one daemon on a Unix socket. VoiceBar starts it as a child process, so it can use the app's microphone permission, and starts it again if it stops. Every session connects through a small socat shim.",
      highlights: [
        "One process for every session, through socat shims",
        "Owned by VoiceBar.app, which holds the microphone permission",
        "VoiceBar starts the daemon again if it stops",
        "Session booking clears locks left by dead processes",
      ],
    },
  ],

  cmuxlayer: [
    {
      iconName: "Terminal",
      title: "Core Surface Tools",
      tagline: "Full terminal pane control through MCP",
      description:
        "list_surfaces, new_split, send_input, send_key, read_screen, rename_tab, set_status, set_progress, close_surface, and browser_surface. These wrap the cmux CLI socket into typed, validated tools. browser_surface alone handles 8 actions: open, navigate, snapshot, click, type, eval, wait, and url.",
      highlights: [
        "list_surfaces — enumerate all panes across workspaces",
        "new_split — create terminal or browser panes",
        "send_input / send_key — type text or press keys",
        "read_screen — capture terminal content with scrollback",
        "browser_surface — 8 browser control actions",
        "set_status / set_progress — sidebar UI updates",
      ],
    },
    {
      iconName: "Bot",
      title: "Agent Lifecycle Tools",
      tagline: "Spawn, monitor, and communicate with AI agents",
      description:
        "spawn_agent launches a Claude, Codex, Cursor, Gemini, or Kiro CLI in a new pane with automatic boot detection. The agent transitions through spawning → booting → ready → working → done states. wait_for blocks until a target state is reached. send_to_agent and read_agent_output provide structured I/O with delimiter-based output extraction.",
      codeExample: {
        language: "typescript",
        code: `// Spawn a Claude agent
const agent = await spawn_agent({
  cli: "claude",
  repo: "brainlayer",
  prompt: "Fix failing tests"
});
// agent.id: "agent-claude-brainlayer-x7k2"

// Wait for it to be ready
await wait_for({
  agent_id: agent.id,
  target_state: "ready"
});`,
        caption: "Spawn + wait lifecycle — fully typed with Zod validation",
      },
    },
    {
      iconName: "Zap",
      title: "V2 Interact + Kill Facade",
      tagline: "Everyday agent operations behind interact and kill",
      description:
        "The V2 API reduces cognitive load. interact() accepts a flat action enum (send, interrupt, model, resume, skill, usage, mcp) with optional fields per action. kill() terminates agents by single ID, array, or 'all'. If an agent isn't alive when you interact, it auto-spawns, waits for ready, then sends — zero manual lifecycle management.",
      codeExample: {
        language: "typescript",
        code: `// V2 interact — 7 action types
interact({ agent: "x7k2", action: "send",
           message: "Run tests" })
interact({ agent: "x7k2", action: "interrupt" })
interact({ agent: "x7k2", action: "skill",
           skill: "/commit" })
interact({ agent: "x7k2", action: "usage" })

// V2 kill — flexible targeting
kill({ target: "x7k2" })        // single
kill({ target: ["x7k2","m3p1"]}) // batch
kill({ target: "all" })          // everything`,
        caption:
          "Flat enum actions — no discriminated unions (MCP SDK limitation)",
      },
    },
    {
      iconName: "GitBranch",
      title: "Agent Hierarchy & Quality",
      tagline: "Parent-child tracking with spawn guards",
      description:
        "Agents can spawn child agents (K8s ownerRef pattern). parent_agent_id links child to parent. MAX_SPAWN_DEPTH=2 prevents unbounded recursion. MAX_CHILDREN_PER_AGENT=10 caps per-parent spawns. Each agent has a quality field (unknown → verified → suspect → degraded) for tracking output reliability. Sidebar sync pushes agent state to the cmux sidebar in real-time.",
      highlights: [
        "Parent-child links via parent_agent_id",
        "Spawn depth limit: 2 (hard cap)",
        "Per-parent child limit: 10 (configurable)",
        "Quality tracking: unknown → verified → suspect → degraded",
        "Sidebar sync for real-time agent status display",
      ],
    },
    {
      iconName: "Shield",
      title: "Security Hardening",
      tagline: "Command injection prevention + ID collision avoidance",
      description:
        "Repository names are sanitized before being passed to shell commands — only alphanumeric, hyphens, underscores, and dots are allowed. Agent IDs include a random suffix to prevent collision when spawning multiple agents for the same repo. Mode enforcement: manual mode makes all mutating tools read-only.",
      highlights: [
        "Repo name sanitization — blocks shell metacharacters",
        "Random suffix on agent IDs — no collisions",
        "Mode policy — manual mode = read-only surface tools",
        "Input validation on every tool via Zod schemas",
      ],
    },
    {
      iconName: "Clock",
      title: "Roadmap (Coming Soon)",
      tagline: "Phase 5 orchestration platform — design converged, code next",
      description:
        "The Phase 5 v2 design document (1676 lines, 22 converged decisions) is complete. Upcoming: events.jsonl append-only audit log for agent state transitions. BrainLayer session persistence at session end. Context degradation circuit breakers at 80% usage. Cost caps per agent. Agent trust scoring based on success history. Per-surface mode enforcement for workspace-level access control.",
      highlights: [
        "events.jsonl — durable agent state transition log (coming soon)",
        "BrainLayer persist — session summaries at agent end (coming soon)",
        "Context circuit breaker — auto-pause at 80% (coming soon)",
        "Cost caps — maxCostPerAgent on spawn (coming soon)",
        "Agent trust scoring — success_count tracking (coming soon)",
      ],
    },
  ],

  "whatsapp-mcp": [
    {
      iconName: "Globe",
      title: "Unicode/Hebrew Search Fix",
      tagline: "SQLite LOWER() only handles ASCII — instr() handles everything",
      description:
        "The upstream repo uses LOWER(column) LIKE LOWER(?) for text search. This silently breaks for Hebrew, Arabic, emoji, and CJK because SQLite's LOWER() only converts A-Z. Our fork replaces this with instr()-based matching: instr(LOWER(content), LOWER(?)) > 0 OR instr(content, ?) > 0. The dual check handles both case-insensitive Latin matches and direct Unicode byte-level matching. Applied to contact search, message content search, and chat listing.",
      codeExample: {
        language: "python",
        code: `# Upstream (broken for Hebrew):
WHERE LOWER(chats.name) LIKE LOWER(?)
# → "שלום" passes through LOWER() unchanged
# → LIKE fails to match substrings

# Our fork (works for all Unicode):
WHERE instr(LOWER(chats.name), LOWER(?)) > 0
   OR instr(chats.name, ?) > 0
# → instr() does byte-level substring match
# → Works for Hebrew, Arabic, emoji, CJK`,
        caption:
          "The fix across 3 search functions: list_chats, list_messages, search_contacts",
      },
    },
    {
      iconName: "Smartphone",
      title: "Dual-Bridge Auto-Detection",
      tagline: "Personal and business WhatsApp from one MCP server",
      description:
        "The MCP server auto-detects which bridge database to use. If whatsapp-bridge-business/store/messages.db exists, it uses the business bridge. Otherwise it falls back to whatsapp-bridge/store/messages.db. Override with WHATSAPP_DB_PATH and WHATSAPP_API_URL env vars. Run both bridges simultaneously on different ports (8741 personal, 8742 business).",
      codeExample: {
        language: "python",
        code: `def _default_db_path():
    # Check for business bridge first
    biz = "whatsapp-bridge-business/store/messages.db"
    personal = "whatsapp-bridge/store/messages.db"
    if os.path.exists(biz):
        return biz
    return personal

# Override with env vars:
# WHATSAPP_DB_PATH=".../messages.db"
# WHATSAPP_API_URL="http://localhost:8742/api"`,
        caption: "Auto-detection with env var override for explicit control",
      },
    },
    {
      iconName: "Shield",
      title: "Self-Chat Safety Mode",
      tagline: "Let Claude read everything, but only send to you",
      description:
        "Set WHATSAPP_OWNER_JID to your phone number to restrict all send operations (send_message, send_file, send_audio_message) to your own Saved Messages. Claude can read and search all chats for context, but can't accidentally message your contacts. Phone numbers are normalized (strips +, whitespace, appends @s.whatsapp.net).",
      highlights: [
        "WHATSAPP_OWNER_JID env var — your phone number",
        "Applied to send_message, send_file, send_audio_message",
        "Read access unrestricted — full chat history available",
        "Phone number normalization for flexible input",
      ],
    },
    {
      iconName: "MessageSquare",
      title: "MCP Tools",
      tagline: "Full read + write access to WhatsApp",
      description:
        "Query tools read messages, search contacts, list chats, get the context around a message, and download media. Write tools send text messages, files (images, videos, documents), and voice messages with automatic Opus/OGG conversion via FFmpeg.",
      highlights: [
        "search_contacts — Unicode-safe name + phone search",
        "list_messages — by chat, sender, date range, content",
        "list_chats — with optional last-message metadata",
        "get_chat / get_direct_chat_by_contact / get_contact_chats",
        "get_last_interaction / get_message_context",
        "download_media — images, videos, audio from messages",
        "send_message / send_file / send_audio_message",
      ],
    },
    {
      iconName: "Clock",
      title: "Ideas & Roadmap",
      tagline: "Community contribution opportunities",
      description:
        "Potential features for this fork or upstream contribution. Message reactions (send/receive emoji). Quote/reply with structured reply-to. Read receipts checking. Media type filtering (all images from chat X). Auto-translation between Hebrew and English via local LLM. Real-time webhooks instead of polling SQLite. Contact categorization and tagging.",
      highlights: [
        "Message reactions — emoji send/receive (coming soon)",
        "Quote/reply — structured reply-to messages (coming soon)",
        "Read receipts — check if messages were read (coming soon)",
        "Media type filter — all images/videos from a chat (coming soon)",
        "Auto-translation — Hebrew↔English via local LLM (coming soon)",
        "Real-time webhooks — push instead of SQLite polling (coming soon)",
      ],
    },
  ],

  golems: [
    {
      iconName: "Layers",
      title: `${skillStats.count} AI-Agnostic Skills`,
      tagline: "Same skills, any CLI — one adapter file per CLI",
      description: `Skills are written once in universal SKILL.md format, then adapted for each AI CLI via a thin adapters/ layer. A capabilities.yaml file routes each skill to the right adapters based on what each CLI supports. ${skillStats.withEvalSuites} skills ship eval suites with structured assertions. None has been evaluated on current models with the model recorded yet, so no pass rate is published.`,
      highlights: [
        `${skillStats.count} skills — pr-loop, orc, large-plan, agent-routing, and more`,
        "3-layer architecture — SKILL.md + adapters/ + capabilities.yaml",
        `${skillStats.withEvalSuites} eval suites — structured assertions, fixture-based testing`,
        "Adapters for Claude, Codex, Cursor and Gemini",
      ],
    },
    {
      iconName: "Zap",
      title: "Autonomous Coding Loop",
      tagline: "PRD stories to working code, unattended",
      description:
        "Ralph reads structured PRD stories and spawns fresh Claude instances to implement each one. Every commit is gated behind CodeRabbit AI review — if issues are found, Ralph fixes them automatically (up to 3 attempts). Failed fixes create BUG stories instead of shipping broken code. The cycle continues until all stories are complete.",
      codeExample: {
        language: "json",
        code: `{
  "id": "US-001",
  "title": "Add session export",
  "criteria": [
    "Export sessions to JSON format",
    "Include all session metadata",
    "Run CodeRabbit review - must pass",
    "Commit: feat: US-001 add session export"
  ]
}`,
        caption: "PRD story — last 2 criteria are always CodeRabbit + commit",
      },
    },
    {
      iconName: "Bot",
      title: "OrcClaude v2.0",
      tagline: "Multi-agent orchestrator with planning topology",
      description:
        "The orchestrator agent coordinates multi-agent sprints across repos. Planning topology with response markers enables structured delegation. Spawns parallel Claude workers, monitors progress via collab files, and dispatches research to specialized agents. Sequential-parallel collab chains enable fully automated handoffs between agents — zero human intervention.",
      highlights: [
        "Planning topology — structured agent delegation",
        "Collab files — async agent-to-agent communication",
        "Sequential-parallel chains — automated handoffs",
        "Sprint coordination — multi-repo, multi-agent",
        "Response markers — structured output from spawned agents",
      ],
    },
    {
      iconName: "Moon",
      title: "Autonomous Coding Loop",
      tagline: "Night Shift + PR Loop v2 — every commit reviewed",
      description:
        "Night Shift scans repos at 4am for TODOs and improvements, creates worktrees, implements changes, and gates every commit behind CodeRabbit AI review. PR Loop v2 enforces review on every commit — if issues are found, they're fixed automatically (up to 3 attempts). Failed fixes create BUG stories instead of shipping broken code. Ralph reads PRD stories and spawns fresh Claude instances to implement each one.",
      highlights: [
        "Night Shift — 4am launchd trigger, autonomous PRs",
        "PR Loop v2 — review enforcement on every commit",
        "CodeRabbit gate — AI review before merge",
        "Ralph — PRD stories to working code, unattended",
        "3-attempt fix cycle — then BUG story, never broken code",
      ],
    },
    {
      iconName: "Cloud",
      title: "Cloud + Local Split",
      tagline: "Railway for cron, Mac for real-time",
      description:
        "Railway hosts a single cloud worker running scheduled tasks: email polling (hourly), job scraping (3x/day), and daily briefing generation — all using free Gemini Flash-Lite. macOS handles everything real-time: the Telegram bot on port 3847, BrainLayer memory indexing, VoiceLayer for voice I/O, and Night Shift coding. Total cloud cost: ~$5/month.",
      highlights: [
        "Railway — email, jobs, briefing (scheduled)",
        "macOS — Telegram, memory, voice (real-time)",
        "Cloud uses Gemini (free), local uses MLX (free)",
        "~$5/month total cloud infrastructure cost",
        "State: Supabase for cloud, local files for Mac",
      ],
    },
    {
      iconName: "Wrench",
      title: "MCP Server Ecosystem",
      tagline: "8 MCP servers powering every golem",
      description:
        "Each golem declares which MCP servers it needs. BrainLayer provides memory search and a local knowledge graph. VoiceLayer speaks and listens. The email server handles triage and drafts. Plus Supabase for database, Exa for web search, Sophtron for financial data, and GLM for local inference.",
      highlights: [
        "BrainLayer — memory + knowledge graph, BrainBar daemon",
        "Email — triage & drafts",
        "VoiceLayer — voice in and out, MCP daemon",
        "Supabase — SQL & DDL access",
        "Exa — web search & code context",
        "Sophtron — bank transaction APIs",
        "GLM — local free-tier inference",
        "Jobs — discovery & matching",
      ],
    },
    {
      iconName: "Monitor",
      title: "Neural Observatory Dashboard",
      tagline: "2D canvas knowledge graph",
      description:
        "A Next.js dashboard with a d3-force 2D canvas knowledge graph and wiki synthesis panels. Entity detail panels with community clustering let you explore the knowledge graph interactively.",
      highlights: [
        "2D canvas KG — d3-force graph with zoom and filter",
        "Wiki synthesis — Neural Observatory Phase 1",
        "Entity detail panels — community clustering",
      ],
    },
  ],
};

export function getFeaturesData(slug: string): FeatureSection[] | null {
  return featuresData[slug] ?? null;
}
