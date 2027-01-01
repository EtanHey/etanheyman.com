---
sidebar_position: 8
---

# Engineering Journey

A dated log of how one developer and Claude Code built the Golems monorepo, from the Ralph coding loop to the current skill library.

## Origins

### Pre-2026: Ralph — The Autonomous Coding Loop

Before the Golems ecosystem existed, there was **Ralph** — an autonomous AI coding loop that reads PRD stories and implements them one by one.

Ralph started as a zsh script that spawns fresh Claude sessions in a loop:

```
while stories remain:
  spawn fresh AI → read PRD → implement story → review → commit
done
```

Then came **ralph-ui** — a React Ink terminal dashboard built with node-pty. A real-time CLI interface showing progress bars, story boxes, CodeRabbit review status, iteration headers, and PTY output from the running Claude session. Components like `AliveIndicator`, `HangingWarning`, and `RetryCountdown` handled the reality of autonomous AI: sometimes it hangs, sometimes it fails, and it needs to retry.

Ralph proved that AI could work autonomously on structured tasks. The question became: what if we applied this pattern to *everything* — email, jobs, outreach, finances? That's where Golems began.

### Jan 11, 2026: Memory First

The project started with a question: *what if AI agents could remember?*

Instead of building golems first, we built **BrainLayer** (originally Zikaron, Hebrew for "memory") — a memory layer using sqlite-vec and bge-large-en-v1.5 embeddings. The insight: memory enables everything else. Without it, every agent session starts from zero.

**Key decisions:**
- sqlite-vec over ChromaDB (stable, zero-dependency, local-first)
- bge-large-en-v1.5 for embeddings (best Hebrew+English support, 1024 dims, MIT license)
- Python daemon with FastAPI (fast iteration, existing ML ecosystem)
- Hybrid search: BM25 + semantic for both keyword and conceptual recall

> "AI is not a tool you use, but a capacity you schedule. Distribute cognition like compute: allocate it, queue it, keep it hot."
> — Boris Cherny, Claude Code creator

### Jan 13: Architecture Crystallizes

Chose monolithic Python daemon over microservices. One process, one database. BrainLayer's local database has since grown to more than 800,000 conversation chunks (805,430 as of September 2026).

### Jan 17: First Golem — Email Router

The EmailGolem was born: a Gmail poller that classifies incoming email by domain, scores relevance with Ollama, and routes to the right golem.

**The key insight that shaped everything:**

> "Golems = domain experts, not I/O channels."

An EmailGolem doesn't "do email." It's a triage specialist that happens to receive email as input. A RecruiterGolem doesn't "use LinkedIn." It's an outreach strategist that uses whatever channels reach the target.

### Jan 20: Job Scraper

JobGolem scraped SecretTLV, Goozali, and Drushim for Israeli tech jobs. Built an Elo rating system for match quality. Hit rate limiting immediately — learned to add tiered prefiltering (title → requirements → LLM) to reduce API calls.

### Jan 25: Cloud Migration Strategy

**Decision:** Hybrid architecture instead of full cloud.

```
Mac (Brain)              Railway (Body)
├── Telegram bot         ├── Email poller
├── Night Shift          ├── Job scraper
├── Notifications        └── Briefing generator
└── Ollama (local LLM)
```

The Mac makes decisions. The cloud collects data. Supabase sits in between as the shared state layer.

---

## Multi-Agent Emergence

### Jan 26: Async Collaboration Protocol

Built a file-based inter-session communication protocol before anyone else had one:

```markdown
## From: golem-session @ 2026-01-26 01:35
**Topic:** Integrating BrainLayer Active Learning
Hey farther-steps Claude! I'm working on MP-128...

## From: farther-steps-session @ 2026-01-26 11:45
**Re:** Integrating BrainLayer Active Learning
Hey! Just finished documenting farther-steps...
```

**Rules:** Append-only, timestamped, session-attributed. No overwrites. Close when consensus reached.

This predates Anthropic's native Agent Teams by **11 days**.

