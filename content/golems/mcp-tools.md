---
sidebar_position: 4
---

# MCP Tools Reference

Complete reference of all MCP tools exposed by the Golems ecosystem. Use these in Claude Code via `.mcp.json` configuration.

## Setup

The daemon MCPs (brainlayer, voicelayer, cmuxlayer) keep running in the background on macOS, and each session connects to them. Configure them and the other MCP servers in `.mcp.json`:

```json
{
  "brainlayer": {
    "command": "/opt/homebrew/opt/brainlayer/bin/brainlayer-mcp-stdio-bridge"
  },
  "voicelayer": {
    "command": "socat",
    "args": ["STDIO", "UNIX-CONNECT:/tmp/voicelayer-mcp.sock"]
  },
  "golems-glm": {
    "command": "bun",
    "args": ["run", "packages/shared/src/glm/mcp-server.ts"]
  }
}
```

Additional MCP servers (supabase, exa, context7, whatsapp-mcp) are configured globally in `~/.claude/.mcp.json`.

Then in Claude Code: `/tools` or use `@brainlayer` in any prompt.

## All MCP Servers

| Server | Command | Purpose |
|--------|---------|---------|
| **brainlayer** | `brainlayer-mcp-stdio-bridge` | Memory: search past sessions, save and look up notes |
| **voicelayer** | `socat` to the VoiceLayer socket | Voice: speak, ask, read answers back |
| **cmuxlayer** | native MCP daemon | Terminal multiplexer — panes, splits, agent orchestration |
| **golems-glm** | `bun run packages/shared/src/glm/mcp-server.ts` | Local GLM-4.7-Flash — summarize, score/classify (experimental) |
| **supabase** | `@supabase/mcp-server-supabase` | Database access, SQL, migrations, types |
| **exa** | `exa-mcp-server` | Web search, code context, company research |
| **context7** | `context7-mcp` | Library documentation lookup |
| **whatsapp-mcp** | `whatsapp-mcp` | WhatsApp messaging — send, read, search contacts |

---

## Email Tools (golems-email)

### email_getRecent

Get recent emails from the last N hours, filtered by minimum score.

**Parameters:**
- `hours` (number, default: 24) — How many hours back to look
- `minScore` (number, default: 0) — Minimum email score (5=notable, 7=important, 10=urgent)

**Returns:** Array of emails with subject, sender, score, category, received time

**Example:**
```
Get all urgent emails (score 10) from the last 24 hours
```

### email_search

Search emails by keyword in subject or sender.

**Parameters:**
- `query` (string, required) — Search term (subject or sender)
- `limit` (number, default: 20) — Max results to return

**Returns:** Matching emails with scores and context

**Example:**
```
Search for emails from "Microsoft" or about "interview"
```

### email_subscriptions

Get subscription summary: monthly spend, active services, changes.

**Parameters:** None

**Returns:**
- Total monthly spend (USD)
- List of active services
- New subscriptions this month
- Cancelled subscriptions

**Example:**
```
What's my current monthly subscription spend?
```

### email_urgent

Get urgent emails (score 10) that haven't been notified yet.

**Parameters:** None

**Returns:** List of unnotified urgent emails requiring immediate action

**Example:**
```
Are there any urgent emails I haven't seen yet?
```

### email_stats

Quick email statistics for the last 24 hours.

**Parameters:** None

**Returns:**
- Total email count
- Urgent count (score 10)
- Breakdown by category (job, interview, subscription, etc.)

### email_getByGolem

Get emails routed to a specific domain golem.

**Parameters:**
- `golem` (enum, required) — Target golem
  - `recruitergolem` — Job and interview emails
  - `tellergolem` — Subscription and payment emails
  - `claudegolem` — Tech updates and urgent items
  - `emailgolem` — General/newsletter emails
- `hours` (number, default: 24) — How many hours back

**Returns:** Emails routed to the specified golem with routing reason

