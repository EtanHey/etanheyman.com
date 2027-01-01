-- VoiceLayer and BrainLayer project texts: say truthfully what leaves the machine.
-- Sources: voicelayer README "What leaves your machine"; brainlayer README "What stays on your Mac,
-- and what can leave it" and "Enrichment (retired)".
-- Each UPDATE only applies if production still holds the exact text it replaces (expect UPDATE 1 x5, then 0 on a second run).
-- NOT APPLIED: this changes production data and waits for Etan's yes.
-- Way back: the commented block at the end.

BEGIN;

UPDATE public.projects
SET description = 'VoiceLayer adds bidirectional voice to AI coding agents via the Model Context Protocol. It provides 5 voice modes (announce, brief, consult, converse, think) for different interaction patterns — from fire-and-forget status updates to full voice Q&A with local speech-to-text. Uses edge-tts for neural text-to-speech and whisper.cpp for local transcription (~300ms on Apple Silicon). Session booking prevents mic conflicts between parallel Claude sessions. By default your voice stays on your machine and the text it speaks goes to Microsoft. Audio goes to Wispr Flow''s cloud only if you set its key.'
WHERE slug = 'voicelayer'
  AND description = 'VoiceLayer adds bidirectional voice to AI coding agents via the Model Context Protocol. It provides 5 voice modes (announce, brief, consult, converse, think) for different interaction patterns — from fire-and-forget status updates to full voice Q&A with local speech-to-text. Uses edge-tts for neural text-to-speech and whisper.cpp for local transcription (~300ms on Apple Silicon). Session booking prevents mic conflicts between parallel Claude sessions. Everything runs locally with zero cloud APIs.';

UPDATE public.project_journey_steps
SET description = 'Typing every interaction with AI coding agents felt wrong. QA testing, code review, and design discussions should be conversations — not typing marathons. Existing voice platforms charge per-minute.'
WHERE project_id = (SELECT id FROM public.projects WHERE slug = 'voicelayer')
  AND step_order = 1
  AND title = 'The Problem'
  AND description = 'Typing every interaction with AI coding agents felt wrong. QA testing, code review, and design discussions should be conversations — not typing marathons. Existing voice platforms charge per-minute and send data to the cloud.';

UPDATE public.project_journey_steps
SET description = 'Speech-to-text runs locally using whisper.cpp with CoreML/Metal acceleration — transcription in ~200-400ms on Apple Silicon. With whisper.cpp there is no per-minute billing and your audio stays on the machine.'
WHERE project_id = (SELECT id FROM public.projects WHERE slug = 'voicelayer')
  AND step_order = 3
  AND title = 'Local STT via whisper.cpp'
  AND description = 'Speech-to-text runs locally using whisper.cpp with CoreML/Metal acceleration — transcription in ~200-400ms on Apple Silicon. No cloud APIs, no per-minute billing, no data leaving the machine.';

UPDATE public.project_journey_steps
SET description = 'Built on SQLite + sqlite-vec: one .db file stores everything. No Docker, no database servers, no BrainLayer account. Hybrid search combines semantic embeddings (bge-large-en-v1.5, 1024 dims) with FTS5 keyword search via Reciprocal Rank Fusion.'
WHERE project_id = (SELECT id FROM public.projects WHERE slug = 'brainlayer')
  AND step_order = 2
  AND title = 'Single-File Architecture'
  AND description = 'Built on SQLite + sqlite-vec: one .db file stores everything. No Docker, no database servers, no cloud accounts. Hybrid search combines semantic embeddings (bge-large-en-v1.5, 1024 dims) with FTS5 keyword search via Reciprocal Rank Fusion.';

UPDATE public.project_journey_steps
SET title = 'LLM Enrichment',
    description = 'Indexed chunks were enriched with 10 metadata fields (summary, tags, importance, intent, symbols, epistemic_level, debt_impact, and more) by an LLM: a local one (Ollama or MLX on Apple Silicon) or a cloud one (Groq or Gemini). This step is now retired.'
WHERE project_id = (SELECT id FROM public.projects WHERE slug = 'brainlayer')
  AND step_order = 4
  AND title = 'Local LLM Enrichment'
  AND description = 'Every indexed chunk gets enriched with 10 metadata fields (summary, tags, importance, intent, symbols, epistemic_level, debt_impact, and more) using local LLMs — Ollama or MLX on Apple Silicon. Zero cloud dependency.';

