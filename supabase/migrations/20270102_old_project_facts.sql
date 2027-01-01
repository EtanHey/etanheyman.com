-- VoiceLayer and BrainLayer project texts: take out the old counts of tests, tools, chunks and modes.
-- Sources: brainlayer v1.6.54 README ("Data Sources", "MCP Tools") and docs/mcp-config.md;
-- voicelayer v2.4.25 README ("What leaves your machine", "Install", "How voice_ask works").
-- Each UPDATE only applies if production still holds the exact text it replaces (expect UPDATE 1 x6, then 0 on a second run).
-- NOT APPLIED: this changes production data and needs its own yes.
-- Way back: the commented block at the end.

BEGIN;

UPDATE public.projects
SET description = 'VoiceLayer lets you talk with AI coding agents over the Model Context Protocol. An agent can announce a short update, explain something, or ask a question and wait for your spoken answer. Speech goes through edge-tts, and whisper.cpp transcribes your answers on your machine, in about 200 to 400 ms on Apple Silicon. Session booking keeps parallel sessions from using the microphone at the same time. By default your voice stays on your machine and the text it speaks goes to Microsoft. Audio goes to Wispr Flow''s cloud only if you set its key.'
WHERE slug = 'voicelayer'
  AND description = 'VoiceLayer adds bidirectional voice to AI coding agents via the Model Context Protocol. It provides 5 voice modes (announce, brief, consult, converse, think) for different interaction patterns — from fire-and-forget status updates to full voice Q&A with local speech-to-text. Uses edge-tts for neural text-to-speech and whisper.cpp for local transcription (~300ms on Apple Silicon). Session booking prevents mic conflicts between parallel Claude sessions. By default your voice stays on your machine and the text it speaks goes to Microsoft. Audio goes to Wispr Flow''s cloud only if you set its key.';

UPDATE public.projects
SET short_description = 'Voice in and out for AI coding agents over MCP. whisper.cpp transcribes your answers on your machine, edge-tts speaks the replies, and the VoiceBar app for macOS runs the daemon.'
WHERE slug = 'voicelayer'
  AND short_description = '2 MCP tools (voice_speak + voice_ask) + 9 QA tools, whisper.cpp STT (~300ms), edge-tts, VoiceBar MCP daemon, session booking. 546 tests. bunx voicelayer-mcp.';

UPDATE public.project_journey_steps
SET title = 'Agents Connect over MCP',
    description = 'BrainBar, a macOS app, serves BrainLayer over MCP. A session starts with search, store, recall and expand, and an agent can ask for the rest. Claude Code, Codex, Cursor, Zed and VS Code can all connect.'
WHERE project_id = (SELECT id FROM public.projects WHERE slug = 'brainlayer')
  AND step_order = 3
  AND title = 'MCP Integration'
  AND description = '14 MCP tools organized into an Intelligence Layer (think, recall, store, sessions) and a Search Layer (search, context, file_timeline, operations, regression). Any MCP-compatible editor — Claude Code, Cursor, Zed, VS Code — gets instant memory.';

UPDATE public.project_journey_steps
SET title = 'Following New Sessions',
    description = 'A background job can pick up new sessions from Claude Code, Codex, Cursor and Antigravity as they are written. Codex CLI sessions and T3 threads have their own import commands.'
WHERE project_id = (SELECT id FROM public.projects WHERE slug = 'brainlayer')
  AND step_order = 5
  AND title = 'Scale: 268K+ Chunks'
  AND description = '268,000+ conversation chunks indexed from 9 projects. Session-level analysis extracts decisions, corrections, and learnings. Regression detection tracks what changed since a file last worked.';

UPDATE public.project_journey_steps
SET title = 'Voice Modes',
    description = 'Different moments need different modes: announce (a short status update), brief (an explanation), consult (a check before an action), converse (you answer by voice), and think (a silent note).'
WHERE project_id = (SELECT id FROM public.projects WHERE slug = 'voicelayer')
  AND step_order = 2
  AND title = '5 Voice Modes'
  AND description = 'Designed 5 distinct modes for different moments: announce (fire-and-forget status), brief (agent reads back findings), consult (checkpoint before action), converse (full bidirectional Q&A), and think (silent notes to markdown).';

UPDATE public.project_journey_steps
SET title = 'Ready to Install',
    description = 'Homebrew installs the command line tool and MCP server, plus VoiceBar, a notarized macOS app that owns the microphone. The docs are at voicelayer.etanheyman.com.'