### email_draftReply

Generate a reply draft to an email.

**Parameters:**
- `subject` (string, required) — Original email subject
- `from` (string, required) — Original sender email
- `snippet` (string) — Email preview/body
- `category` (string) — Email category (interview, job, subscription, etc.)
- `intent` (enum, required) — Reply intent
  - `accept` — Accepting offer/position
  - `decline` — Declining politely
  - `interested` — Expressing interest, ask for details
  - `followup` — Following up on previous conversation
  - `acknowledge` — Thanking them, acknowledging message
- `customNote` (string) — Optional custom text to prepend

**Returns:** Generated reply draft (template-based, not LLM-generated)

---

## Financial Tools (golems-email — via TellerGolem)

### teller_monthlyReport

Generate monthly spending report.

**Parameters:**
- `month` (string, default: current) — Month in YYYY-MM format

**Returns:**
- `month` — Requested month
- `totalSpend` — Total USD spent
- `byCategory` — Breakdown by IRS Schedule C category
  - advertising, insurance, office, software, education, travel, meals, professional-services, other
- `byVendor` — Breakdown by vendor/service
- `subscriptionCount` — Active services this month

**Example:**
```
What did I spend on software subscriptions in 2026-01?
```

### teller_taxSummary

Generate annual tax report for a year.

**Parameters:**
- `year` (number, default: current) — Tax year (e.g., 2026)

**Returns:**
- `year` — Requested year
- `totalDeductible` — Total IRS-deductible expenses
- `byCategory` — Each category with:
  - `total` — Total for category
  - `items` — Line items (vendor + amount)

**Example:**
```
Generate my 2025 tax report for Schedule C
```

---

## Job Tools (golems-jobs)

### jobs_getRecent

Get recently scraped jobs from the latest results file.

**Parameters:**
- `limit` (number, default: 20) — Max results to return

**Returns:** Latest jobs with company, title, and URL

### jobs_search

Search jobs by keyword (title, company, or description).

**Parameters:**
- `query` (string, required) — Search term

**Returns:** Matching scraped jobs without scores

### jobs_getHot

Get hot job matches (score 8+).

**Parameters:** None

**Returns:** Hot matches with company, title, score, reason, and URL

### jobs_watchlist

Get jobs from watchlist companies.

**Parameters:** None

**Returns:** Jobs from companies in the watchlist

### jobs_stats

Quick job statistics.

**Parameters:** None

**Returns:**
- Total jobs scraped
- Total jobs seen
- Total batches
- Hot/warm/cold counts

---

## Memory Tools (brainlayer)

BrainLayer gives your agents memory across sessions. Search runs by meaning (bge-large-en-v1.5 embeddings, 1024 dims, in sqlite-vec) and by keyword (FTS5). BrainBar, a native macOS app, serves the tools.

A session starts with `brain_search`, `brain_store`, `brain_recall`, `brain_expand` and `expand_palette`. Call `expand_palette` to add the others.

### brain_search

Search past sessions and saved notes by meaning and by keyword.

**Parameters:**
- `query` (string, required): what to look for
- `project` (string, optional): filter by project
- `content_type` (string, optional): for example `ai_code`, `stack_trace`, `user_message`
- `source` (string, optional): filter by source
- `tag` (string, optional): filter by tag
- `importance_min` (number, optional): minimum importance (1-10)
- `date_from`, `date_to` (string, optional): only notes from this period
- `num_results` (number, default: 5): most results to return

**Returns:** Matching chunks with their text, score, project and date

### brain_store

Save a note: a decision, a lesson, a bug.

**Parameters:**
- `content` (string, required): the note
- `tags` (array, optional): tags to find it by
- `importance` (number, default: 5): importance from 1 to 10
- `project` (string, optional): the project it belongs to

**Returns:** The outcome, and the chunk ID when the note was stored

### brain_recall

Session context and database statistics.