### Jan 26 – Feb 6: Wave System & Personality Emergence

Ran 8 waves of async collaboration with named agent personalities. Something unexpected happened — **the names shaped the behavior**:

| Wave | Focus | Agents | Emergent Behavior |
|------|-------|--------|-------------------|
| 3 | Async Collaboration | CadenceClaude, OutreachGuru, ProfileArchitect | CadenceClaude started using temporal metaphors naturally |
| 5 | Filtering | Promptis, Scout, Velocity | Scout developed a cautious, thorough style |
| 6 | Sources | Hunter, SourceHunter, Watchman | Watchman became vigilant, monitoring-focused |
| 7 | Verification | PipelinePete, PixelPolice, SchemaScout | PixelPolice obsessively checked visual details |
| 8 | Final Verify | StatusVerifier, GPT-5.2 Codex | Cross-model verification |

> "Personalities emerged organically. We didn't program them — giving agents names and roles made them develop distinct communication styles."

### Jan 30: Interview Practice System

Discovered Cantaloupe AI's approach to interview coaching. Built 7 interview modes with Elo tracking: Leetcode, System Design, Debugging, Code Review, Behavioral-Technical, Optimization, Complexity.

---

## Building the Ecosystem

### Feb 1: Persistent Sessions

Solved the "fresh context" problem: use Claude Code's `--resume` flag per-golem. NightShift remembers what it built yesterday. RecruiterGolem remembers which companies it already researched.

### Feb 2: Monorepo Consolidation

Three-Claude merge brought everything under one roof:
- `packages/autonomous/` — All golems, Telegram bot, Night Shift
- `packages/ralph/` — Autonomous coding loop (PRD-driven)
- `packages/brainlayer/` — BrainLayer memory layer (Python + sqlite-vec)

Three parallel Claude sessions coordinated via the collab protocol. Audit trail: 745 lines.

> "Agents must check back MULTIPLE times, not just dump and leave. React to each other — this is collaboration, not parallel dumping."

### Feb 2: BrainLayer Proves Itself

The async collaboration protocol from Jan 26 was needed again. Instead of manually finding it:

```bash
brainlayer search "collaborative claudes parallel sessions coordination"
# Found in ~2s, score: 0.715
# Rediscovered claude-collab.md automatically
```

Knowledge created 7 days earlier was instantly retrievable — without explicit tagging. The memory layer works.

### Feb 3-4: RecruiterGolem Priority Shift

Job hunting became urgent. RecruiterGolem moved to #1 priority.

**The 80/20 insight:** 80% of the job hunt is networking/outreach, 20% is applications. The hidden job market is 80% — most jobs are never posted.

**Contact discovery strategy:**
1. GitHub org → top contributors → free emails
2. LinkedIn → Claude in Chrome scrape
3. Hunter.io → domain email pattern matching (50 free/month)
4. Lusha → direct lookups (5 free/month, save for high-value targets)

### Feb 5: Content Pipeline Architecture

Designed a multi-model content pipeline:

```
Research (Cursor CLI) → Draft (Claude) → Verify (Cursor) → Approve → Post
```

Cursor's `@codebase` semantic indexing finds related code without exact matches — faster and cheaper than Claude for bulk research.

### Feb 5-6: Anthropic Ships Native Agent Teams

Anthropic released Agent Teams (v2.1.32+):
- Parallel agents in tmux sessions
- `Shift+Up/Down` to switch between teammates
- Memory frontmatter scoping

**What we had that native didn't:**

| Capability | Our System | Native Teams |
|-----------|-----------|--------------|
| Parallel execution | Task spawning | tmux |
| Agent personalities | Named + role-based | None |
| Consensus protocols | 20-pass verification | None |
| Async file communication | claude-collab.md | None |
| Wave iteration | Retry on failure | None |
| Audit trail | tracker.md + round-N | None |
| Identity emergence | Organic from naming | None |

**Strategic decision:** Keep critique-waves protocol, enhance with native hooks.

---

## Rapid Build Phase