WHERE project_id = (SELECT id FROM public.projects WHERE slug = 'voicelayer')
  AND step_order = 5
  AND title = 'Production Ready'
  AND description = '75 tests with 178 assertions. 7 MCP tools (5 modes + 2 aliases). Full CI pipeline, branch protection, TypeScript strict mode. Docs site live at etanhey.github.io/voicelayer.';

COMMIT;

-- Way back (restores the old texts; uncomment to run):
-- BEGIN;
--
-- UPDATE public.projects
-- SET description = 'VoiceLayer adds bidirectional voice to AI coding agents via the Model Context Protocol. It provides 5 voice modes (announce, brief, consult, converse, think) for different interaction patterns — from fire-and-forget status updates to full voice Q&A with local speech-to-text. Uses edge-tts for neural text-to-speech and whisper.cpp for local transcription (~300ms on Apple Silicon). Session booking prevents mic conflicts between parallel Claude sessions. By default your voice stays on your machine and the text it speaks goes to Microsoft. Audio goes to Wispr Flow''s cloud only if you set its key.'
-- WHERE slug = 'voicelayer'
--   AND description = 'VoiceLayer lets you talk with AI coding agents over the Model Context Protocol. An agent can announce a short update, explain something, or ask a question and wait for your spoken answer. Speech goes through edge-tts, and whisper.cpp transcribes your answers on your machine, in about 200 to 400 ms on Apple Silicon. Session booking keeps parallel sessions from using the microphone at the same time. By default your voice stays on your machine and the text it speaks goes to Microsoft. Audio goes to Wispr Flow''s cloud only if you set its key.';
--
-- UPDATE public.projects
-- SET short_description = '2 MCP tools (voice_speak + voice_ask) + 9 QA tools, whisper.cpp STT (~300ms), edge-tts, VoiceBar MCP daemon, session booking. 546 tests. bunx voicelayer-mcp.'
-- WHERE slug = 'voicelayer'
--   AND short_description = 'Voice in and out for AI coding agents over MCP. whisper.cpp transcribes your answers on your machine, edge-tts speaks the replies, and the VoiceBar app for macOS runs the daemon.';
--
-- UPDATE public.project_journey_steps
-- SET title = 'MCP Integration',
--     description = '14 MCP tools organized into an Intelligence Layer (think, recall, store, sessions) and a Search Layer (search, context, file_timeline, operations, regression). Any MCP-compatible editor — Claude Code, Cursor, Zed, VS Code — gets instant memory.'
-- WHERE project_id = (SELECT id FROM public.projects WHERE slug = 'brainlayer')
--   AND step_order = 3
--   AND title = 'Agents Connect over MCP'
--   AND description = 'BrainBar, a macOS app, serves BrainLayer over MCP. A session starts with search, store, recall and expand, and an agent can ask for the rest. Claude Code, Codex, Cursor, Zed and VS Code can all connect.';
--
-- UPDATE public.project_journey_steps
-- SET title = 'Scale: 268K+ Chunks',
--     description = '268,000+ conversation chunks indexed from 9 projects. Session-level analysis extracts decisions, corrections, and learnings. Regression detection tracks what changed since a file last worked.'
-- WHERE project_id = (SELECT id FROM public.projects WHERE slug = 'brainlayer')
--   AND step_order = 5
--   AND title = 'Following New Sessions'
--   AND description = 'A background job can pick up new sessions from Claude Code, Codex, Cursor and Antigravity as they are written. Codex CLI sessions and T3 threads have their own import commands.';
--
-- UPDATE public.project_journey_steps
-- SET title = '5 Voice Modes',
--     description = 'Designed 5 distinct modes for different moments: announce (fire-and-forget status), brief (agent reads back findings), consult (checkpoint before action), converse (full bidirectional Q&A), and think (silent notes to markdown).'
-- WHERE project_id = (SELECT id FROM public.projects WHERE slug = 'voicelayer')
--   AND step_order = 2
--   AND title = 'Voice Modes'
--   AND description = 'Different moments need different modes: announce (a short status update), brief (an explanation), consult (a check before an action), converse (you answer by voice), and think (a silent note).';
--
-- UPDATE public.project_journey_steps
-- SET title = 'Production Ready',
--     description = '75 tests with 178 assertions. 7 MCP tools (5 modes + 2 aliases). Full CI pipeline, branch protection, TypeScript strict mode. Docs site live at etanhey.github.io/voicelayer.'
-- WHERE project_id = (SELECT id FROM public.projects WHERE slug = 'voicelayer')
--   AND step_order = 5
--   AND title = 'Ready to Install'
--   AND description = 'Homebrew installs the command line tool and MCP server, plus VoiceBar, a notarized macOS app that owns the microphone. The docs are at voicelayer.etanheyman.com.';
--
-- COMMIT;