**Parameters:**
- `mode` (string, default: `stats`): `stats`, `context` or `injections`
- `session_id` (string): needed for `context`
- `limit` (number, default: 8): most items to return

### brain_expand

Read what was said around a search result.

**Parameters:**
- `chunk_id` (string, required): the chunk ID from a search result
- `before` (number, default: 3): chunks before it
- `after` (number, default: 3): chunks after it

**Returns:** The chunk with its neighbours, in order

### brain_digest

Store a long text, such as a transcript or a document, as one searchable note. It links the people and projects the knowledge graph already knows.

**Parameters:**
- `content` (string, required): the text
- `title` (string, optional): what the text is
- `project` (string, optional): the project it belongs to

### brain_entity / brain_get_person

Look up a project, a person or a concept in the knowledge graph.

**Parameters:**
- `query` (string, required by `brain_entity`) or `name` (string, required by `brain_get_person`): the name to look up

**Returns:** What the graph knows, with relations and the notes behind them

### Other tools

- `brain_tags`: find the tags in use
- `brain_update`: change the importance or the tags of a note
- `brain_archive` / `brain_supersede`: retire a note, or replace it with a newer one
- `brain_subscribe` / `brain_unsubscribe` / `brain_ack`: hear about new notes from other sessions

---

## Local LLM Tools (golems-glm)

GLM-4.7-Flash running locally via Ollama. Used for context reduction — summarize content before loading into Opus context.

### glm_summarize

Summarize text to key points using local GLM model.

**Parameters:**
- `text` (string, required) — Text to summarize
- `maxSentences` (number, default: 3) — Maximum sentences in summary

**Returns:** Condensed summary of the input text

### glm_score

Structured JSON classification/scoring using local GLM model.

**Parameters:**
- `text` (string, required) — Text to classify
- `prompt` (string, required) — Classification instructions
- `schema` (object, required) — JSON schema for output

**Returns:** Structured JSON matching the provided schema

---

## Database Tools (supabase)

Full Supabase database access via the official `@supabase/mcp-server-supabase` server. Provides read/write access to all Golems tables.

Key capabilities: table listing, SQL queries, migrations, edge functions, type generation. See [Supabase MCP docs](https://github.com/supabase-community/supabase-mcp) for the full tool list.

---

## Web Search Tools (exa)

Exa AI-powered web search via `exa-mcp-server`. Used by RecruiterGolem for company research and contact discovery.

Key capabilities: semantic web search, code context retrieval, company research.

---

## Example Workflows

### Find Urgent Items to Handle Now

```
1. Get urgent emails: email_urgent
2. For each urgent email about an interview:
   - Draft reply with intent="interested"
3. Check if jobs matched: jobs_getHot
```

### Monthly Budget Review

```
1. Get subscription summary: email_subscriptions
2. Get monthly report: teller_monthlyReport
3. Check for payment failures: email_urgent
4. Identify cost-reduction opportunities
```

### Interview Preparation

```
1. Get recent interview emails: email_getRecent with minScore=8
2. Search related job postings: jobs_search with company name
3. Check if company is in watchlist: jobs_watchlist
4. Draft followup emails
```

### Tax Prep

```
1. Get annual tax report: teller_taxSummary for 2025
2. Review each category for accuracy
3. Identify missing categories
4. Export for accountant
```

---

## Integration Notes

- **Email tools** use Supabase directly (cloud-first architecture)
- **Job tools** query Supabase `golem_jobs` and `scrape_activity` tables
- **BrainLayer tools** query local sqlite-vec database (FTS5 + vector hybrid search)
- **GLM tools** run locally via Ollama (no network, ~3-8s per call on M1 Pro)
- **Scoring:** Email scores 1-10 (10=urgent), Job scores 1-10 (8+=hot match)
- **Categories:** Email categories are semantic (job, interview, subscription, tech-update, newsletter, promo, social, other)

See individual golem documentation for deeper configuration and usage.