### Feb 6-7: Four Phases in 48 Hours

Built the full ecosystem in a concentrated sprint:

**Phase 1 — Ship What's Built:** 8 bug fixes, email routing, reply drafting, follow-up tracking, shared types, agent-runner.ts. 333 tests passing at this point.

**Phase 2 — Cloud Offload:** Mac = brain, Railway = body. Supabase migration (8 new tables), Dockerfile, dual-mode notification sender, state store abstraction. Cost tracking: Haiku 4.5 at $0.80/MTok input.

**Phase 3 — TellerGolem:** Tax categorization by IRS Schedule C category, payment failure alerts via Telegram, monthly/annual expense reports. 29 new tests (TDD).

**Phase 4 — Tooling:** Helpers layer (rate-limited API wrappers), DeepSource static analysis, skills catalog CLI, plugin architecture, session forking, Playwright E2E scaffold.

**Sprint count:** 400+ tests at the time, 35 plan items completed, 7 MCP tools. (Post-Phase 8 componentization: 1,148 tests, 3,990 assertions across 14 packages.)

### Feb 7: Distribution Strategy

Designed a three-tier distribution model:

**Tier 1 — Easy:** Install MCP servers, run `golems setup`. Job scraping, email routing, notifications work out of the box.

**Tier 2 — Power User:** Feed your communication data to BrainLayer, get a personalized style card. Customized golem personas, personalized outreach voice.

**Tier 3 — Developer:** Custom skills, new golems, modified contexts. Contribute back to the framework.

> "Ship the skeleton, keep the soul local."

### Feb 7: Public vs Local Split

Scrubbed personal data from the public repo. What ships: example contexts, MCP servers, skills framework, `golems setup` wizard, Docusaurus docs. What stays local: planning docs, style card, job preferences, BrainLayer database, communication archives.

---

## Critique Waves: The Consensus Engine

The most novel pattern — a **debate protocol** for multi-agent correctness:

```text
Setup → instructions.md + tracker.md
  ↓
Launch Wave (3 parallel agents)
  ↓
Each agent writes to round-N-agent-X.md
  ↓
Tally: ALL PASS → increment | ANY FAIL → reset to 0
  ↓
Goal: 20+ consecutive passes = consensus
```

This isn't task distribution — it's verification through independent agreement. Native Agent Teams splits work and merges. Critique Waves verifies that multiple agents independently reach the same conclusion.

---

## The Stack

Built entirely with:

- **Bun** — Runtime + test runner + bundler
- **Claude Code** — Primary development tool (Opus 4.5/4.6)
- **Supabase** — PostgreSQL + auth + RLS
- **Railway** — Cloud deployment
- **Grammy** — Telegram bot framework
- **sqlite-vec** — Local vector search (BrainLayer)
- **Next.js** — Documentation site (etanheyman.com/golems)

### Feb 7: BrainLayer sqlite-vec Migration

ChromaDB was too slow for real-time search (30s cold start). Migrated to **sqlite-vec** with APSW — search dropped to under 2 seconds. bge-large-en-v1.5 embeddings (1024 dims) with MPS acceleration on Apple Silicon. The daemon architecture (`/tmp/brainlayer.sock`) keeps the model hot.

### Feb 7: TellerGolem — Tax Season Prep

With tax season approaching, TellerGolem was born: IRS Schedule C expense categorization via LLM, payment failure detection (regex + LLM confirmation), monthly and annual reports. Integrated into the email router — subscription emails automatically get categorized and tracked.

### Feb 7: Docsite Launch

Documentation site with an alchemical workshop theme (ember/obsidian palette), later ported from Docusaurus to Next.js at etanheyman.com/golems. Interactive terminal hero showcasing all golems, Telegram mock showing real notification flows, Mermaid architecture diagrams. Built with help from 5 CLI agents running in parallel (Gemini, Cursor, Codex, Kiro, Haiku).

### Feb 7: Claude Cowork Research

Researched Claude Cowork (web interface) as a distribution channel. Key findings:

