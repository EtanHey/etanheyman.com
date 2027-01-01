// Getting started step-by-step content for mini-site /docs pages.

export interface GettingStartedStep {
  step: number;
  title: string;
  description?: string;
  command?: string;
  language?: string;
  note?: string;
  link?: { href: string; label: string };
}

const gettingStartedData: Record<string, GettingStartedStep[]> = {
  brainlayer: [
    {
      step: 1,
      title: "Install BrainLayer",
      description:
        "Homebrew installs the command line tool and the bridge your agents connect through. Then create the config file and an empty database.",
      command:
        "brew install etanhey/layers/brainlayer\nbrainlayer setup\nbrainlayer bootstrap-db",
      note: "pip install brainlayer (Python 3.11+) also gives you the command line tool, the Python library and the bridge. The MCP tools still need BrainBar, from step 3.",
    },
    {
      step: 2,
      title: "Index your conversations",
      description:
        "BrainLayer reads your Claude Code sessions, splits them into chunks and makes a 1024-dimension embedding for each one, on your Mac.",
      command: "brainlayer index",
      note: "Skip this if the Mac has no Claude Code sessions yet: without their folder it stops with an error. The first run downloads the embedding model. Run it again later to add new sessions.",
    },
    {
      step: 3,
      title: "Install BrainBar",
      description:
        "BrainBar is the macOS app that serves BrainLayer to your agents. Install it, then start it.",
      command:
        "brew install --cask etanhey/layers/brainbar\nbrainlayer brainbar activate",
    },
    {
      step: 4,
      title: "Connect your agent",
      description:
        "Add the bridge to ~/.claude.json, the Claude Code config. This is the path Homebrew uses on Apple Silicon.",
      command: `{
  "mcpServers": {
    "brainlayer": {
      "command": "/opt/homebrew/opt/brainlayer/bin/brainlayer-mcp-stdio-bridge"
    }
  }
}`,
      language: "json",
      note: "On an Intel Mac the path starts with /usr/local instead of /opt/homebrew. If you used pip, run which brainlayer-mcp-stdio-bridge to find yours.",
    },
    {
      step: 5,
      title: "Run your first search",
      description:
        "Ask in plain words. Each result shows its text, its project, its score and an ID you can open.",
      command: 'brainlayer search "how did I implement auth"',
    },
    {
      step: 6,
      title: "Follow new sessions (optional)",
      description:
        "Three background jobs work together: watch finds new sessions, drain saves them, and hotlane prepares them for search by meaning. Without them, run brainlayer index again when you want to catch up.",
      command:
        "brainlayer setup --launchd --target drain\nbrainlayer setup --launchd --target watch\nbrainlayer setup --launchd --target hotlane",
      note: "These commands leave the backups off. Leave out --target to install every background job, backups included. With Drive access, the backup jobs upload your database and session files to your own Google Drive; session files can also go to iCloud if you set that up.",
    },
    {
      step: 7,
      title: "Full documentation",
      description:
        "The full docs cover the tools, the search filters and the configuration options.",
      link: {
        href: "https://etanhey.github.io/brainlayer",
        label: "View BrainLayer Docs",
      },
    },
  ],

  voicelayer: [
    {
      step: 1,
      title: "Install with Homebrew",
      description:
        "The tap ships the CLI/MCP package plus the notarized VoiceBar notch app as a cask. VoiceBar owns the microphone-permissioned voice daemon, so install both.",
      command:
        "brew tap etanhey/layers\nbrew trust etanhey/layers\nbrew install etanhey/layers/voicelayer\nbrew install --cask etanhey/layers/voicebar\nvoicelayer setup",
      note: "Prefer npm? bun add -g voicelayer-mcp (or npm i -g voicelayer-mcp) installs just the CLI/MCP package.",
    },
    {
      step: 2,
      title: "Configure MCP",
      description:
        "One VoiceLayer daemon serves every session. Each session connects to it through socat, a small command line tool. Add this to any repo's .mcp.json.",
      command: `{
  "mcpServers": {
    "voicelayer": {
      "command": "socat",
      "args": ["STDIO", "UNIX-CONNECT:/tmp/voicelayer-mcp.sock"]
    }
  }
}`,
      language: "json",
    },
    {
      step: 3,
      title: "Install prerequisites",
      description:
        "For voice recording: sox (brew install sox). For local transcription: whisper.cpp (brew install whisper-cpp) plus a GGML model file. Wispr Flow's cloud is used only if you set its key (QA_VOICE_WISPR_KEY).",
      command:
        "brew install sox whisper-cpp\n# Download a model:\ncurl -L -o ~/.cache/whisper/ggml-large-v3-turbo.bin \\\n  https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-large-v3-turbo.bin",
      note: "macOS: grant microphone access to your terminal app in System Settings > Privacy > Microphone.",
    },
    {
      step: 4,
      title: "Try your first voice command",
      description:
        "Use the announce mode for a quick fire-and-forget test. The agent will speak the message aloud.",
      command:
        '// In a Claude Code session:\nvoice_speak("Hello from VoiceLayer!")',
      language: "typescript",
    },
    {
      step: 5,
      title: "Full documentation",
      description:
        "Complete reference for the voice tools, environment variables, STT backends, and session management.",
      link: {
        href: "https://etanhey.github.io/voicelayer",
        label: "View VoiceLayer Docs",
      },
    },
  ],

  cmuxlayer: [
    {
      step: 1,
      title: "Clone and build",
      description:
        "Clone the repository and build the TypeScript source. Requires Node.js 20+.",
      command:
        "git clone https://github.com/EtanHey/cmuxlayer.git\ncd cmuxlayer && npm install && npm run build",
      note: "The build compiles TypeScript to dist/index.js — the MCP server entry point.",
    },
    {
      step: 2,
      title: "Configure MCP",
      description:
        "Add cmuxlayer to your Claude Code MCP configuration (~/.claude/settings.json). The server offers its tools automatically.",
      command: `{
  "mcpServers": {
    "cmux": {
      "command": "node",
      "args": ["/path/to/cmuxlayer/dist/index.js"]
    }
  }
}`,
      language: "json",
    },
    {
      step: 3,
      title: "Spawn your first agent",
      description:
        "Use the spawn_agent tool to launch a Claude instance in a new terminal pane. The agent goes through spawning → booting → ready states automatically.",
      command: 'spawn_agent(cli: "claude", repo: "my-project")',
      note: "Supported CLIs: claude, codex, cursor, gemini, kiro. Each spawns in its own pane with state tracking.",
    },
    {
      step: 4,
      title: "Interact with agents (V2)",
      description:
        "The V2 interact tool puts the agent operations in one place, with action types: send, interrupt, model, resume, skill, usage, mcp.",
      command:
        'interact(agent: "agent-claude-my-project-x7k2", action: "send", message: "Run tests")',
    },
    {
      step: 5,
      title: "Run tests",
      description:
        "The test suite covers tool registration, agent lifecycle, V2 semantics, hierarchy, and quality tracking.",
      command: "npm test",
      note: "Uses Vitest. All tests run locally with mocked cmux client.",
    },
  ],

  "whatsapp-mcp": [
    {
      step: 1,
      title: "Clone the fork",
      description:
        "Clone this fork — it includes Unicode search fixes and dual-bridge support not in the upstream repo.",
      command:
        "git clone https://github.com/EtanHey/whatsapp-mcp.git\ncd whatsapp-mcp",
    },
    {
      step: 2,
      title: "Build and start the Go bridge",
      description:
        "The Go bridge authenticates with WhatsApp Web and stores messages in SQLite. First run shows a QR code — scan it with your phone.",
      command: "cd whatsapp-bridge && go build && ./whatsapp-bridge",
      note: "Default port: 8741 (personal). For business: WHATSAPP_BRIDGE_PORT=8742 go run main.go",
    },
    {
      step: 3,
      title: "Start the Python MCP server",
      description:
        "The MCP server connects to the SQLite database and offers the WhatsApp tools. It finds the business bridge by itself if there is one.",
      command: "cd whatsapp-mcp-server && uv run main.py",
      note: "Requires Python 3.11+ and uv. Set WHATSAPP_OWNER_JID to restrict sends to self only.",
    },
    {
      step: 4,
      title: "Configure MCP",
      description: "Add the WhatsApp MCP server to Claude Code (~/.claude/settings.json) or Cursor.",
      command: `{
  "mcpServers": {
    "whatsapp": {
      "command": "uv",
      "args": [
        "--directory", "/path/to/whatsapp-mcp-server",
        "run", "main.py"
      ]
    }
  }
}`,
      language: "json",
    },
    {
      step: 5,
      title: "Search your messages",
      description:
        "Try a Hebrew search to verify Unicode support. The instr()-based queries work for any script.",
      command: 'search_contacts(query: "שלום")',
      note: "Also works: list_messages, get_chat, list_chats, download_media, send_message, send_file, send_audio_message.",
    },
  ],

  golems: [
    {
      step: 1,
      title: "Clone the monorepo",
      command:
        "git clone https://github.com/EtanHey/golems.git\ncd golems && bun install",
      note: "Requires Bun runtime. The monorepo uses Bun workspaces for package management.",
    },
    {
      step: 2,
      title: "Set up environment",
      description:
        "Copy the example env file and fill in your API keys. At minimum you need Supabase credentials and a Telegram bot token.",
      command:
        "cp .env.example .env\n# Edit .env with your keys:\n# SUPABASE_URL, SUPABASE_SERVICE_KEY\n# TELEGRAM_BOT_TOKEN\n# ANTHROPIC_API_KEY (optional for paid LLM)",
    },
    {
      step: 3,
      title: "Start the Telegram bot",
      description:
        "The bot receives messages and routes them to domain golems via Grammy Composers.",
      command: "bun run packages/claude/src/telegram-bot.ts",
      note: "Runs locally on port 3847. Messages are routed to the appropriate golem based on command prefixes.",
    },
    {
      step: 4,
      title: "Launch the dashboard",
      description:
        "A Next.js 16 web interface with 3D brain visualization, operations view, job matches, and token tracking.",
      command: "cd packages/dashboard && npm run dev",
    },
    {
      step: 5,
      title: "Configure Night Shift (optional)",
      description:
        "Set up the launchd plist for automated coding improvements at 4am. Night Shift scans repos for TODOs, creates worktrees, implements changes, and ships PRs.",
      command:
        "# Copy the launchd plist\ncp launchd/com.golems.night-shift.plist ~/Library/LaunchAgents/\nlaunchctl load ~/Library/LaunchAgents/com.golems.night-shift.plist",
      note: "Night Shift requires CodeRabbit CLI for automated review gates.",
    },
  ],
};

export function getGettingStartedData(
  slug: string,
): GettingStartedStep[] | null {
  return gettingStartedData[slug] ?? null;
}