COMMIT;

-- Way back (restores the old texts; uncomment to run):
-- BEGIN;
--
-- UPDATE public.projects
-- SET description = 'VoiceLayer adds bidirectional voice to AI coding agents via the Model Context Protocol. It provides 5 voice modes (announce, brief, consult, converse, think) for different interaction patterns — from fire-and-forget status updates to full voice Q&A with local speech-to-text. Uses edge-tts for neural text-to-speech and whisper.cpp for local transcription (~300ms on Apple Silicon). Session booking prevents mic conflicts between parallel Claude sessions. Everything runs locally with zero cloud APIs.'
-- WHERE slug = 'voicelayer'
--   AND description = 'VoiceLayer adds bidirectional voice to AI coding agents via the Model Context Protocol. It provides 5 voice modes (announce, brief, consult, converse, think) for different interaction patterns — from fire-and-forget status updates to full voice Q&A with local speech-to-text. Uses edge-tts for neural text-to-speech and whisper.cpp for local transcription (~300ms on Apple Silicon). Session booking prevents mic conflicts between parallel Claude sessions. By default your voice stays on your machine and the text it speaks goes to Microsoft. Audio goes to Wispr Flow''s cloud only if you set its key.';
--
-- UPDATE public.project_journey_steps
-- SET description = 'Typing every interaction with AI coding agents felt wrong. QA testing, code review, and design discussions should be conversations — not typing marathons. Existing voice platforms charge per-minute and send data to the cloud.'
-- WHERE project_id = (SELECT id FROM public.projects WHERE slug = 'voicelayer')
--   AND step_order = 1
--   AND title = 'The Problem'
--   AND description = 'Typing every interaction with AI coding agents felt wrong. QA testing, code review, and design discussions should be conversations — not typing marathons. Existing voice platforms charge per-minute.';
--
-- UPDATE public.project_journey_steps
-- SET description = 'Speech-to-text runs locally using whisper.cpp with CoreML/Metal acceleration — transcription in ~200-400ms on Apple Silicon. No cloud APIs, no per-minute billing, no data leaving the machine.'
-- WHERE project_id = (SELECT id FROM public.projects WHERE slug = 'voicelayer')
--   AND step_order = 3
--   AND title = 'Local STT via whisper.cpp'
--   AND description = 'Speech-to-text runs locally using whisper.cpp with CoreML/Metal acceleration — transcription in ~200-400ms on Apple Silicon. With whisper.cpp there is no per-minute billing and your audio stays on the machine.';
--
-- UPDATE public.project_journey_steps
-- SET description = 'Built on SQLite + sqlite-vec: one .db file stores everything. No Docker, no database servers, no cloud accounts. Hybrid search combines semantic embeddings (bge-large-en-v1.5, 1024 dims) with FTS5 keyword search via Reciprocal Rank Fusion.'
-- WHERE project_id = (SELECT id FROM public.projects WHERE slug = 'brainlayer')
--   AND step_order = 2
--   AND title = 'Single-File Architecture'
--   AND description = 'Built on SQLite + sqlite-vec: one .db file stores everything. No Docker, no database servers, no BrainLayer account. Hybrid search combines semantic embeddings (bge-large-en-v1.5, 1024 dims) with FTS5 keyword search via Reciprocal Rank Fusion.';
--
-- UPDATE public.project_journey_steps
-- SET title = 'Local LLM Enrichment',
--     description = 'Every indexed chunk gets enriched with 10 metadata fields (summary, tags, importance, intent, symbols, epistemic_level, debt_impact, and more) using local LLMs — Ollama or MLX on Apple Silicon. Zero cloud dependency.'
-- WHERE project_id = (SELECT id FROM public.projects WHERE slug = 'brainlayer')
--   AND step_order = 4
--   AND title = 'LLM Enrichment'
--   AND description = 'Indexed chunks were enriched with 10 metadata fields (summary, tags, importance, intent, symbols, epistemic_level, debt_impact, and more) by an LLM: a local one (Ollama or MLX on Apple Silicon) or a cloud one (Groq or Gemini). This step is now retired.';
--
-- COMMIT;