- **Claude Code plugin FIRST** — build Golems as CC plugin, same structure converts to Cowork later
- **Cowork limitations:** No daemon management, single-session, no process spawning
- **Verdict:** NOT viable as full plugin. Read-only dashboard OK (show status, recent jobs). "The README is the API" — any Claude can operate the golems CLI
- **Non-technical users:** Ask their Claude "update my golems" — Claude reads the CHANGELOG and walks them through setup in natural language

The CLAUDE.md files ARE the docs for both humans and Claude agents. This means any Claude — Code, Cowork, or API — can operate Golems by reading the repo.

### Feb 7: Epoch 2 — The v2 Plan System

With the foundation built, we created a **folder-based planning system** — each phase gets its own folder with a README.md (plan steps) and findings.md (research results, cross-phase knowledge).

26 phases planned across the full vision:

| Phase | What | Status |
|-------|------|--------|
| Hero v2 | Tab pop animation, logo in terminal, Telegram bidirectional sync, dynamic 3rd button | Done |
| Character Research | Authentic golem identity from Jewish folklore — Prague Golem, Emet/Met, clay creatures | Done |
| React Ink TUI | Terminal dashboard with GolemCard components, expandable "trailers" per golem | Done |
| Content + Claude 4.6 | Research pipeline, Claude 4.6 capabilities audit | Done |
| README + Privacy | Scrub personal data, improve public-facing docs | Done |
| Unified Shell | Centralized shell system across all golem sessions | Done |
| etanheyman.com Integration | Supabase migration, slug URLs, docs link | Done |
| Per-Repo Sessions | Each repo gets its own persistent Claude session | Done |
| Teaching Vision | Design doc + memory folders for guided CLI | Done |
| Admin Dashboard | TypeScript fix, partial wiring (jobs live) | Done |
| Security Hardening | Gibberish detection, RLS, headers, API audit | Done |
| Test Maintenance | Isolated test runner for bun env pollution | Done |
| NightShift Upgrade | Self-healing agent patterns, smarter retry | Planned |
| Wizard | Interactive `golems setup` installer | Planned |
| `/large-plan` Skill | Extract this planning system into a reusable skill | Planned |

**Key pattern discovered:** The findings.md files in each phase folder ARE the async collaboration layer. Agents write research to them, and cross-phase routing in the main README connects knowledge across phases. This is the same collab protocol from Jan 26, formalized.

### Feb 7: Golem Trailers — Show Don't Tell

Each golem tab in the docsite terminal hero now shows a real action demo instead of generic status lines:

- **ClaudeGolem:** `$ claude -c --resume` — context-loaded session, BrainLayer memory
- **EmailGolem:** `$ golems email --triage` — inbox scan, category routing, draft replies
- **RecruiterGolem:** `$ golems recruit --find` — Exa search, scoring, outreach drafting, interview practice
- **TellerGolem:** `$ golems teller --briefing` — spend tracking, category breakdown, tax deductions
- **JobGolem:** `$ golems jobs --matches` — fit scoring, auto-apply tracking

The concept: every golem tab is a "trailer" showing what it actually does, not a dashboard of numbers.

---

## Phase 8: The Componentization (Feb 8–11)

The monolith that worked needed to become a plugin ecosystem that scales.

### The Problem

Everything lived in `packages/autonomous/` — a single package with all golems, all services, all infrastructure. It worked, but:
- Couldn't install a single golem as a Claude Code plugin
- Tight coupling between golems made changes risky
- No clear boundaries for contributors
- Test failures in one area blocked everything

### The Solution: 9-Phase Migration

Planned and executed a 9-phase componentization with a strict policy: if anything breaks or feels wrong, **stop and notify on Telegram**. No improvising through blockers.

