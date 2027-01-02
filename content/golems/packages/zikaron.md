---
title: "BrainLayer — Memory Layer"
description: "Persistent memory for AI coding agents. One local database of your past sessions, searched by meaning and by keyword."
---

# BrainLayer (Memory)

> Persistent memory for AI coding agents. Index, search and reuse what you learned in past sessions.

## What It Does

BrainLayer (Hebrew: Zikaron, "memory") reads the session files your coding agents write and keeps them in one local, searchable database. You and your agents can then find past solutions, decisions and patterns across all your projects, by meaning or by keyword.

## Architecture

```
Session files (JSONL) from your coding agents
        |
  PIPELINE
  Extract -> Classify -> Chunk -> Embed -> Index
                                  bge-large sqlite-vec
                                  1024 dims  + FTS5
        |
~/.local/share/brainlayer/brainlayer.db
        |
  INTERFACES
  CLI                  BrainBar (macOS app)
  brainlayer search    MCP over /tmp/brainbar.sock
```

## Sources

| Source | How it gets in |
|--------|----------------|
| Claude Code history | `brainlayer index` |
| New sessions from Claude Code, Codex, Cursor and Antigravity | The optional `watch`, `drain` and `hotlane` background jobs |
| Codex CLI sessions | `brainlayer ingest-codex` |
| T3 threads | `brainlayer ingest-t3` |
| YouTube transcripts | A script in the source checkout |
| Notes | `brain_store` and `brain_digest` |

## Pipeline Stages

### 1. Extract
Reads JSONL session files. Each file is read on its own; files are not joined by time or session ID.

### 2. Classify
Content types with preservation rules:

| Type | Value | Action |
|------|-------|--------|
| `ai_code` | HIGH | Preserve verbatim |
| `stack_trace` | HIGH | Preserve exact (never split) |
| `user_message` | HIGH | Preserve |
| `assistant_text` | MEDIUM | Preserve |
| `file_read` | MEDIUM | Context-dependent |
| `git_diff` | MEDIUM | Extract changed entities |
| `build_log` | LOW | Summarize |
| `dir_listing` | LOW | Structure only |
| `noise` | SKIP | Filter out |

### 3. Chunk
Splits prose at paragraphs, then sentences, aiming at 2,000 characters. Code can be split along its syntax with tree-sitter (`pip install "brainlayer[ast]"`). Stack traces are never split.

### 4. Embed
Uses the `bge-large-en-v1.5` model (1024 dimensions). It runs on your machine.

### 5. Index
sqlite-vec for vectors and FTS5 for keywords, in one SQLite file. WAL mode lets several processes read at once. A process that finds the database locked waits for its turn.

## Interfaces

### CLI
```bash
brainlayer search "how did I implement auth"
brainlayer index                                  # Add new Claude Code sessions
brainlayer stats                                  # What your database holds
brainlayer dashboard                              # Interactive TUI
```

### MCP Server
BrainBar, a native macOS app, serves the tools on `/tmp/brainbar.sock`. Agents connect through `brainlayer-mcp-stdio-bridge`, which reconnects when BrainBar restarts. A session starts with a small core:

| Tool | Description |
|------|-------------|
| `brain_search` | Search by meaning and by keyword, with filters |
| `brain_store` | Save a note for later sessions |
| `brain_recall` | Session context and database statistics |
| `brain_expand` | Read what was said around a search result |
| `expand_palette` | Add the other tools to this session |

See [MCP Tools](/golems/docs/mcp-tools) for the rest.

## LLM enrichment is retired

Older versions used a language model to add a summary, tags and other fields to each chunk. That step is gone. Fields written back then can still be read. Indexing, search, `brain_digest` and the knowledge graph work without it.

## What can leave your machine

Indexing and search run on your machine. Backups are an optional background job: with Drive access, they upload your database and session files to your own Google Drive. Text that a search returns goes to the agent that asked, and that agent may send it to its model provider.

## Stack

- **Language:** Python 3.11+, with BrainBar in Swift
- **Embeddings:** bge-large-en-v1.5 (1024 dims)
- **Database:** SQLite with sqlite-vec and FTS5

## Source

BrainLayer is open source at [github.com/EtanHey/brainlayer](https://github.com/EtanHey/brainlayer). Install it with `brew install etanhey/layers/brainlayer`. `pip install brainlayer` gives you the command line tool without the MCP tools.
