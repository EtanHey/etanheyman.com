// Detailed architecture content for mini-site /architecture pages.
// Separate from project-showcase-config to avoid bloating the shared config.

import type { ArchitectureNode } from "./project-showcase-config";
import { skillStats } from "@/app/(golems)/golems/lib/skill-stats";

export interface CodeExample {
  language: string;
  code: string;
  caption?: string;
}

export interface InsightCallout {
  title: string;
  text: string;
}

export interface ComparisonTable {
  headers: string[];
  rows: string[][];
}

export interface ToolListItem {
  name: string;
  description: string;
}

export interface ArchitectureSection {
  title: string;
  description: string;
  diagramNodes?: ArchitectureNode[];
  toolList?: ToolListItem[];
  codeExample?: CodeExample;
  callout?: InsightCallout;
  comparisonTable?: ComparisonTable;
}

const architectureData: Record<string, ArchitectureSection[]> = {
  brainlayer: [
    {
      title: "Data Pipeline",
      description:
        "Your coding agents write each session to a JSONL file. BrainLayer turns those files into searchable notes. Extract reads each file on its own. Classify sorts the content (your messages, code, stack traces, file reads) and leaves out noise. Chunk splits prose at paragraphs, aiming at 2,000 characters, and can split code along its syntax with tree-sitter. Embed makes 1024-dimension vectors with bge-large-en-v1.5 and stores them in SQLite through sqlite-vec.",
      diagramNodes: [
        {
          icon: "MessageSquare",
          title: "Extract",
          subtitle: "JSONL → sessions",
        },
        {
          icon: "FileText",
          title: "Classify",
          subtitle: "Content-type detection",
        },
        { icon: "Scissors", title: "Chunk", subtitle: "AST-aware splitting" },
        { icon: "Binary", title: "Embed", subtitle: "bge-large 1024-dim" },
        { icon: "Database", title: "Store", subtitle: "SQLite + sqlite-vec" },
      ],
    },
    {
      title: "Hybrid Search",
      description:
        "Vector similarity alone misses exact words. BrainLayer runs two searches: by meaning, with 1024-dimension embeddings, and by keyword, with FTS5. Weighted Reciprocal Rank Fusion merges the two ranked lists. By default a keyword match weighs 0.75 and a match by meaning 0.25.",
      codeExample: {
        language: "python",
        code: `# Weighted Reciprocal Rank Fusion
for chunk_id in all_results:
    score = 0.0
    if chunk_id in semantic_results:
        score += 0.25 / (60 + semantic_rank)
    if chunk_id in keyword_results:
        score += 0.75 / (60 + keyword_rank)
    fused[chunk_id] = score`,
        caption: "A result found by both searches adds up both parts",
      },
    },
    {
      title: "Why SQLite",
      description:
        "Everything lives in a single .db file: sqlite-vec for vectors, FTS5 for keywords. There is no database server to run. WAL mode lets several processes read at once, and a process that finds the database locked waits for its turn: 5 seconds for readers, 30 for writers.",
      comparisonTable: {
        headers: ["", "BrainLayer", "pgvector", "Pinecone", "Chroma"],
        rows: [
          [
            "Deployment",
            "Homebrew",
            "PostgreSQL server",
            "Cloud SaaS",
            "Docker/Cloud",
          ],
          ["Cost", "Free", "Server costs", "$0.04/1M vec/mo", "Free (OSS)"],
          ["Offline", "Yes", "Needs DB conn", "No", "Needs server"],
          ["Portability", "Copy .db file", "pg_dump", "N/A", "Export"],
          [
            "Hybrid search",
            "FTS5 built-in",
            "Separate plugin",
            "Vector only",
            "Limited",
          ],
        ],
      },
    },
    {
      title: "MCP Integration",
      description:
        "BrainBar serves BrainLayer to any MCP client over a Unix socket. A session starts with a small core (search, store, recall, expand), so the tool list stays short. When an agent calls expand_palette, the same connection offers the rest.",
      toolList: [
        {
          name: "brain_search",
          description: "Search by meaning and by keyword",
        },
        {
          name: "brain_store",
          description: "Save a decision, a lesson or a bug for later sessions",
        },
        {
          name: "brain_recall",
          description: "Session context and database statistics",
        },
        {
          name: "brain_expand",
          description: "Read what was said around a search result",
        },
        {
          name: "expand_palette",
          description: "Add the tools below to this session",
        },
        {
          name: "brain_digest",
          description:
            "Store a long text and link the people and projects it knows",
        },
        {
          name: "brain_entity / brain_get_person",
          description: "Look up a project or a person, with relations",
        },
        {
          name: "brain_tags",
          description: "Find the tags in use",
        },
        {
          name: "brain_update / brain_archive / brain_supersede",
          description: "Change importance or tags, archive or replace a note",
        },
        {
          name: "brain_subscribe / brain_unsubscribe",
          description: "Hear about new notes from other sessions",
        },
      ],
    },
  ],

  voicelayer: [
    {
      title: "Voice Tools Pipeline",
      description:
        "voice_speak talks: announce for short updates, brief for explanations, consult before an action. It also keeps silent think notes. It picks the mode from the message when the agent does not name one. voice_ask holds the conversation: it asks, records and transcribes your answer. voice_ask_results reads earlier answers again.",
      diagramNodes: [
        { icon: "Volume2", title: "voice_speak", subtitle: "TTS, auto rate" },
        {
          icon: "MessageSquare",
          title: "voice_ask",
          subtitle: "Q&A + session lock",
        },
        {
          icon: "Zap",
          title: "Auto mode",
          subtitle: "Context-aware selection",
        },
      ],
    },
    {
      title: "Speech-to-Text Flow",
      description:
        "voice_ask waits for other speech to finish, asks its question and records your answer at 16kHz. Silero VAD notices when you stop talking. whisper.cpp then transcribes on your machine, in about 200 to 400 ms on Apple Silicon. Wispr Flow's cloud is used only if you set its key (QA_VOICE_WISPR_KEY): when you choose it, or when no local Whisper is found.",
      diagramNodes: [
        { icon: "Mic", title: "Record", subtitle: "16kHz mono" },
        { icon: "FileText", title: "Silence", subtitle: "Silero VAD" },
        { icon: "Zap", title: "whisper.cpp", subtitle: "On your machine" },
        {
          icon: "MessageSquare",
          title: "Transcription",
          subtitle: "Agent response",
        },
      ],
      callout: {
        title: "Why local by default?",
        text: "whisper.cpp needs no API key, and your audio stays on your machine unless you set a Wispr Flow key.",
      },
    },
    {
      title: "Text-to-Speech Flow",
      description:
        "Edge-TTS speaks with Microsoft's neural voices, free and online. Each mode has its own speed: announce is a little faster, brief a little slower. Texts of 300 characters or more are slowed down further. Stop playback from VoiceBar, or with voicelayer speak --stop.",
      diagramNodes: [
        { icon: "FileText", title: "Text", subtitle: "Agent response" },
        { icon: "Volume2", title: "Edge-TTS", subtitle: "Neural synthesis" },
        {
          icon: "Radio",
          title: "Rate Adjust",
          subtitle: "Mode + length aware",
        },
        { icon: "Mic", title: "Play", subtitle: "afplay / mpv" },
      ],
    },
    {
      title: "Session Booking",
      description:
        "Only one session can use the microphone at a time. VoiceLayer keeps a small JSON lock file with the owner's process ID, session ID and start time. The file is created in one atomic step, so two sessions cannot take it together. To see if the owner is still alive, VoiceLayer checks whether that process still runs. If it is gone, the lock is cleared.",
      codeExample: {
        language: "typescript",
        code: `// Atomic lock creation (TOCTOU-safe)
writeFileSync(lockPath, JSON.stringify({
  pid: process.pid,
  sessionId,
  startedAt: new Date().toISOString()
}), { flag: 'wx' });

// Dead process detection
try {
  process.kill(lockPid, 0); // alive
} catch {
  unlinkSync(lockPath);     // stale → cleanup
}`,
        caption: "Lockfile mutex with dead process cleanup",
      },
      callout: {
        title: "Why lockfile over semaphore?",
        text: "Lockfiles work across process boundaries without kernel objects or special privileges. Dead process detection via signal-zero is a Unix classic. Simple and reliable.",
      },
    },
  ],

  cmuxlayer: [
    {
      title: "MCP Tool Layers",
      description:
        "The tools come in three layers. Layer 1 controls terminal panes (list, split, read, send, send_key, rename, status, progress, notify, close, browser). Layer 2 runs agents (spawn, stop, send_to, read_output, wait_for, wait_for_all, list, get_state). Layer 3 is the V2 facade (interact and kill), which puts the agent operations behind one flat API.",
      diagramNodes: [
        {
          icon: "Terminal",
          title: "Surface Layer",
          subtitle: "Terminal panes",
          children: ["list", "split", "read", "send", "notify", "browser"],
        },
        {
          icon: "Bot",
          title: "Agent Layer",
          subtitle: "Lifecycle",
          children: ["spawn", "stop", "send_to", "wait_for_all"],
        },
        {
          icon: "Zap",
          title: "V2 Facade",
          subtitle: "interact + kill",
        },
      ],
    },
    {
      title: "Agent State Machine",
      description:
        "Each spawned agent transitions through a deterministic state machine: spawning → booting → ready → working → done. Boot detection uses screen content polling to determine when the CLI has finished loading. State transitions are event-driven — wait_for blocks until the target state is reached. Stale agents are detected via PID liveness checks.",
      diagramNodes: [
        { icon: "Loader", title: "Spawning", subtitle: "tmux pane created" },
        { icon: "Clock", title: "Booting", subtitle: "CLI loading" },
        { icon: "CheckCircle", title: "Ready", subtitle: "Boot detected" },
        { icon: "Wrench", title: "Working", subtitle: "Prompt sent" },
        { icon: "Check", title: "Done", subtitle: "Output extracted" },
      ],
      callout: {
        title: "Why state machines?",
        text: "Without lifecycle tracking, orchestrating multiple agents is guesswork. The state machine lets OrcClaude spawn 5 agents, wait_for each to reach 'ready', then send prompts — all with deterministic ordering.",
      },
    },
    {
      title: "cmux Socket Protocol",
      description:
        "CmuxLayer communicates with cmux via a Unix domain socket, achieving 1,423x speedup over CLI subprocess spawning. Every tool call serializes to a JSON command, sends it through the socket, and receives a typed response. The socket path is auto-discovered from the CMUX_SOCKET environment variable or defaults to the standard cmux socket location.",
      codeExample: {
        language: "typescript",
        code: `// Socket command flow
const socket = net.connect(CMUX_SOCKET);
socket.write(JSON.stringify({
  type: "new_split",
  direction: "horizontal",
  command: "claude --dangerously-skip-permissions"
}));

// Response: { id: "surface-42", ok: true }
// 1,423x faster than: child_process.exec("cmux split ...")`,
        caption: "Native MCP over Unix socket — no CLI subprocess overhead",
      },
    },
    {
      title: "Browser Surface Integration",
      description:
        "The browser_surface tool opens Playwright-controlled browser instances as cmux panes. A single tool with 8 action types: open (launch browser), navigate (go to URL), snapshot (capture visible state), click (element interaction), type (text input), eval (run JavaScript), wait (element/timeout), and url (get current URL). Enables visual verification alongside terminal agents in the same orchestration flow.",
      diagramNodes: [
        { icon: "Globe", title: "Open", subtitle: "Launch Playwright" },
        { icon: "Navigation", title: "Navigate", subtitle: "Go to URL" },
        { icon: "Camera", title: "Snapshot", subtitle: "Capture state" },
        { icon: "MousePointer", title: "Interact", subtitle: "Click + type" },
        { icon: "Code", title: "Evaluate", subtitle: "Run JavaScript" },
      ],
    },
    {
      title: "Security & Quality Guards",
      description:
        "Repository names are sanitized before shell execution — only alphanumeric characters, hyphens, underscores, and dots pass through. Agent IDs include random suffixes to prevent collision when spawning multiple agents for the same repo. Every tool validates its input via Zod schemas. Mode enforcement: manual mode makes all mutating tools read-only. Agent quality tracking (unknown → verified → suspect → degraded) lets orchestrators filter unreliable output.",
      comparisonTable: {
        headers: ["Guard", "Mechanism", "Why"],
        rows: [
          ["Repo sanitization", "Regex allowlist", "Prevents shell injection"],
          ["ID collision", "Random suffix", "Safe parallel spawns"],
          [
            "Input validation",
            "Zod schemas on every tool",
            "Type-safe at boundary",
          ],
          ["Mode enforcement", "Manual = read-only", "Safe observation mode"],
          ["Spawn depth", "MAX_SPAWN_DEPTH=2", "Prevents recursion bombs"],
          ["Child cap", "MAX_CHILDREN_PER_AGENT=10", "Resource limits"],
        ],
      },
    },
  ],

  "whatsapp-mcp": [
    {
      title: "Go Bridge Architecture",
      description:
        "The Go bridge uses whatsmeow to authenticate with WhatsApp Web via QR code scan. Messages are stored in a local SQLite database. A REST API on port 8741 (personal) or 8742 (business) exposes send operations. The bridge runs as a long-lived process that maintains the WhatsApp Web session.",
      diagramNodes: [
        { icon: "Smartphone", title: "WhatsApp Web", subtitle: "QR auth" },
        { icon: "Code", title: "whatsmeow", subtitle: "Go client library" },
        { icon: "Database", title: "SQLite", subtitle: "Message store" },
        { icon: "Server", title: "REST API", subtitle: "Port 8741/8742" },
      ],
    },
    {
      title: "Unicode Search Fix",
      description:
        "SQLite's built-in LOWER() function only handles ASCII characters (A-Z → a-z). For Hebrew, Arabic, emoji, and CJK text, LOWER() is a no-op — the text passes through unchanged. The upstream repo's LOWER(column) LIKE LOWER(?) pattern silently fails for non-Latin scripts. Our fork replaces this with instr()-based matching: a dual check that handles both case-insensitive Latin and direct Unicode byte-level matching.",
      codeExample: {
        language: "python",
        code: `# Upstream (broken for Hebrew/Arabic/CJK):
WHERE LOWER(chats.name) LIKE LOWER(?)
# → LOWER("שלום") returns "שלום" unchanged
# → LIKE "%שלום%" may fail on substring match

# Our fork (works for all Unicode):
WHERE instr(LOWER(chats.name), LOWER(?)) > 0
   OR instr(chats.name, ?) > 0
# → instr() does byte-level substring matching
# → Dual check: case-insensitive Latin + direct Unicode`,
        caption: "Applied to list_chats, list_messages, and search_contacts",
      },
      callout: {
        title: "Why not ICU extension?",
        text: "SQLite can load the ICU extension for proper Unicode collation, but it requires a C library dependency and isn't available in all environments. instr() is built-in, zero-dependency, and works everywhere SQLite runs.",
      },
    },
    {
      title: "Dual-Bridge Auto-Detection",
      description:
        "The Python MCP server checks for a business bridge database at whatsapp-bridge-business/store/messages.db. If it exists, it connects to the business bridge. Otherwise it falls back to the personal bridge at whatsapp-bridge/store/messages.db. Environment variables WHATSAPP_DB_PATH and WHATSAPP_API_URL override auto-detection for custom setups.",
      diagramNodes: [
        {
          icon: "Smartphone",
          title: "Personal Bridge",
          subtitle: "Port 8741",
        },
        {
          icon: "Briefcase",
          title: "Business Bridge",
          subtitle: "Port 8742",
        },
        {
          icon: "GitBranch",
          title: "Auto-Detect",
          subtitle: "Check file existence",
        },
        {
          icon: "Database",
          title: "SQLite DB",
          subtitle: "Shared schema",
        },
        {
          icon: "Wrench",
          title: "Python MCP",
          subtitle: "instr() search",
        },
      ],
    },
    {
      title: "MCP Tool Organization",
      description:
        "The tools are split into query and mutation. Query tools cover every read pattern: search contacts by name or phone, list messages with filters (chat, sender, date range, content), get chat metadata, fetch message context around a specific message, and download media (images, videos, audio). Mutation tools handle sending: text messages, files with captions, and voice messages with automatic Opus/OGG conversion via FFmpeg.",
      toolList: [
        {
          name: "search_contacts",
          description: "Unicode-safe name + phone search",
        },
        {
          name: "list_messages",
          description: "Filter by chat, sender, date, content",
        },
        {
          name: "list_chats",
          description: "All chats with optional last-message preview",
        },
        { name: "get_chat", description: "Chat metadata by JID" },
        {
          name: "get_direct_chat_by_contact",
          description: "Find DM chat for a contact",
        },
        {
          name: "get_contact_chats",
          description: "All chats involving a contact",
        },
        {
          name: "get_last_interaction",
          description: "Most recent message with a contact",
        },
        {
          name: "get_message_context",
          description: "Messages around a specific message ID",
        },
        {
          name: "download_media",
          description: "Images, videos, audio from messages",
        },
        { name: "send_message", description: "Text message to a JID" },
        { name: "send_file", description: "File with optional caption" },
        {
          name: "send_audio_message",
          description: "Voice message with FFmpeg Opus conversion",
        },
      ],
    },
    {
      title: "Self-Chat Safety",
      description:
        "When WHATSAPP_OWNER_JID is set, all send operations (send_message, send_file, send_audio_message) are restricted to the owner's JID — effectively a 'Saved Messages' mode. Read operations remain unrestricted, so Claude can search and reference any conversation. Phone numbers are normalized: leading '+' stripped, whitespace removed, @s.whatsapp.net appended.",
      callout: {
        title: "Why self-chat?",
        text: "Letting an LLM send messages to arbitrary contacts is dangerous. Self-chat mode lets Claude use WhatsApp as a note-taking and reference tool without risk of accidentally messaging people. Read everything, send only to yourself.",
      },
    },
  ],

  golems: [
    {
      title: "Monorepo Structure",
      description: `12 packages in a Bun monorepo. @golems/shared is the foundation: Supabase client, multi-backend LLM routing, email processing, state management. Domain golems (jobs, recruiter, coach, teller, content) are self-contained Claude Code plugins. ${skillStats.count} skills, ${skillStats.withEvalSuites} of them with eval suites. The dashboard is a Next.js app with 2D canvas knowledge graph and Neural Observatory. Each package deploys independently but shares types and utilities through the foundation layer.`,
      diagramNodes: [
        {
          icon: "Package",
          title: "Foundation",
          subtitle: "@golems/shared",
          children: ["Supabase", "LLM Router", "Email", "State"],
        },
        {
          icon: "Bot",
          title: "Domain",
          subtitle: "7 golems",
          children: ["Jobs", "Recruiter", "Coach", "Teller", "Content"],
        },
        {
          icon: "Layers",
          title: "Skills",
          subtitle: `${skillStats.count} AI-agnostic`,
          children: ["SKILL.md", "Adapters", "Evals"],
        },
        {
          icon: "Monitor",
          title: "Dashboard",
          subtitle: "KG Canvas + Observatory",
        },
        {
          icon: "Send",
          title: "Telegram",
          subtitle: "Grammy bot",
        },
      ],
    },
    {
      title: "Cloud + Local Split",
      description:
        "Two environments, each tuned for its workload. Railway runs the cloud worker: scheduled cron tasks for email polling (hourly), job scraping (3x/day Sun-Thu), daily briefings, and content learning. macOS handles real-time services: Telegram bot (Grammy, port 3847), BrainLayer indexing, VoiceLayer I/O, and Night Shift autonomous coding at 4am via launchd.",
      comparisonTable: {
        headers: ["", "Railway (Cloud)", "macOS (Local)"],
        rows: [
          ["Workload", "Scheduled cron tasks", "Real-time services"],
          [
            "LLM Backend",
            "Gemini Flash-Lite (free)",
            "MLX / GLM (free) → Haiku (paid)",
          ],
          ["State", "Supabase", "Local files"],
          [
            "Services",
            "Email, Jobs, Briefing",
            "Telegram, Memory, Voice, Night Shift",
          ],
          ["Cost", "~$5/mo Railway", "$0 (Mac Mini)"],
        ],
      },
    },
    {
      title: "Multi-LLM Routing",
      description:
        "Every LLM call goes through a routing layer that prefers free models. The hierarchy: MLX on Apple Silicon (21-87% faster than Ollama, $0), local GLM-4.7-Flash via Ollama ($0), Gemini 2.5 Flash-Lite (free tier, 1K RPD), Groq Llama 4 Scout (free tier), then Claude Haiku 4.5 (paid, last resort). Same runLLM() interface everywhere. Backend selection is just an env var.",
      codeExample: {
        language: "typescript",
        code: `// Same interface, any backend
import { runLLM } from "@golems/shared/lib/llm";

const result = await runLLM(prompt);
// Routes based on LLM_BACKEND env var:
// "mlx" → local Apple Silicon (fastest)
// "glm" → local Ollama (free)
// "gemini" → cloud free tier
// "haiku" → paid fallback`,
        caption: "Consumer code is identical regardless of LLM backend",
      },
    },
    {
      title: "Autonomous Loop",
      description:
        "Ralph turns PRD stories into working code without human intervention. PR Loop v2 enforces CodeRabbit AI review on every commit. Failed reviews trigger automatic fix-iterate-review cycles (max 3 attempts). Night Shift extends this at 4am: scans repos for TODOs, creates worktrees, ships PRs while the developer sleeps. OrcClaude v2.0 coordinates multi-agent sprints with planning topology and structured response markers.",
      diagramNodes: [
        { icon: "FileText", title: "PRD", subtitle: "Stories + criteria" },
        { icon: "Bot", title: "OrcClaude", subtitle: "Coordinate agents" },
        { icon: "Wrench", title: "Implement", subtitle: "Parallel workers" },
        { icon: "Shield", title: "CodeRabbit", subtitle: "AI review gate" },
        { icon: "GitBranch", title: "PR Loop v2", subtitle: "Review-enforced" },
      ],
      callout: {
        title: "CodeRabbit as quality gate",
        text: "Every autonomous commit must pass AI code review first. If CodeRabbit finds issues, Ralph fixes them automatically. If the fix fails after 3 attempts, it creates a BUG story instead of shipping broken code.",
      },
    },
    {
      title: "MCP Ecosystem",
      description:
        "8 MCP servers powering every golem. BrainLayer: memory and a local knowledge graph, served by BrainBar. Email: triage and drafts. VoiceLayer: voice in and out. Plus Supabase for database, Exa for web search, Sophtron for financial data, GLM for local inference. Each golem declares which MCP servers it needs via context profiles.",
      diagramNodes: [
        {
          icon: "Brain",
          title: "BrainLayer",
          subtitle: "Memory + daemon",
        },
        { icon: "Mail", title: "Email", subtitle: "Triage + drafts" },
        { icon: "Mic", title: "VoiceLayer", subtitle: "Voice + daemon" },
        { icon: "Database", title: "Supabase", subtitle: "SQL + DDL" },
        {
          icon: "Wrench",
          title: "Others",
          subtitle: "More servers",
          children: ["Exa", "Sophtron", "GLM", "Jobs"],
        },
      ],
    },
  ],
};

export function getArchitectureData(
  slug: string,
): ArchitectureSection[] | null {
  return architectureData[slug] ?? null;
}