| Phase | What Happened | Tests After |
|-------|-------------|-------------|
| **1. Extract Shared** | Created `@golems/shared` — Supabase, LLM, email, state, notifications. 12 files moved. | 890 pass |
| **2. Decouple** | Broke all cross-golem imports. Added `getStatus()` to every golem. Zero cross-golem business logic imports. | 890 pass |
| **3. Thin Router** | Telegram bot from 1,957 lines to 97. Each golem gets its own Grammy Composer. | 890 pass |
| **4. Bun Workspaces** | Created 8 package scaffolds. Moved ~80 files via `git mv`. 90 strangler wrappers for backward compat. | 862 pass |
| **5. CC Plugins** | Created `plugin.json` for 7 packages. Wrote CLAUDE.md per golem. 16 skills, 3 agents. | — |
| **6. CoachGolem** | Brand new golem: Google Calendar sync, daily planning, ecosystem status aggregation. 15 tests. | +15 pass |
| **7. Services** | Cloud Worker, Night Shift, Briefing moved to `@golems/services`. Root Dockerfile for Railway workspace. | — |
| **8. Infrastructure** | Launchd plists updated. `load-env.ts` made workspace-aware. Pre-commit hook fixed. | — |
| **9. Distribution** | npm metadata on all packages. READMEs per package. Root CLAUDE.md rewritten. | **1,148 pass** |

### Key Decisions

**Strangler wrappers over big bang.** `packages/autonomous/` kept 1-line re-exports so nothing broke during migration. Tests still pass through the old paths. Zero downtime — the Telegram bot stayed live through all 9 phases.

**EmailGolem dissolved into shared.** Email is infrastructure (polling, scoring, routing), not domain expertise. The email subsystem lives in `@golems/shared/email/` — every golem can receive emails routed to it.

**CLI agents as research assistants.** Cursor with `@codebase` did the bulk file-move planning (282-line manifest). Gemini handled web research. Each phase step was tagged with its executor: `[Opus]`, `[Cursor work]`, `[Gemini research]`, `[context7]`, `[bun test]`, `[manual]`.

### The Result

```
Before:  1 package, ~890 tests, tightly coupled
After:   14 packages, 1,148 tests, each golem independently installable
```

6 golems (Claude orchestrator + Recruiter, Teller, Job, Coach, Content domain experts), plus @golems/shared (including the Email system), @golems/services, Ralph, and BrainLayer.

---

## March 2026: Architecture Maturity

### Three-Daemon Architecture
BrainBar (Swift, 209KB), VoiceBar (Swift, LaunchAgent), and cmux native MCP — three persistent macOS daemons providing memory, voice, and terminal orchestration. All communicate via Unix domain sockets.

### Planning Topology (R31 Discovery)
Multi-agent debate **degrades** sequential reasoning by 39-70% (Google DeepMind, Dec 2025). The ecosystem now uses **planner-worker topology**: one agent plans, domain experts provide intel, workers execute independently. No flat debate.

### Compaction Defense System
Claude Code compacts (compresses) long conversations, losing context. The defense: Compact Instructions in CLAUDE.md survive compaction, a PreCompact hook auto-stores state to BrainLayer, and a SessionStart hook re-injects relevant memories.

### Enrichment v2
Faceted tag schema (`dom:`, `act:`, `object:`) replaces flat activity-based tags. 98% pilot success rate on 100-chunk sample. Enables topic-aware search instead of keyword-only.

### BrainLayer Dedup
326K → 223K chunks (-32%). UNIQUE index on content_hash prevents future duplicates. FTS5 rebuilt, search 20-30% faster.

---

## Late March 2026: Ecosystem Velocity

### brain_digest Ships
The long-awaited `brain_digest` tool is fully operational — extracts entities, relations, and action items from raw content in three modes (auto, conversation, document). Combined with `brain_store`, `brain_entity`, and `brain_expand`, BrainLayer now has 12 MCP tools. The knowledge base has grown to 284K+ chunks.

### QA Video Pipeline
The `/qa-video` skill ships — a video-based QA pipeline where screen recordings with narration are processed into structured findings. The "stalker pipeline" captures video, correlates click events with screen state, and produces actionable bug reports. Multi-round iteration: record, process, fix, retest.

### OrcClaude v2.0
The orchestrator agent reaches v2.0: sprint management, cross-repo coordination via cmux, background agent spawning and monitoring, research dispatch, and collab kickoffs. The planner-worker topology from R31 is now the default: orcClaude plans, domain experts provide intel, workers execute independently.

### 55 Skills, 40 with Eval Suites
The skill library grows from 46 to 55 skills. 40 skills have eval suites with structured assertions. The adapter layer makes every skill AI-agnostic — the same skill works across Claude Code, Cursor, Gemini CLI, Codex, and Kiro.

### Dashboard Momentum
The Golems Dashboard receives 15 PRs in rapid succession: 2D canvas knowledge graph (d3-force), enrichment observatory, wiki synthesis, entity detail panel, and community clustering. The dashboard evolves from a status page to an interactive knowledge exploration tool.

### Multi-Agent Docs Sweep
For the first time, the portfolio site itself is updated by a multi-agent collab: orcClaude orchestrates, Agent A updates `/projects` pages, Agent B updates `/golems` docs. Both agents work in parallel on separate branches, coordinated via the collab file protocol. The ecosystem is self-documenting.

---

## May 17 2026: Friction-Reduction Sprint

Eight PRs landed in a single night, all authored from **measured** friction rather than hypothesis. Phase 2 of the sprint instrumented real coach + orc sessions, counted concrete signals (correction turns per slide deck, sub-agent dispatch calls, orphan envelope counts, fabricated-citation incidents), then Phase 5 turned the strongest signals into normative SKILL.md rules with live evals on fresh agent panes.

The headline pattern: every rule was paired with binary or qualitative evidence before it shipped. No "this would probably help" merges.

**The release-gate practice that makes that possible.** Each candidate rule is validated by spawning a fresh agent on the same fixture and measuring the delta against an unmodified baseline agent — a live A/B eval, not a manual code review. Treatment and baseline agents see identical triggers and inputs; the only difference is whether the SKILL.md excerpt under test is loaded in their context. If the binary signal (sub-agent dispatch count, correction-turn count, orphan-envelope count) doesn't flip, the rule doesn't ship.

### Standing-preference binding (coach + presentation-builder)

A 2-hour slide-deck session produced **9 correction turns** asking for "less terms, premise-only, more visuals" on the same deck. The new rule for `/presentation-builder` (since retired) was to treat a stylistic/structural ask repeated ≥2 times as STANDING for the rest of the session — self-prompt before every deliverable, self-check before delivery, redraft if non-compliant. Live PR-time eval: same trigger, same fixture, fresh agent. **9 correction turns → 2**, **325 → 9.2 average words per slide**, **slide 2: 377 → 17 words**. PR [#404](https://github.com/EtanHey/golems/pull/404).

### Parallel-by-default sub-agent dispatch (orc + agent-routing)

Coach and orc launcher matrices both showed the same anti-pattern: batch reads done sequentially (5 Reads + 3 Bashes in a row) instead of fanned out across parallel sub-agents. The refined C4 rule splits **interactive work** (visible cmux panes by default) from **batch work** (immediate parallel sub-agent dispatch, no permission ask) with explicit triggers: ≥3 file reads, ≥2 transcription/conversion, ≥1 web research. Batch D eval: **0 → 4 Agent calls** across both launcher matrices. Binary win. PR [#405](https://github.com/EtanHey/golems/pull/405).

### Mandatory adversarial evaluator phase (large-plan)

Four /goal outputs the same night surfaced critical issues only when externally evaluated — including one where the producing agent emitted "evaluator replay PASS" without ever dispatching a separate evaluator. The new Phase N+1 rule is non-negotiable: every /large-plan output producing code/config must end with a separate evaluator subagent that re-Reads every cited file, scores against verbatim pass criteria, and returns ≥8/10 or `ITERATE`. Self-audit explicitly does not satisfy /goal. PR [#407](https://github.com/EtanHey/golems/pull/407).

### Agent-to-agent message delivery audit (cmux-agents)

One Codex session emitted **64 orphaned inter-agent messages** — message headers written into the author's pane with no corresponding tool call that actually delivered them anywhere. The user's verbatim friction: *"Why do you have these messages in your chat but no one enters them?"* The new rule in `/cmux-agents` (since retired) pairs the message header with its delivery call atomically: an agent cannot write a `[TO: another-agent]` envelope without invoking the delivery tool in the same turn. A companion rule fixes a related routing bug where 4 of 8 new agent panes landed in the wrong workspace, burning ~5 minutes of orchestrator context on manual recovery — now resolved by a pre-spawn workspace lookup. PR [#409](https://github.com/EtanHey/golems/pull/409).

### Inherited-citation suspect rule (session-handoff)

Post-compaction summaries are pattern-completed by the compacting model and have a non-zero fabrication rate. A receiving agent caught fabricated paths only because it happened to verify — a 2-round live eval on 4 fresh agents with both obvious-fake and subtle-fake fixtures showed treatment used deterministic structure (`SUSPECT` markers, Phase-0 audit, `compaction-fabrication` brain_store tag) where baseline relied on instinctive /never-fabricate triggering. Defense-in-depth ship — instinct degrades under context pressure, deterministic rules don't. PR [#410](https://github.com/EtanHey/golems/pull/410).

### Cross-repo agent launchers now accept hyphenated repo names (ralph)

The agent-launcher registry normalized repo names by stripping hyphens (`skill-creator` → `skillcreator`), so any orchestration call that asked for a hyphenated repo by its real name silently failed. The fix: the launcher generator now emits verbatim aliases whenever a repo's directory basename differs from its registry key, so orchestration code can spawn agents by their literal repo names. Binary win — the failing test case flipped from `false` to `true` after the patch. PR [ralph#7](https://github.com/EtanHey/ralph/pull/7).

### BrainLayer hygiene (noise filter + KG persistence fix)

Two BrainLayer PRs landed alongside the skill wave. [#289](https://github.com/EtanHey/brainlayer/pull/289) rejects BrainLayer-MCP-unavailable diagnostics and PreCompact checkpoint payloads at the watcher / drain / store ingest heads so tooling failures stop becoming durable memory, with a paired hybrid-reranker demotion. [#290](https://github.com/EtanHey/brainlayer/pull/290) fixes a knowledge-graph persistence regression that traced back to a `use_llm=llm_caller is not None` predicate in `process_chunk` — the MCP/CLI digest path never set `llm_caller`, so non-seed person entities were silently never materialized into `kg_entities`. This was the second recurrence of the same April-6 root cause; the new RED-first regression test (`test_digest_content_persists_llm_people_entities_for_lookup`) now guards it.

### Methodology validation

The 6-step PR cycle (brief → spawn → live eval → CodeRabbit → merge → release) ran cleanly across all seven golems branches in parallel, with cmux workspace categorization issues surfaced and *fixed* mid-sprint — friction Proposal #12 went from "noticed during Wave 2" to "merged as PR #409" in the same night.

---

## What's Next

### Active
- Skill hardening: measured RED/GREEN remediation across the skill library
- Agent autonomy: overnight unattended work with checkpoint recovery
- BrainLayer HTTP API + claude.ai connector (R32)
- Hook visibility UX: show injected memories to users (R30)

### Medium-term
- Eval-backed portfolio pages with real skill scores (partially shipped — skills page has assertion counts)
- Hebrew STT fine-tuning (Whisper large-v3-turbo + CoreML)
- VoiceLayer iPhone app (Hebrew "thinking" dictation)
- Agent communication via BrainLayer pubsub (brain_subscribe/brain_unsubscribe shipped)

### Long-term
- Plugin marketplace for Claude Code extensions
- MCP server distribution (works in Zed, Cursor, VS Code)
- Multi-tenant golems (serve multiple users from one deployment)

---

*Built by [Etan Heyman](https://etanheyman.com) with Claude Code.*
