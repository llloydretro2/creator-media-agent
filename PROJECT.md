# Stream Archive Agent — Project Specification

> Working title: **Stream Archive Agent**  
> Project type: local-first desktop/WebUI media archive tool  
> Target users: streamers, video creators, editors, and users who manage large amounts of raw video/audio material  
> Primary interface: local WebUI, eventually opened through a desktop application shell  
> Core AI direction: audio-driven transcript, speaker archive, interaction extraction, and media metadata generation  
> MVP scope: audio-first; visual/video understanding is out of scope for the first version

---

## 1. Project Overview

Stream Archive Agent is a local-first media material management tool for streamers and content creators.

The system scans user-selected local media directories, extracts audio from video/audio files, performs speech-to-text transcription, separates different speakers, matches speakers across files, and maintains a persistent global speaker archive.

For every media file, the system creates:

- Timestamped transcript
- Speaker-attributed transcript
- Media title
- Short summary
- Detailed summary
- Tags
- Speaker appearances
- Interaction events
- Clip-worthy score
- Searchable metadata

The goal is to help users manage raw media files by answering questions such as:

- Who appeared in this media file?
- Who spoke in this media file?
- What did each speaker say?
- Which speakers repeatedly appear across different files?
- What interactions happened between speakers?
- Which files or segments may be useful for editing?
- What title or summary should this media file have?
- How can old material be searched by speaker, topic, keyword, or interaction?

The MVP should **not** focus on visual video understanding. The first version should focus on audio, transcript, speaker identity management, interaction extraction, and searchable metadata.

---

## 2. Product Positioning

This project should be understood as:

> A local-first, audio-driven creator media archive system.

It is not merely a transcription tool.

Traditional transcription tools usually process one file at a time. This project should build a persistent archive across many media files.

Core difference:

```text
Ordinary transcription tool:
  Transcribes one file.

Stream Archive Agent:
  Builds a long-term speaker-centered archive across many media files.
```

The system should help users understand:

- Which speakers frequently appear
- How speakers interact with each other
- What topics appear in different files
- Which moments are potentially useful for future editing
- How raw files can be searched and organized without manually watching every video

---

## 3. Ideal User Experience

The ideal user flow is:

1. User opens the desktop-style app.
2. A local WebUI appears.
3. User creates or selects a project.
4. User chooses a local media directory.
5. User configures API keys and processing options.
6. System scans and processes media files.
7. User browses media summaries, transcripts, speaker profiles, and interaction events.
8. User can rename speakers, merge duplicate speakers, search materials, and export data.

The final product should feel like:

```text
Open app
  -> choose media directory
  -> click process
  -> view transcript / speakers / interactions / summaries
  -> search and manage materials
```

The user should not need to understand:

- Python
- ffmpeg
- ASR
- diarization
- embeddings
- vector search
- prompt engineering
- database schema
- LLM provider implementation

User-facing terminology should be simple.

Use:

```text
语音转文字
区分不同说话人
整理人物互动
生成素材摘要
```

Avoid exposing technical terms such as:

```text
ASR
diarization
embedding
metadata extraction
LLM JSON schema
```

unless the user opens advanced settings.

---

## 4. Core Product Idea

The core idea is to build a **speaker-centric media archive**.

The system should not only summarize individual files. It should also maintain:

- A global speaker archive
- Speaker aliases and user-defined names
- Speaker roles, such as host, frequent teammate, guest, or unknown speaker
- Speaker appearance history
- Interactions between speakers
- Transcript evidence for summaries and interactions
- Media-level metadata for search and organization

The key product value is:

```text
File-level transcript
  +
Speaker-level memory
  +
Interaction-level metadata
  =
Creator media archive
```

---

## 5. Design Philosophy

### 5.1 Local-first

All media files should remain local by default.

The application may call external APIs for text reasoning or transcription depending on user settings, but raw media files should not be uploaded unless the user explicitly selects a provider that requires it.

Default local data includes:

- SQLite database
- Transcripts
- Speaker profiles
- Speaker embeddings
- Interaction records
- Summaries
- Audio cache
- Exported files
- Project settings

The app should clearly explain what is stored locally and what may be sent to external APIs.

---

### 5.2 WebUI-first

The product should eventually feel like a desktop app, but the main interface should be a WebUI.

Expected final architecture:

```text
Desktop Shell
  -> starts local backend
  -> opens local WebUI
  -> user operates through browser-like interface
```

The MVP can be developed as:

```text
React WebUI + FastAPI backend + SQLite database
```

Later, a desktop wrapper such as Tauri or Electron can be added.

---

### 5.3 Audio-first

The MVP should focus on audio, not visual understanding.

Primary processing tasks:

- Extract audio
- Transcribe speech
- Detect language
- Separate speakers
- Match speakers across files
- Build global speaker profiles
- Extract interactions from transcript
- Generate media summaries and titles

Visual understanding should be considered a future extension.

---

### 5.4 Human-in-the-loop

Speaker recognition is probabilistic. The system must allow users to correct it.

The system should suggest:

```text
Speaker_02 may match spk_0007 with confidence 0.86. Confirm merge?
```

The system should not claim that it knows real-world identities automatically.

Users must be able to:

- Rename speakers
- Assign speaker roles
- Mark the host/main streamer
- Merge speakers
- Split speakers if incorrectly merged
- Add aliases
- Add notes
- Confirm or reject speaker matches

The AI should organize and suggest. The user should remain in control of identity management.

---

## 6. MVP Scope

### 6.1 MVP Goals

The first working version should support:

1. Select a local media directory.
2. Scan supported media files.
3. Extract audio from media files.
4. Run ASR to generate timestamped transcript.
5. Run speaker diarization, or use a placeholder strategy if diarization integration is not ready.
6. Create local speaker labels per media file.
7. Match local speakers to global speaker archive when possible.
8. Create or update global speaker profiles.
9. Use an LLM provider such as DeepSeek to generate:
   - Media title
   - Short summary
   - Detailed summary
   - Tags
   - Interaction events
   - Clip-worthy score
10. Save all results to SQLite.
11. Display results in WebUI.
12. Allow users to rename and manage speakers.
13. Allow searching by speaker, keyword, media summary, tag, and interaction.
14. Allow exporting transcript and metadata.

---

### 6.2 MVP Non-goals

Do not implement these in the first version unless the core pipeline is already stable:

- Full visual understanding
- Direct video frame analysis
- Automatic video editing
- Real-time stream processing
- Cloud sync
- Multi-user server mode
- Advanced permission system
- Full desktop installer
- Mobile version
- Automatic face recognition
- Guaranteed real identity recognition

---

## 7. High-Level Architecture

```text
User-selected media directory
        |
        v
Media Scanner
        |
        v
Audio Extractor
        |
        v
Language Detector / ASR
        |
        v
Speaker Diarization
        |
        v
Speaker Matcher
        |
        v
Global Speaker Archive
        |
        v
Transcript Normalizer
        |
        v
LLM Metadata Agents
  - summarizer
  - title generator
  - interaction extractor
  - speaker profile updater
        |
        v
SQLite Archive Database
        |
        v
WebUI
```

---

## 8. Main Components

### 8.1 Frontend WebUI

Suggested stack:

- React
- TypeScript
- Tailwind CSS
- shadcn/ui or similar UI component library
- React Query or equivalent API state manager

Frontend responsibilities:

- Display media library
- Display media details
- Display transcripts
- Display speaker archive
- Allow speaker renaming, role assignment, merging, and notes
- Display task progress
- Provide search UI
- Configure settings
- Trigger backend jobs

The frontend should not directly process media files. All media processing should happen in the backend.

---

### 8.2 Backend API

Suggested stack:

- Python
- FastAPI
- SQLite for MVP
- SQLAlchemy or SQLModel
- Pydantic models
- Simple in-process background task system for MVP
- Optional Celery/RQ later if needed

Backend responsibilities:

- Project management
- Media scanning
- File hashing and deduplication
- Audio extraction
- ASR integration
- Speaker diarization integration
- Speaker embedding and matching
- LLM provider calls
- Database writes
- Task progress tracking
- Search endpoint
- Export endpoint

---

### 8.3 Worker / Processing Pipeline

For MVP, the worker can run inside the backend process. Later it can be separated.

Processing stages per media file:

```text
pending
  -> scanned
  -> audio_extracted
  -> transcribed
  -> diarized
  -> speaker_matched
  -> summarized
  -> interactions_extracted
  -> completed
```

Failure state:

```text
failed
```

Each stage should be resumable. If a file fails at summarization, the system should not redo audio extraction and transcription unless explicitly requested.

---

### 8.4 Local Storage

Suggested local structure:

```text
StreamArchiveData/
  projects/
    project_001/
      archive.db
      transcripts/
      audio_cache/
      summaries/
      exports/
      logs/
  global/
    speakers.db
    speaker_embeddings/
    provider_config.json
```

For MVP, one project database is acceptable. However, the schema should be designed with `project_id` so multi-project support can be added later.

---

## 9. Suggested Repository Structure

```text
stream-archive-agent/
  README.md
  PROJECT.md

  frontend/
    package.json
    src/
      app/
      components/
      pages/
      api/
      hooks/
      types/
      utils/

  backend/
    pyproject.toml
    app/
      main.py
      config.py
      database.py

      api/
        routes_projects.py
        routes_media.py
        routes_speakers.py
        routes_interactions.py
        routes_tasks.py
        routes_search.py
        routes_settings.py
        routes_export.py

      models/
        project.py
        media.py
        speaker.py
        transcript.py
        interaction.py
        task.py
        settings.py

      services/
        scanner.py
        audio_extractor.py
        transcriber.py
        diarizer.py
        speaker_matcher.py
        llm_provider.py
        summarizer.py
        interaction_extractor.py
        search_service.py
        export_service.py

      providers/
        llm/
          base.py
          deepseek.py
          openai.py
          local_ollama.py
        asr/
          base.py
          faster_whisper.py
          openai_transcribe.py
        diarization/
          base.py
          pyannote.py

      prompts/
        summarize_media.md
        extract_interactions.md
        update_speaker_profile.md
        generate_titles.md

      workers/
        pipeline.py
        task_manager.py

      cli.py

  data/
    .gitkeep

  docs/
    architecture.md
    database_schema.md
    api_reference.md
    user_workflow.md
```

---

## 10. Data Model

The database should be designed around media files, utterances, speakers, and interactions.

---

### 10.1 `projects`

```sql
CREATE TABLE projects (
    project_id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    root_directory TEXT,
    created_at TEXT,
    updated_at TEXT
);
```

---

### 10.2 `media_files`

```sql
CREATE TABLE media_files (
    media_id TEXT PRIMARY KEY,
    project_id TEXT,
    file_path TEXT NOT NULL,
    file_name TEXT,
    file_hash TEXT,
    audio_hash TEXT,
    file_size INTEGER,
    duration REAL,
    media_type TEXT,
    language_summary TEXT,
    status TEXT,
    error_message TEXT,
    created_at TEXT,
    processed_at TEXT,
    updated_at TEXT
);
```

Important behavior:

- Use `file_hash` or `audio_hash` for deduplication.
- If the same file is moved, update path instead of reprocessing.
- If a processing stage fails, save `status` and `error_message`.

---

### 10.3 `speakers`

Global speaker archive.

```sql
CREATE TABLE speakers (
    speaker_id TEXT PRIMARY KEY,
    project_id TEXT,
    display_name TEXT,
    role TEXT,
    aliases TEXT,
    voice_cluster_id TEXT,
    languages TEXT,
    first_seen_media_id TEXT,
    last_seen_media_id TEXT,
    appearance_count INTEGER DEFAULT 0,
    total_speaking_time REAL DEFAULT 0,
    is_host INTEGER DEFAULT 0,
    user_named INTEGER DEFAULT 0,
    confirmed_by_user INTEGER DEFAULT 0,
    notes TEXT,
    created_at TEXT,
    updated_at TEXT
);
```

Suggested `role` values:

```text
host
frequent_teammate
temporary_teammate
guest
random_player
unknown
other
```

User-facing labels can be localized as:

```text
主播本人
常见队友
临时队友
嘉宾
路人
未知说话人
其他
```

---

### 10.4 `speaker_aliases`

Optional normalized alias table.

```sql
CREATE TABLE speaker_aliases (
    alias_id TEXT PRIMARY KEY,
    speaker_id TEXT,
    alias TEXT,
    source TEXT,
    created_at TEXT
);
```

Alias sources:

```text
user
asr
ocr
llm
system
```

---

### 10.5 `speaker_appearances`

```sql
CREATE TABLE speaker_appearances (
    appearance_id TEXT PRIMARY KEY,
    speaker_id TEXT,
    media_id TEXT,
    local_speaker_label TEXT,
    start_time REAL,
    end_time REAL,
    speaking_time REAL,
    match_confidence REAL,
    match_method TEXT,
    confirmed_by_user INTEGER DEFAULT 0,
    created_at TEXT
);
```

---

### 10.6 `utterances`

Every transcript line should be stored as an utterance.

```sql
CREATE TABLE utterances (
    utterance_id TEXT PRIMARY KEY,
    media_id TEXT,
    speaker_id TEXT,
    local_speaker_label TEXT,
    start_time REAL,
    end_time REAL,
    language TEXT,
    raw_text TEXT,
    normalized_text TEXT,
    translated_text TEXT,
    asr_confidence REAL,
    created_at TEXT
);
```

Important:

- Never overwrite `raw_text`.
- `normalized_text` can be regenerated.
- `translated_text` is optional.
- Every summary or interaction should be traceable back to utterances.

---

### 10.7 `media_summaries`

```sql
CREATE TABLE media_summaries (
    summary_id TEXT PRIMARY KEY,
    media_id TEXT,
    title TEXT,
    archive_title TEXT,
    short_summary TEXT,
    detailed_summary TEXT,
    tags TEXT,
    topics TEXT,
    clip_worthy_score REAL,
    clip_worthy_reason TEXT,
    generated_by TEXT,
    created_at TEXT,
    updated_at TEXT
);
```

---

### 10.8 `interaction_events`

```sql
CREATE TABLE interaction_events (
    interaction_id TEXT PRIMARY KEY,
    media_id TEXT,
    start_time REAL,
    end_time REAL,
    participants TEXT,
    interaction_type TEXT,
    topic TEXT,
    tone TEXT,
    summary TEXT,
    evidence_utterance_ids TEXT,
    evidence_text TEXT,
    clip_worthy_score REAL,
    created_at TEXT
);
```

Suggested interaction types:

```text
tactical_discussion
teasing
argument
explanation
reaction
review
coordination
casual_chat
funny_moment
emotional_reaction
other
```

---

### 10.9 `speaker_merge_history`

Track merge operations for reversibility.

```sql
CREATE TABLE speaker_merge_history (
    merge_id TEXT PRIMARY KEY,
    source_speaker_id TEXT,
    target_speaker_id TEXT,
    method TEXT,
    confidence REAL,
    created_at TEXT,
    created_by TEXT,
    note TEXT
);
```

Merge methods:

```text
user_confirmed
auto_suggested
manual_admin
```

---

### 10.10 `processing_tasks`

```sql
CREATE TABLE processing_tasks (
    task_id TEXT PRIMARY KEY,
    project_id TEXT,
    task_type TEXT,
    status TEXT,
    progress REAL,
    current_step TEXT,
    target_id TEXT,
    error_message TEXT,
    created_at TEXT,
    started_at TEXT,
    completed_at TEXT,
    updated_at TEXT
);
```

---

## 11. Backend API Design

### 11.1 Projects

```text
GET    /api/projects
POST   /api/projects
GET    /api/projects/{project_id}
PATCH  /api/projects/{project_id}
DELETE /api/projects/{project_id}
```

---

### 11.2 Media

```text
GET    /api/media
GET    /api/media/{media_id}
POST   /api/media/scan
POST   /api/media/process
POST   /api/media/{media_id}/reprocess
GET    /api/media/{media_id}/transcript
GET    /api/media/{media_id}/summary
```

---

### 11.3 Speakers

```text
GET    /api/speakers
GET    /api/speakers/{speaker_id}
PATCH  /api/speakers/{speaker_id}
POST   /api/speakers/{speaker_id}/rename
POST   /api/speakers/{speaker_id}/set-role
POST   /api/speakers/{speaker_id}/mark-host
POST   /api/speakers/merge
POST   /api/speakers/unmerge
GET    /api/speakers/{speaker_id}/appearances
GET    /api/speakers/{speaker_id}/interactions
```

---

### 11.4 Interactions

```text
GET    /api/interactions
GET    /api/interactions/{interaction_id}
GET    /api/interactions/by-media/{media_id}
GET    /api/interactions/by-speaker/{speaker_id}
```

---

### 11.5 Search

```text
GET    /api/search?q=...
```

Search should return mixed result types:

```text
media
utterance
speaker
interaction
```

---

### 11.6 Tasks

```text
GET    /api/tasks
GET    /api/tasks/{task_id}
POST   /api/tasks/{task_id}/cancel
POST   /api/tasks/{task_id}/retry
```

---

### 11.7 Settings

```text
GET    /api/settings
PATCH  /api/settings
POST   /api/settings/test-llm-provider
POST   /api/settings/test-asr-provider
```

---

### 11.8 Export

```text
POST   /api/export/project
POST   /api/export/media/{media_id}
POST   /api/export/speakers
POST   /api/export/interactions
```

---

## 12. WebUI Pages

### 12.1 Setup Page

First-run setup should include:

- Choose project name
- Choose media directory
- Choose data storage directory
- Configure DeepSeek API key or another LLM provider
- Choose ASR mode
- Choose default language mode
- Start initial scan

User-facing terminology should avoid jargon.

---

### 12.2 Media Library Page

Display:

- File name
- AI-generated title
- Duration
- Status
- Main speakers
- Language
- Tags
- Short summary
- Last processed time

Actions:

- Open details
- Reprocess
- Export
- Mark favorite
- Filter by status/speaker/tag/language

---

### 12.3 Media Detail Page

Display:

- Original file path
- AI title
- Archive title
- Short summary
- Detailed summary
- Tags
- Clip-worthy score
- Speaker list
- Full transcript with timestamps
- Interaction events
- Evidence links

Transcript features:

- Filter by speaker
- Jump to timestamp
- Copy selected transcript
- Export transcript as TXT/SRT/JSON

---

### 12.4 Speaker Archive Page

This is a core page.

Display:

- Speaker display name
- Speaker ID
- Role
- Aliases
- Appearance count
- Total speaking time
- First seen
- Last seen
- Common co-speakers
- Notes
- Confirmation status

Actions:

- Rename speaker
- Assign role
- Mark as host
- Add alias
- Add notes
- Merge speakers
- Split/unmerge if possible
- View all appearances
- View all interactions

---

### 12.5 Speaker Merge Review Page

Display possible duplicate speakers:

```text
spk_0012 may match spk_0007
confidence: 0.86
evidence:
- similar voice embedding
- appears in similar contexts
- never overlaps in same media
```

User actions:

- Confirm merge
- Reject
- Ignore
- Rename both

---

### 12.6 Interaction Page

Display:

- Participants
- Media file
- Start/end time
- Interaction type
- Tone
- Topic
- Summary
- Evidence transcript
- Clip-worthy score

Actions:

- Open media detail at timestamp
- Export interaction
- Search similar interactions

---

### 12.7 Search Page

Search examples:

```text
找出 Bruce 和主播互相吐槽的片段
找出老王出现过的所有素材
找出多人爆笑的素材
找出所有战术沟通片段
找出 clip-worthy score 大于 0.8 的互动
```

Results should include:

- Media file
- Timestamp
- Speaker(s)
- Matched transcript line or interaction summary
- Button to open detail page

---

### 12.8 Task Monitor Page

Display:

- Running tasks
- Completed tasks
- Failed tasks
- Progress
- Current processing stage
- Error message
- Retry/cancel buttons

---

### 12.9 Settings Page

Configurable items:

- LLM provider
- API key
- ASR provider
- Default language
- Data path
- Cache settings
- Export settings
- Cost mode
- Advanced thresholds

Cost modes:

```text
省钱模式
标准模式
高质量模式
```

---

## 13. Processing Pipeline Details

### 13.1 Scan

Input:

```text
project_id
media_directory
```

Output:

- New media records
- Skipped duplicate records
- Updated path records for moved files

Supported file extensions:

```text
.mp4
.mov
.mkv
.webm
.mp3
.wav
.m4a
.flac
.aac
```

---

### 13.2 Audio Extraction

Use ffmpeg or equivalent.

Output audio format for processing:

```text
.wav, 16kHz mono
```

Cache audio output locally.

If extraction fails, mark media status as `failed` and save error.

---

### 13.3 ASR

ASR provider should be abstracted.

Possible providers:

- local faster-whisper
- WhisperX
- OpenAI transcription API
- other cloud ASR

ASR output must be normalized to:

```json
{
  "start": 12.4,
  "end": 15.8,
  "text": "别急，我这波能打。",
  "language": "zh",
  "confidence": 0.91
}
```

---

### 13.4 Speaker Diarization

Diarization output should identify local speaker labels:

```json
{
  "start": 12.4,
  "end": 15.8,
  "local_speaker_label": "Speaker_02"
}
```

Then align diarization segments with transcript utterances.

If diarization is not available in early MVP, allow fallback:

```text
single_speaker_mode
```

The schema should still support `speaker_id`.

---

### 13.5 Speaker Matching

For every local speaker in a media file:

1. Extract speaker embedding if possible.
2. Compare with existing speaker embeddings in project/global archive.
3. If confidence is high, create appearance under existing speaker.
4. If confidence is medium, create suggested merge record.
5. If no match, create new speaker profile.

Do not automatically infer real identity.

---

### 13.6 Transcript Normalization

Keep raw transcript unchanged.

Optional normalized transcript tasks:

- Remove repeated filler words
- Merge very short fragments
- Normalize punctuation
- Preserve original meaning and tone
- Keep timestamps

---

### 13.7 Media Summary Generation

LLM input:

- Media metadata
- Speaker map
- Transcript chunks
- Known speaker names and roles
- Optional previous speaker profiles

LLM output JSON:

```json
{
  "title": "string",
  "archive_title": "string",
  "short_summary": "string",
  "detailed_summary": "string",
  "tags": ["string"],
  "topics": ["string"],
  "clip_worthy_score": 0.0,
  "clip_worthy_reason": "string"
}
```

---

### 13.8 Interaction Extraction

LLM input:

- Speaker-attributed transcript
- Known speaker names
- Media summary if available

LLM output JSON:

```json
{
  "interactions": [
    {
      "start_time": 123.4,
      "end_time": 156.2,
      "participants": ["spk_0001", "spk_0007"],
      "interaction_type": "teasing",
      "topic": "队友操作失误",
      "tone": "funny",
      "summary": "主播调侃队友的操作失误，队友进行反驳。",
      "evidence_utterance_ids": ["utt_001", "utt_002"],
      "clip_worthy_score": 0.82
    }
  ]
}
```

Evidence is required. Avoid unsupported interaction claims.

---

### 13.9 Speaker Profile Update

After processing new media, update speaker profile:

- Appearance count
- Total speaking time
- Last seen media
- Common interaction types
- Notes generated by LLM if useful

User-defined fields must not be overwritten without confirmation.

---

## 14. LLM Provider Abstraction

Do not hard-code DeepSeek into business logic.

Create a common interface:

```python
class LLMProvider:
    def summarize_media(self, payload: dict) -> dict:
        raise NotImplementedError

    def extract_interactions(self, payload: dict) -> dict:
        raise NotImplementedError

    def generate_titles(self, payload: dict) -> dict:
        raise NotImplementedError

    def update_speaker_profile(self, payload: dict) -> dict:
        raise NotImplementedError
```

Initial provider:

```text
DeepSeekProvider
```

Future providers:

```text
OpenAIProvider
ClaudeProvider
GeminiProvider
OllamaProvider
```

The app should support JSON output validation and retries.

---

## 15. ASR Provider Abstraction

Create a common interface:

```python
class ASRProvider:
    def transcribe(self, audio_path: str, language: str | None = None) -> list[dict]:
        raise NotImplementedError
```

Initial options:

```text
Local faster-whisper
External API provider
```

The rest of the pipeline should not depend on provider-specific output.

---

## 16. Privacy and Security Requirements

The product should clearly communicate:

- Media files are stored locally.
- The app does not upload full media files by default.
- External APIs may receive transcript text or summarized transcript chunks.
- API keys are stored locally.
- Users can delete projects and cached data.
- Users can export or back up their archive.

Security requirements:

- Do not log API keys.
- Do not commit real API keys.
- Do not expose local backend beyond localhost by default.
- Use local-only CORS settings during production desktop mode.
- Store API keys in local config or OS keychain if available.

---

## 17. Cost Control

The app should support cost modes.

### 17.1 Economy Mode

- Generate transcript
- Generate short summary
- Generate basic tags
- Skip detailed interaction extraction unless user requests it

### 17.2 Standard Mode

- Generate transcript
- Generate short and detailed summary
- Generate tags
- Extract main interactions
- Update speaker profiles

### 17.3 High-quality Mode

- Generate detailed summaries
- Extract more interaction events
- Generate multiple title styles
- Generate clip-worthy analysis
- Generate richer speaker profile updates

---

## 18. Search Requirements

Search should support:

- Media title
- File name
- Transcript text
- Speaker name
- Speaker alias
- Tags
- Topics
- Interaction summaries
- Interaction type
- Clip-worthy score filters

Search result types:

```text
media
utterance
speaker
interaction
```

A search result should be able to jump to the specific media file and timestamp whenever applicable.

---

## 19. Export Requirements

Support export for:

- Single media transcript: TXT, JSON, SRT
- Media summary: Markdown, JSON
- Speaker archive: JSON, CSV
- Interaction records: JSON, CSV
- Full project backup: ZIP

Suggested backup format:

```text
project_backup.zip
  archive.db
  transcripts/
  summaries/
  speaker_profiles.json
  interactions.json
  config.json
```

---

## 20. Error Handling

The app must expect failures.

Common failures:

- Unsupported media file
- ffmpeg extraction failure
- ASR failure
- Diarization failure
- LLM API timeout
- Invalid JSON from LLM
- API key invalid
- File moved or deleted
- Database locked
- User cancels task

Each failure should be visible in WebUI with:

- File name
- Processing stage
- Error message
- Retry button
- Skip button if appropriate

---

## 21. User Workflow

Primary workflow:

1. User records or collects media files.
2. User opens Stream Archive Agent.
3. User creates/selects a project.
4. User selects a media directory.
5. System scans for new or changed files.
6. User starts processing.
7. System processes files in background.
8. User checks task progress.
9. User reviews speaker merge suggestions.
10. User renames important speakers.
11. User searches materials by person, topic, or interaction.
12. User exports transcript, summaries, or interaction records.

---

## 22. Implementation Plan

---

### Phase 1 — Backend Infrastructure Skeleton ✅ COMPLETED

Goal: establish the full project structure, database schema, provider interfaces, and a working media scanner with CLI verification. No end-to-end processing in this phase — the goal is a solid, testable foundation that all future phases build on.

**Completed:**

- `backend/pyproject.toml` — Python package with all dependencies declared
- `app/config.py` — pydantic-settings loading from `.env`, no hardcoded values
- `app/database.py` — SQLAlchemy engine, session factory, `init_db()` called at startup
- `app/models/` — all 10 database tables defined as SQLAlchemy ORM models:
  - `projects`, `media_files`, `speakers`, `speaker_aliases`, `speaker_appearances`
  - `speaker_merge_history`, `utterances`, `interaction_events`, `media_summaries`, `processing_tasks`
- `app/providers/llm/base.py` — `LLMProvider` abstract interface (`summarize_media`, `extract_interactions`, `generate_titles`, `update_speaker_profile`)
- `app/providers/asr/base.py` — `ASRProvider` abstract interface (`transcribe`)
- `app/providers/diarization/base.py` — `DiarizationProvider` abstract interface (`diarize`)
- `app/services/scanner.py` — directory walker, SHA256 deduplication, new/moved/skipped logic
- `app/services/audio_extractor.py` — ffmpeg wrapper producing 16kHz mono WAV
- `app/api/routes_health.py` — `GET /api/health`
- `app/api/routes_projects.py` — full project CRUD
- `app/api/routes_media.py` — list, get, scan trigger
- `app/main.py` — FastAPI app with CORS and lifespan DB init
- `app/cli.py` — `scan`, `list-media`, `show-media` commands
- `.env.example`, `.gitignore`

**Verified working:**

```bash
# DB initializes cleanly with all 10 tables
python -m app.cli scan --project demo --input ./media
python -m app.cli list-media --project demo
python -m app.cli show-media <media_id>
curl http://localhost:8000/api/health
```

**Intentionally deferred to Phase 2:**

- Actual ASR implementation (no transcription yet)
- Diarization (no speaker labeling yet)
- LLM calls (no summarization yet)
- Processing pipeline runner and task manager
- End-to-end `process` command

---

### Phase 2 — Processing Pipeline and Speaker Archive ✅ COMPLETED

Goal: make the system process a real media file end-to-end and produce queryable speaker records and transcripts.

**Pipeline stages implemented:**

```text
scanned → audio_extracted → transcribed → diarized → speaker_matched → completed
```

**Completed:**

- `workers/task_manager.py` — task lifecycle: create, start, update_progress, complete, fail, reset
- `workers/pipeline.py` — stage orchestrator; checks `media.status` to skip completed stages on retry; saves error to `media.error_message` without resetting progress
- `providers/asr/stub.py` — fake utterances for testing without GPU or model files
- `providers/asr/faster_whisper_provider.py` — local faster-whisper, lazy model load, int8 CPU mode (suited for Apple Silicon), VAD filter enabled
- `providers/diarization/single_speaker.py` — placeholder; uses ffprobe to get duration, labels full audio as `Speaker_00`
- `providers/factory.py` — `get_asr_provider()` / `get_diarization_provider()` switched by env var; pipeline has no provider-specific knowledge
- `services/transcriber.py` — calls ASR provider, writes utterances; `raw_text` is never overwritten after initial write
- `services/diarizer.py` — calls diarization provider, assigns `local_speaker_label` to each utterance by maximum temporal overlap
- `services/speaker_matcher.py` — creates one `Speaker` + `SpeakerAppearance` per local label; generates `display_name` (未知说话人 A/B/...); never overwrites `user_named=1` speakers
- `api/routes_speakers.py` — list, get, patch, rename (sets `user_named=1`), set-role (enum validated), mark-host (clears other hosts in project), appearances, merge (migrates utterances + appearances, records to `speaker_merge_history`)
- `api/routes_tasks.py` — list, get, cancel, retry (resets task + re-queues pipeline as BackgroundTask)
- `api/routes_media.py` — added: `POST /api/media/process` (queues all scanned/failed), `POST /api/media/{id}/reprocess` (resets to scanned + re-queues), `GET /api/media/{id}/transcript`
- `app/config.py` — added `asr_device`, `asr_compute_type`, `diarization_provider`

**Intentionally deferred to Phase 3:**

- faster-whisper real-audio integration test (provider code written; install via `pip install faster-whisper`)
- LLM summarization (no `media_summaries` writes yet)
- `GET /api/media/{id}/summary` endpoint

**Verified working via HTTP:**

```bash
POST /api/media/scan            → new=1
POST /api/media/process         → queued=1, task created
GET  /api/tasks/{id}            → status=completed, progress=1.0
GET  /api/media/{id}/transcript → 5 utterances, timestamps + Speaker_00 label
GET  /api/speakers              → 未知说话人 A, speaking_time=25s
POST /api/speakers/{id}/rename  → display_name=主播本人, user_named=1
POST /api/speakers/{id}/mark-host → is_host=1, role=host
GET  /api/speakers/{id}/appearances → 1 appearance, method=label_new
POST /api/media/{id}/reprocess  → resets + completes again
GET  /api/speakers/bad-id       → 404
POST set-role with invalid value → 400 + enum list
POST cancel on completed task   → 400 + reason
```

---

### Phase 3 — LLM Summarization and Metadata ✅ COMPLETED

Goal: integrate LLM providers to generate titles, summaries, tags, and clip scores for every processed media file. Results are stored in `media_summaries` and queryable via API.

**New pipeline stage:**

```text
Before: ... → speaker_matched → completed
After:  ... → speaker_matched → summarized → completed
```

**Components:**

- `providers/llm/stub.py` — returns fixed fake summary JSON; no API key required; used for pipeline testing
- `providers/llm/deepseek.py` — real implementation using `httpx` against DeepSeek's OpenAI-compatible API; `response_format: json_object` enforced; configurable `base_url` so it can also target OpenAI or other compatible endpoints
- `providers/factory.py` update — add `get_llm_provider()` switching on `LLM_PROVIDER` env var
- `app/prompts/summarize_media.md` — prompt template loaded at runtime (not hardcoded); includes speaker map, formatted transcript, JSON schema, and cost-mode-specific instructions
- `services/summarizer.py` — builds transcript string (replaces speaker IDs with display names), loads prompt, calls LLM, validates output with Pydantic, retries once with repair prompt on failure, writes to `media_summaries`
- `workers/pipeline.py` update — add `summarized` stage after `speaker_matched`; fully resumable
- `api/routes_media.py` update — add `GET /api/media/{id}/summary`
- `app/config.py` update — add `cost_mode` setting
- `.env.example` update — document `COST_MODE`

**JSON output schema (validated by Pydantic before DB write):**

```json
{
  "title": "string",
  "archive_title": "string",
  "short_summary": "string",
  "detailed_summary": "string",
  "tags": ["string"],
  "topics": ["string"],
  "clip_worthy_score": 0.0,
  "clip_worthy_reason": "string"
}
```

**Cost mode (controls prompt verbosity, not output schema):**

| Mode | Behaviour |
|------|-----------|
| `economy` | Short summary, ≤3 tags, skip deep clip analysis |
| `standard` | Full output, default |
| `high_quality` | Detailed summary, multi-angle clip analysis, richer topics |

**LLM failure handling:**

1. Parse JSON from response
2. Validate against Pydantic schema
3. If invalid → retry once with repair prompt
4. If still invalid → raise exception → pipeline sets `media.status` to last success (`speaker_matched`), task fails with error message; raw LLM output preserved in error for debugging

**Intentionally deferred to later phases:**

- `generate_titles` as a separate LLM call (title is included in `summarize_media` output)
- Speaker profile update via LLM (Phase 5)
- Interaction extraction (Phase 5)
- WebUI display of summaries (Phase 4)

**Intentionally deferred to later phases:**

- Real DeepSeek integration test with actual API key (provider code complete; set `LLM_PROVIDER=deepseek` + `DEEPSEEK_API_KEY` to enable)
- `generate_titles` as a separate LLM call (title included in `summarize_media` output)
- Speaker profile update via LLM (Phase 5)
- Interaction extraction (Phase 5)
- WebUI display of summaries (Phase 4)

**Verified working via pipeline test and HTTP:**

```bash
POST /api/media/process      → task completes through summarized stage (status=completed)
GET  /api/media/{id}/summary → title, archive_title, short_summary, tags, clip_score returned
GET  /api/media/bad-id/summary → 404
```

---

### Phase 4 — WebUI MVP

Goal: make the system usable without the command line. Users should be able to complete the full core workflow in the browser: create project → scan directory → process files → view transcripts and summaries → manage speakers.

**Actual tech stack (as built):**

| Layer | Choice | Notes |
|-------|--------|-------|
| Framework | React 19 + TypeScript | Vite 8 scaffold |
| Build | Vite 8 | Dev proxy: `/api` → `localhost:8000` |
| Styling | Tailwind CSS v4 | `@tailwindcss/vite` plugin; no config file needed |
| Components | Custom (no shadcn/ui) | shadcn/ui deferred; Tailwind utilities sufficient for MVP |
| Data fetching | TanStack Query v5 | `staleTime: 10s`, auto-refetch intervals per page |
| Routing | React Router v7 | `<Outlet>` layout pattern + `NavLink` |
| HTTP | Native `fetch` | Thin typed wrapper in `api/client.ts` |
| Icons | lucide-react | SVG icon set |

**Backend additions:**

- `api/routes_settings.py` — `GET /api/settings` (non-sensitive config; `llm_key_configured` is bool only), `POST /api/settings/test-llm-provider`, `POST /api/settings/test-asr-provider`
- Registered at `/api/settings` prefix in `main.py`

**Frontend structure (as built):**

```
frontend/src/
  types/index.ts        ← TypeScript interfaces for all backend entities
  api/
    client.ts           ← get/post/patch/del fetch wrappers
    projects.ts
    media.ts
    speakers.ts
    tasks.ts
    settings.ts
  components/
    Layout.tsx          ← sidebar nav shell (Library / Speakers / Tasks / Settings)
    StatusBadge.tsx     ← colour-coded status badges
  pages/
    LibraryPage.tsx
    MediaDetailPage.tsx
    SpeakersPage.tsx
    TasksPage.tsx
    SettingsPage.tsx
  App.tsx               ← QueryClient + BrowserRouter + route table
  main.tsx
  index.css             ← @import "tailwindcss" only
```

**Pages (5 built):**

1. **Media library** `/library` — project selector, directory scan bar (returns new/moved/skipped counts), filename search, file table (status badge, duration, size, reprocess button), "Process N files" button; 5 s auto-refresh
2. **Media detail** `/media/:mediaId` — Transcript tab (timestamped, speaker-labelled lines; speaker name resolved from global archive), Summary tab (title, short/detailed summary, tags, clip score); reprocess button; error banner
3. **Speaker archive** `/speakers` — table with inline rename modal (`user_named=1` set on save), role `<select>` (host/guest/unknown), mark-host star button
4. **Task monitor** `/tasks` — active vs history sections, progress bar on running tasks, cancel button (pending/running), retry button (failed); 3 s auto-refresh
5. **Settings** `/settings` — read-only provider config, test-LLM and test-ASR buttons with inline status

**Intentionally deferred to later phases:**

- Interactions tab on media detail (Phase 5)
- Speaker merge UI (Phase 5)
- Search UI (Phase 6)
- Export UI (Phase 6)
- Native filesystem picker (Phase 7)
- `PATCH /api/settings` (Phase 7)
- Dark mode, mobile layout

**Phase 4 status: COMPLETE**

Production build: `npm run build` → 297 KB JS, 20 KB CSS, zero TypeScript errors.

---

### Phase 5 — Interaction Extraction + Speaker Merge UI

Goal: surface the most editorially useful content from the archive — structured interaction events extracted by LLM from each transcript, displayed in the WebUI with clickable evidence links; and speaker merge so users can unify the same person's records across different media files.

---

#### 5.1 Data model (already exists)

`interaction_events` table is already defined in `models/interaction.py`:

```
interaction_id          PK string
media_id                FK → media_files (indexed)
start_time / end_time   float seconds
participants            JSON array of speaker_ids (resolved from display names)
interaction_type        string (enum, see below)
topic                   string — what the exchange was about
tone                    string — emotional register (lighthearted, heated, sincere, …)
summary                 text — 1–2 sentence description of the exchange
evidence_utterance_ids  JSON array of utterance_ids that support this event
evidence_text           text — key quote(s) from the transcript
clip_worthy_score       float 0–1
created_at              string ISO datetime
```

Allowed `interaction_type` values (LLM must use one of these exactly):

```
question_answer | debate | agreement | disagreement |
joke_reaction | advice | storytelling | announcement |
callout | hype_moment
```

---

#### 5.2 Backend — LLM prompt

**`backend/app/prompts/extract_interactions.md`**

Template variables: `{speaker_map}`, `{transcript}`, `{cost_mode_instructions}`

Prompt instructs the model to:
- Read the full timestamped, speaker-attributed transcript
- Identify 3–10 notable interaction events (fewer if content is thin)
- For each event: classify type, identify start/end times, name participants by display name, describe topic and tone, write a 1–2 sentence summary, quote the key evidence text, list the utterance_ids that contain the evidence, score clip worthiness
- Return strict JSON: `{"interactions": [...]}`
- Never fabricate timestamps or utterance IDs — only use what is present in the transcript
- In `fast` cost mode: limit to 5 interactions; skip low-significance exchanges

---

#### 5.3 Backend — service

**`backend/app/services/interaction_extractor.py`**

```
extract_interactions(db, media, llm) -> None
```

Steps:
1. Load utterances ordered by `start_time`; build `[MM:SS] display_name (utterance_id): text` lines
2. Build `speaker_map` dict from all Speaker records linked to this media
3. Load prompt template from `prompts/extract_interactions.md`, fill variables
4. Call `llm.extract_interactions({"system_prompt": ..., "user_prompt": ...})`
5. Validate response with Pydantic `InteractionOutput` schema:
   ```python
   class InteractionItem(BaseModel):
       interaction_type: str
       start_time: float
       end_time: float
       participants: list[str]       # display names; matched to speaker_ids at write time
       topic: str
       tone: str
       summary: str
       evidence_text: str
       evidence_utterance_ids: list[str]
       clip_worthy_score: float = Field(ge=0.0, le=1.0)

   class InteractionOutput(BaseModel):
       interactions: list[InteractionItem]
   ```
6. Resolve participant display names → `speaker_id` via `speaker_aliases` or exact `display_name` match; unresolvable names stored as-is in `evidence_text`
7. Delete existing `interaction_events` for this `media_id` (idempotent)
8. Write new rows with `uuid4` interaction_ids
9. Retry once with repair prompt on JSON parse failure (same pattern as summarizer)

---

#### 5.4 Backend — pipeline stage

Add `interactions_extracted` as a new pipeline stage between `summarized` and `completed`.

**Updated pipeline status sequence:**

```
scanned → audio_extracted → transcribed → diarized →
speaker_matched → summarized → interactions_extracted → completed
```

**`pipeline.py` changes:**
- Add stage at progress `0.96`, step `"extracting_interactions"`
- Guard: `if media.status == "summarized":`
- On success: `media.status = "interactions_extracted"`
- Existing `completed` block runs after this stage
- Resumable: re-running a `completed` file skips all stages including this one

**`models/media.py` note:** status is a plain `String` column, no DB migration needed — just add the new string value to the pipeline logic and update any frontend enums.

---

#### 5.5 Backend — LLM provider implementations

**`providers/llm/deepseek.py` — `extract_interactions()`**

Same pattern as `summarize_media`:
- `_chat(system_prompt, user_prompt)` → raw JSON string
- `_parse_json()` + retry with repair prompt on failure
- Return parsed dict directly (service handles Pydantic validation)

**`providers/llm/stub.py` — `extract_interactions()`**

Return 3 realistic fake interactions covering different types, with plausible timestamps and `evidence_utterance_ids` references to the stub utterances. Used for pipeline testing without an API key.

---

#### 5.6 Backend — API routes

**`backend/app/api/routes_interactions.py`**

```
GET  /api/interactions?media_id={id}    → list[InteractionEvent] for one file
GET  /api/media/{id}/interactions       → same, routed via media; 404 if media not found
POST /api/media/{id}/extract-interactions  → on-demand extraction (outside pipeline);
                                            creates ProcessingTask, runs in background
```

`InteractionOut` Pydantic schema: all fields from model, participants and evidence_utterance_ids deserialized from JSON strings to Python lists before returning.

Register router in `main.py` at `/api`.

---

#### 5.7 Frontend — new types

**`src/types/index.ts` additions:**

```typescript
// Add to MediaStatus union:
| 'interactions_extracted'

export interface InteractionEvent {
  interaction_id: string
  media_id: string | null
  start_time: number | null
  end_time: number | null
  participants: string[]          // deserialized array of speaker_ids
  interaction_type: string
  topic: string | null
  tone: string | null
  summary: string | null
  evidence_utterance_ids: string[]
  evidence_text: string | null
  clip_worthy_score: number | null
  created_at: string | null
}
```

---

#### 5.8 Frontend — Interactions tab on MediaDetailPage

Add a third tab "Interactions" to `/media/:mediaId`.

Each interaction renders as a card:

```
┌─────────────────────────────────────────────────────┐
│ [joke_reaction]  0:42–1:05   clip score: 8.2/10     │
│ Topic: 失误操作的吐槽  Tone: lighthearted              │
│ Participants: 主播 · 队友A                            │
│                                                     │
│ "队友A: 你这个操作是什么鬼？主播: 我也不知道怎么回事…"  │
│                                                     │
│ [→ 跳转到 0:42]                                      │
└─────────────────────────────────────────────────────┘
```

- Interaction type as a colour-coded badge (same badge pattern as StatusBadge)
- "Jump to timestamp" link: clicking sets the active tab to Transcript and scrolls the matching utterance into view (utterance elements get `id={utterance_id}`)
- Cards sorted by `start_time`
- Empty state: "No interactions extracted yet."

**`src/api/interactions.ts`:**
```typescript
export const interactionsApi = {
  list: (mediaId: string) => get<InteractionEvent[]>(`/media/${mediaId}/interactions`),
  extract: (mediaId: string) => post(`/media/${mediaId}/extract-interactions`),
}
```

---

#### 5.9 Frontend — Speaker merge UI on SpeakersPage

The backend endpoint `POST /api/speakers/:id/merge` already exists (Phase 3). Phase 5 adds the UI.

Per-speaker "Merge into…" button opens a confirmation modal:
- Dropdown lists all other speakers by `display_name`
- Warning: "This will reassign all utterances and appearances from [source] to [target]. This cannot be undone."
- Confirm → calls merge endpoint → invalidates speakers query

`speakersApi.merge(sourceId, targetId)` already defined in `src/api/speakers.ts`.

---

#### 5.10 Frontend — StatusBadge update

Add `interactions_extracted` entry:
- Label: "Interactions Extracted"
- Color class: `bg-teal-50 text-teal-700`

---

#### 5.11 Implementation order

1. `prompts/extract_interactions.md`
2. `services/interaction_extractor.py` + Pydantic schema
3. `providers/llm/stub.py` — realistic fake interactions
4. `providers/llm/deepseek.py` — real `extract_interactions()` implementation
5. `pipeline.py` — add `interactions_extracted` stage
6. `api/routes_interactions.py` + register in `main.py`
7. Frontend: `types/index.ts` update
8. Frontend: `StatusBadge.tsx` update
9. Frontend: `api/interactions.ts`
10. Frontend: Interactions tab on `MediaDetailPage`
11. Frontend: Speaker merge modal on `SpeakersPage`
12. End-to-end test with stub pipeline

---

#### 5.12 Intentionally deferred

- Automatic cross-file speaker matching (voice-print or LLM-based) → Phase 6
- LLM speaker profile update (`update_speaker_profile`) → Phase 6
- Interaction search / filter → Phase 6
- Editing or deleting individual interaction events → Phase 6
- Interaction timeline visualization → Phase 7

---

**Phase 5 complete when:**

```
Process a media file → pipeline runs through interactions_extracted → completed
GET /api/media/{id}/interactions → returns structured events with evidence
MediaDetailPage → Interactions tab → cards with timestamps and evidence quotes
Click "Jump to timestamp" → Transcript tab scrolls to matching utterance
SpeakersPage → "Merge into…" → select target → confirm → speakers consolidated
```

**Phase 5 status: COMPLETE**

Completed implementation:

- `backend/app/prompts/extract_interactions.md` — LLM prompt with per-line utterance_id annotation in transcript so evidence IDs are grounded in real data
- `backend/app/services/interaction_extractor.py` — builds ID-annotated transcript, calls LLM, validates with `InteractionOutput` Pydantic schema, resolves participant display names to speaker_ids, idempotent write (delete + insert); skips silently if no utterances
- `backend/app/providers/llm/stub.py` — 3 realistic fake interaction events (joke_reaction, question_answer, hype_moment) with topics, tones, and clip scores; used for pipeline testing without API key
- `backend/app/providers/llm/deepseek.py` — `extract_interactions()` implemented with same `_chat()` + `_parse_json()` + repair-retry pattern as `summarize_media()`
- `backend/app/workers/pipeline.py` — `interactions_extracted` stage added at progress 0.97 between `summarized` and `completed`; pipeline fully resumable at this stage
- `backend/app/api/routes_interactions.py` — `GET /api/interactions?media_id=`, `GET /api/interactions/media/{id}`, `POST /api/interactions/media/{id}/extract` (on-demand, resets to `summarized` and re-queues pipeline)
- `backend/app/main.py` — interactions router registered
- `frontend/src/types/index.ts` — `interactions_extracted` added to `MediaStatus`; `InteractionEvent` interface with `participants` and `evidence_utterance_ids` as `string[]`
- `frontend/src/components/StatusBadge.tsx` — `interactions_extracted` → teal colour
- `frontend/src/api/interactions.ts` — `list()` and `extract()` typed fetch functions
- `frontend/src/pages/MediaDetailPage.tsx` — Interactions tab: 10-type colour-coded cards, clip score, topic/tone, evidence blockquote, "跳转到时间点" buttons (switches to Transcript tab, scrolls utterance into view, amber highlight animation)
- `frontend/src/pages/SpeakersPage.tsx` — MergeModal with target dropdown, red irreversibility warning, confirm → `POST /api/speakers/:id/merge`; GitMerge icon button per speaker row

End-to-end verified: stub pipeline writes 3 interaction events with correct speaker_id resolution for a media file with utterances.

---

### Phase 6 — Search and Export

Goal: make the archive's accumulated data retrievable and portable. Users can search by keyword across all transcripts, summaries, speakers, and interactions, and can export individual files or entire projects.

**Scope:**

- Global keyword search across all tables (LIKE-based; SQLite FTS5 deferred to Phase 7 if needed)
- Mixed result types with per-category grouping; click-to-navigate to media detail + utterance
- Single-file export: transcript (TXT / SRT / JSON) + summary (Markdown)
- Project-level batch export: ZIP containing all completed files' transcripts and summaries
- Keyword highlight in search results; `?highlight=utteranceId` URL param for deep-link to transcript line

**Backend additions:**

`services/search_service.py` — `search(db, q, limit=50) -> dict`

Searches 4 tables independently, returns typed result list:

| Category | Fields searched |
|---|---|
| `transcript` | `utterances.raw_text` |
| `media` | `media_files.file_name`, `media_summaries.title`, `short_summary`, `tags` |
| `speaker` | `speakers.display_name` |
| `interaction` | `interaction_events.topic`, `summary` |

Result shape per item: `type`, `id`, `media_id`, `title`, `subtitle`, `start_time`, `utterance_id`

`api/routes_search.py` — `GET /api/search?q=&limit=`

`services/export_service.py` — three functions:

- `export_transcript(db, media_id, format)` → `(content, media_type, filename)` — formats: `txt` (`[MM:SS] Speaker: text`), `srt` (SRT subtitle), `json` (array of utterance objects)
- `export_summary(db, media_id)` → Markdown file with title, summaries, tags, topics, clip score
- `export_project_zip(db, project_id)` → ZIP bytes via `io.BytesIO` + `zipfile`; one subfolder per completed media file; structure: `{project}/{file_name}/transcript.txt` + `summary.md`

Export endpoints added to existing route files:
- `GET /api/media/{id}/export/transcript?format=txt|srt|json` → file download
- `GET /api/media/{id}/export/summary` → Markdown download
- `GET /api/projects/{id}/export` → ZIP download

**Frontend additions:**

- `types/index.ts` — `SearchResult`, `SearchResponse`, `SearchResultType`
- `api/search.ts` — `searchApi.search(q, limit)`
- `api/media.ts` — `exportUrl.transcript(id, format)`, `exportUrl.summary(id)` (plain URL strings for `<a download>` links)
- `api/projects.ts` — `exportZipUrl(id)` URL string
- `pages/SearchPage.tsx` — search bar (300ms debounce), results grouped by category, keyword `<mark>` highlight, click-to-navigate (transcript → MediaDetailPage with `?highlight=utteranceId`)
- `components/Layout.tsx` — Search nav item added (Search icon, `/search` route)
- `pages/MediaDetailPage.tsx` — export `<a download>` buttons on Transcript and Summary tabs; read `?highlight=utteranceId` from URL on mount → auto-switch to Transcript tab + scroll + highlight
- `pages/LibraryPage.tsx` — "Export Project ZIP" `<a download>` button when a project is selected

**Implementation order:**

1. `services/search_service.py`
2. `api/routes_search.py` + register in `main.py`
3. `services/export_service.py`
4. Export endpoints in `routes_media.py` + `routes_projects.py`
5. `types/index.ts` — search types
6. `api/search.ts` + export URL helpers
7. `pages/SearchPage.tsx`
8. `components/Layout.tsx` — Search nav
9. `pages/MediaDetailPage.tsx` — export buttons + `?highlight` support
10. `pages/LibraryPage.tsx` — Export ZIP button
11. End-to-end verification

**Intentionally deferred:**

- SQLite FTS5 virtual table (LIKE is sufficient for local MVP scale)
- Advanced filters (date range, speaker, clip score) → Phase 7
- Subtitle embedding into video → out of scope
- Search result pagination → out of scope for MVP

**Phase 6 complete when:**

```
GET /api/search?q=操作 → mixed results across transcript / media / interaction
Click transcript result → MediaDetailPage Transcript tab scrolls to utterance + highlights
GET /api/media/{id}/export/transcript?format=srt → .srt file download
GET /api/media/{id}/export/summary → .md file download
GET /api/projects/{id}/export → .zip with all completed files
Search page keyword highlight working
```

**Phase 6 status: COMPLETE**

Completed implementation:

- `backend/app/services/search_service.py` — LIKE-based search across 4 tables; snippet extraction with keyword context; speaker name resolved from speaker_map for transcript results; deduplicates media hits already covered by transcript results
- `backend/app/api/routes_search.py` — `GET /api/search?q=&limit=`; returns 400 on empty query
- `backend/app/services/export_service.py` — `export_transcript_txt/srt/json()`, `export_summary()` (Markdown), `export_project_zip()` (in-memory ZIP via `io.BytesIO + zipfile`; one subfolder per completed file)
- `backend/app/api/routes_media.py` — `GET /api/media/{id}/export/transcript?format=txt|srt|json` and `GET /api/media/{id}/export/summary`; both return `Response` with `Content-Disposition: attachment`
- `backend/app/api/routes_projects.py` — `GET /api/projects/{id}/export`; returns ZIP bytes
- `backend/app/main.py` — search_router registered
- `frontend/src/types/index.ts` — `SearchResult`, `SearchResponse`, `SearchResultType`
- `frontend/src/api/search.ts` — `searchApi.search()` + `exportUrl.transcript/summary/projectZip` (plain URL strings for `<a download>`)
- `frontend/src/pages/SearchPage.tsx` — 300ms debounced search bar; results grouped by category (transcript / media / speaker / interaction); keyword `<mark>` highlight with regex; click navigates to `/media/{id}?highlight={uttId}` or `?tab=interactions`
- `frontend/src/components/Layout.tsx` — Search nav item added between Library and Speakers
- `frontend/src/App.tsx` — `/search` route registered
- `frontend/src/pages/MediaDetailPage.tsx` — TXT/SRT/JSON `<a download>` buttons on Transcript tab; Markdown button on Summary tab; reads `?highlight` and `?tab` URL params on mount — auto-switches tab and scrolls utterance into view with amber highlight animation
- `frontend/src/pages/LibraryPage.tsx` — "Export ZIP" `<a download>` button shown when a project is selected

Production build: 309 KB JS, 23 KB CSS, zero TypeScript errors.

---

### Phase 7 — Desktop App Preparation

Goal: turn the prototype into a deliverable local tool. Single-process startup, writable settings UI, first-run onboarding, platform data directory, and localhost-only security hardening.

**Scope:**

1. **Platform data directory** — default `APP_DATA_DIR` resolved per OS (`~/Library/Application Support/StreamArchiveAgent` on macOS, `~/.local/share/StreamArchiveAgent` on Linux, `%APPDATA%/StreamArchiveAgent` on Windows); `APP_DATA_DIR` env var still overrides
2. **Localhost-only middleware** — when `APP_ENV=production`, reject requests from non-loopback IPs with 403
3. **`PATCH /api/settings`** — write selected fields to `.env` via `python-dotenv`, hot-update `settings` singleton for immediate effect; `requires_restart` list returned for fields that need a restart (asr_model, asr_device, asr_compute_type)
4. **Single-server mode** — FastAPI mounts `frontend/dist/` as static files after all API routes; production needs only one process
5. **Launcher script** — `start.py` at project root: builds frontend, starts uvicorn on 127.0.0.1:8000, opens browser
6. **Settings UI → editable form** — provider dropdowns, API key password input, model/url fields, cost_mode/language selects, Save button, `requires_restart` warning banner
7. **First-run onboarding** — 3-step wizard page (`/setup`): create project → configure LLM (with inline test) → scan directory; auto-shown when no projects exist

**Deferred:**
- Tauri / Electron packaging (Python runtime bundling requires separate evaluation)
- Windows-specific testing
- `faster-whisper` model hot-reload without restart

**Backend changes:**

`config.py` — `_default_data_dir()` function; `resolved_database_url` property; `app_data_dir` uses `Field(default_factory=_default_data_dir)`

`database.py` — use `settings.resolved_database_url`

`pyproject.toml` — add explicit `python-dotenv` dependency

`main.py` — localhost-only HTTP middleware; static file mount at `/` after API routes

`api/routes_settings.py` — `PATCH /api/settings` with `SettingsUpdate` schema; writes to .env + updates singleton; returns settings + `requires_restart: list[str]`

**Frontend changes:**

`types/index.ts` — `SettingsUpdate` interface

`api/settings.ts` — `patch(data)` method

`pages/SettingsPage.tsx` — full editable form replacing read-only rows

`pages/SetupPage.tsx` — 3-step wizard (new page)

`App.tsx` — redirect to `/setup` when projects list is empty

**`start.py`** — cross-platform launcher script at project root

**Implementation order:**

1. `config.py` + `database.py` — platform data dir
2. `pyproject.toml` — python-dotenv dep
3. `main.py` — localhost-only middleware
4. `routes_settings.py` — PATCH /api/settings
5. `main.py` — static file mount
6. `start.py` — launcher
7. Frontend `types/index.ts` + `api/settings.ts`
8. Frontend `pages/SettingsPage.tsx` — editable form
9. Frontend `pages/SetupPage.tsx` — wizard
10. Frontend `App.tsx` — redirect logic
11. End-to-end: `python start.py` → browser opens → setup wizard → settings save

**Phase 7 complete when:**

```
python start.py
→ builds frontend → starts uvicorn at 127.0.0.1:8000 → opens browser
→ no projects: auto-redirect to /setup wizard
→ wizard completes: project created, LLM tested, directory scanned
→ Settings page: edit API key / model / cost_mode → Save → test-llm uses new key
→ requires_restart warning shown for asr_model changes
→ APP_ENV=production: non-loopback request returns 403
→ ~/Library/Application Support/StreamArchiveAgent/archive.db created on macOS
```

**Phase 7 status: COMPLETE**

Implementation summary:

- `backend/app/config.py` — `_default_data_dir()` returns platform-specific path (`~/Library/Application Support/StreamArchiveAgent` on macOS, `%APPDATA%/StreamArchiveAgent` on Windows, `~/.local/share/StreamArchiveAgent` on Linux); `resolved_database_url` property auto-derives `sqlite:///…/archive.db` when `DATABASE_URL` is unset
- `backend/app/database.py` — engine creation uses `settings.resolved_database_url` instead of bare `settings.database_url`
- `backend/app/main.py` — localhost-only HTTP middleware (rejects non-loopback IPs when `APP_ENV=production`); FastAPI mounts `frontend/dist/` as `StaticFiles(html=True)` after all API routes; version bumped to 0.3.0
- `backend/app/api/routes_settings.py` — `GET /api/settings` returns full config (API key masked as `llm_key_configured: bool`); `PATCH /api/settings` writes fields to `.env` via `dotenv.set_key()` and hot-updates the settings singleton in-place; `requires_restart` list returned for ASR model/device/compute fields; `POST /api/settings/test-llm-provider` and `test-asr-provider`
- `frontend/src/types/index.ts` — `AppSettings`, `SettingsUpdate`, `SettingsSaveResult` (extends `AppSettings` with `requires_restart: string[]`)
- `frontend/src/api/settings.ts` — `patch()` + `testLlm()` + `testAsr()`
- `frontend/src/pages/SettingsPage.tsx` — full editable form with `Field` layout component; password input for API key (write-only); amber `requires_restart` warning banner; `useEffect` to populate form from server data
- `frontend/src/pages/SetupPage.tsx` — 3-step wizard (create project → configure LLM with inline test → scan directory with skip option); `StepIndicator` component
- `frontend/src/App.tsx` — `SetupGuard` component auto-redirects to `/setup` when projects list is empty; `/setup` route lives outside `Layout`
- `start.py` (project root) — builds frontend (`npm run build`), starts uvicorn at `127.0.0.1:{port}`, opens browser; `--dev` flag sets `APP_ENV=development`; `--no-build` skips frontend build
- Verified: platform data dir resolves correctly on macOS, static file mount present, frontend build 320 KB JS zero TypeScript errors

---

### Phase 8 — Library Filtering, Data Management & Speaker Detail

Goal: improve day-to-day usability. Users now have a working pipeline but no way to filter/sort a large library, delete mistakes, fix incorrect LLM-extracted interactions, or view a single speaker's full archive profile.

**Scope:**

1. **Library status filter chips + sort** — All / Processing / Completed / Failed chips with counts; sort by Added / Duration / Clip Score; client-side for chips, backend `sort` param for clip score ordering
2. **`GET /api/media` sort parameter** — `?sort=created_at_desc|created_at_asc|duration_desc|clip_score_desc`; clip score sort is a LEFT JOIN to `media_summaries`
3. **`DELETE /api/media/{media_id}`** — cascade-delete utterances, interaction_events, media_summaries, speaker_appearances, processing_tasks, then the media row; speaker records untouched
4. **Interaction edit + delete** — `PATCH /api/interactions/{id}` (topic, summary, tone, clip_worthy_score); `DELETE /api/interactions/{id}`; edit modal + delete confirm in MediaDetailPage Interactions tab
5. **Speaker detail page `/speakers/:speakerId`** — profile header (name, role, stats), appearances list (file name + speaking time, click → MediaDetailPage), related interactions (filter by participant name), inline notes editor; speaker name in SpeakersPage becomes a Link

**Backend changes:**

`api/routes_media.py` — `list_media()` gains `sort: str = "created_at_desc"` query param with LEFT JOIN for clip_score; new `DELETE /{media_id}` endpoint with ordered cascade

`api/routes_interactions.py` — new `PATCH /{interaction_id}` with `InteractionUpdate` schema (topic, summary, tone, clip_worthy_score all optional); new `DELETE /{interaction_id}` returning 204

**Frontend changes:**

`api/media.ts` — `list(projectId?, sort?)` updated; `remove(id)` added

`api/interactions.ts` — `update(id, patch)` added; `remove(id)` added

`types/index.ts` — `InteractionUpdate` interface

`pages/LibraryPage.tsx` — status chips with counts + sort dropdown + per-row delete (hover icon → confirm dialog)

`pages/MediaDetailPage.tsx` — InteractionCard gets edit icon (opens EditInteractionModal) + delete icon with confirm; optimistic cache removal on delete

`pages/SpeakerDetailPage.tsx` — new page

`pages/SpeakersPage.tsx` — speaker name becomes `<Link to={/speakers/${id}}>`

`App.tsx` — add `<Route path="speakers/:speakerId" element={<SpeakerDetailPage />} />`

**Implementation order:**

1. `routes_media.py` — sort param + DELETE endpoint
2. `routes_interactions.py` — PATCH + DELETE
3. `api/media.ts` + `api/interactions.ts` — new methods
4. `types/index.ts` — InteractionUpdate
5. `LibraryPage.tsx` — chips + sort + delete
6. `MediaDetailPage.tsx` — interaction edit + delete
7. `SpeakerDetailPage.tsx` (new) + `App.tsx`
8. `SpeakersPage.tsx` — names → Links

**Intentionally deferred:**
- LLM-generated speaker biography (new prompt + pipeline stage → Phase 9)
- Speaker split / unmerge
- Date range filter
- SQLite FTS5
- Dark mode

**Phase 8 complete when:**

```
LibraryPage → "Failed" chip → only failed files shown with count badge
LibraryPage → sort "Clip Score" → ordered by clip_worthy_score DESC
LibraryPage → hover row → trash icon → confirm dialog → file removed from list
MediaDetailPage Interactions → Edit icon → modal → change summary → Save → card updates
MediaDetailPage Interactions → Delete icon → confirm → card removed from list
SpeakersPage → click speaker name → /speakers/:id detail page
Detail page → appearances list with file names → click → MediaDetailPage
Detail page → edit notes → Save → PATCH /api/speakers/:id succeeds
```

**Phase 8 status: COMPLETE**

Implementation summary:

- `backend/app/api/routes_media.py` — `GET /api/media` gains `sort` query param (`created_at_desc/asc`, `duration_desc`, `clip_score_desc` via LEFT JOIN to `media_summaries`); new `DELETE /api/media/{id}` cascades across utterances, interaction_events, media_summaries, speaker_appearances, processing_tasks
- `backend/app/api/routes_interactions.py` — new `PATCH /api/interactions/{id}` with `InteractionUpdate` schema (topic, summary, tone, clip_worthy_score); new `DELETE /api/interactions/{id}` returning 204; `GET /api/interactions` gains `?participant=` LIKE filter and `?limit=` param
- `frontend/src/api/client.ts` — `del()` rewritten to handle 204 No Content (no JSON parse)
- `frontend/src/api/media.ts` — `list()` accepts `sort` param; `remove()` added
- `frontend/src/api/interactions.ts` — `update()`, `remove()`, `listByParticipant()` added
- `frontend/src/api/speakers.ts` — `updateNotes()` added via `PATCH /api/speakers/{id}`
- `frontend/src/types/index.ts` — `Speaker` gains `notes`, `appearance_count`, `total_speaking_time`; `SpeakerAppearance` updated to match actual backend fields (`speaking_time`, `match_confidence`, etc.); `InteractionUpdate` added
- `frontend/src/pages/LibraryPage.tsx` — status filter chips with per-category counts; sort dropdown; per-row trash icon (hover-visible) with `DeleteConfirm` modal; query key includes `sort`
- `frontend/src/pages/MediaDetailPage.tsx` — `InteractionCard` gets edit icon (opens `EditInteractionModal`) and inline delete confirm (two-button, no full modal); optimistic cache update on both edit save and delete
- `frontend/src/pages/SpeakerDetailPage.tsx` — new page at `/speakers/:speakerId`; inline name edit, notes textarea with save/cancel, appearance list with speaking time and match confidence, recent interactions list (up to 50, filtered by participant name via backend)
- `frontend/src/pages/SpeakersPage.tsx` — speaker display name replaced with `<Link to="/speakers/:id">`
- `frontend/src/App.tsx` — `/speakers/:speakerId` route added inside Layout
- Build verified: 336 KB JS, zero TypeScript errors

---

### Phase 9 — LLM Speaker Profiles + Clip Highlights + Project Management

Goal: add three distinct high-value features — AI-generated speaker profiles, a dedicated Highlights page for browsing top clip-worthy content, and project management UI (backend endpoints already existed but had no frontend).

**Scope:**

1. **LLM Speaker Profile generation** — implement the long-stubbed `update_speaker_profile()` method in deepseek and stub providers; new `speaker_profiler` service reads up to 150 utterances, calls LLM, saves structured JSON (bio, communication_style, common_topics) to new `ai_profile` column on speaker; `POST /api/speakers/{id}/generate-profile` endpoint; SpeakerDetailPage shows the result with a "Generate AI Profile" button
2. **Schema migration** — `ai_profile TEXT` column added to `speakers` table; `init_db()` runs a `try/except ALTER TABLE` for existing databases (no alembic needed for single new nullable column)
3. **Highlights page `/highlights`** — new page showing media cards with clip_score >= threshold (slider 0.3–0.9, default 0.6); backend `GET /api/media` gains `clip_score_min` param via LEFT JOIN; card layout with score badge, title, short_summary, tags, clip_worthy_reason
4. **Project management UI** — new Projects section in SettingsPage: list all projects, inline rename, delete with cascade warning, "New Project" button; `api/projects.ts` gains `update()` and `remove()` methods

**Intentionally deferred:**
- Speaker split / unmerge
- Voice-print cross-file speaker matching
- Tauri / Electron packaging
- SQLite FTS5

**Backend changes:**

`models/speaker.py` — add `ai_profile: Mapped[str | None]` column

`database.py` — `try/except ALTER TABLE speakers ADD COLUMN ai_profile TEXT` after `create_all()`

`prompts/update_speaker_profile.md` — new prompt: speaker name/role/stats + sample utterances → JSON `{bio, communication_style, common_topics, notable_traits}`

`services/speaker_profiler.py` — new service: fetch utterances, format, call LLM, Pydantic-validate, write `ai_profile` JSON

`providers/llm/deepseek.py` — implement `update_speaker_profile()` with same `_chat + _parse_json + repair retry` pattern

`providers/llm/stub.py` — implement `update_speaker_profile()` with realistic fake data

`api/routes_speakers.py` — `POST /{id}/generate-profile` returns updated `SpeakerOut`

`api/routes_media.py` — `list_media()` gains `clip_score_min: float | None` param (LEFT JOIN + WHERE clause)

**Frontend changes:**

`types/index.ts` — `Speaker` gains `ai_profile: string | null`

`api/media.ts` — `list()` gains optional `clipScoreMin` param

`api/projects.ts` — `update(id, name)` + `remove(id)` methods

`pages/SpeakerDetailPage.tsx` — Generate AI Profile button + loading state + profile card (bio, style, topics chips)

`pages/HighlightsPage.tsx` — new page

`pages/SettingsPage.tsx` — Projects section at bottom

`components/Layout.tsx` — Highlights nav item (Sparkles icon, below Library)

`App.tsx` — `/highlights` route

**Implementation order:**

1. `models/speaker.py` + `database.py` — ai_profile column + ALTER migration
2. `prompts/update_speaker_profile.md` — prompt
3. `services/speaker_profiler.py` — service
4. `providers/llm/stub.py` + `deepseek.py` — implement update_speaker_profile
5. `api/routes_speakers.py` — generate-profile endpoint
6. `api/routes_media.py` — clip_score_min param
7. `api/projects.ts` — update + remove
8. `types/index.ts` + `api/media.ts` — type updates
9. `pages/SpeakerDetailPage.tsx` — AI profile UI
10. `pages/HighlightsPage.tsx` + `components/Layout.tsx` + `App.tsx`
11. `pages/SettingsPage.tsx` — Projects section

**Phase 9 complete when:**

```
SpeakerDetailPage → "Generate AI Profile" → loading → bio + style + topics displayed
Re-click → regenerates → content refreshes
GET /api/speakers/:id → ai_profile field populated

Highlights page → slider 0.6 → shows media cards with clip_score >= 0.6
Lower slider to 0.3 → more cards appear
Empty state (no high-score files) → correct prompt shown

Settings → Projects section → rename → project name updates
Settings → Projects → delete + confirm → project disappears
Settings → New Project → creates and appears in list
```

**Phase 9 status: COMPLETE**

Implementation summary:

- `backend/app/models/speaker.py` — new `ai_profile: Mapped[str | None]` column (stores JSON: bio, communication_style, common_topics, notable_traits)
- `backend/app/database.py` — `_apply_migrations()` runs `ALTER TABLE speakers ADD COLUMN ai_profile TEXT` with `try/except OperationalError` for idempotency on existing databases
- `backend/app/prompts/update_speaker_profile.md` — new prompt: speaker name/role/stats + up to 150 sample utterances → JSON profile output
- `backend/app/services/speaker_profiler.py` — new service: fetches up to 150 utterances (8k char cap), formats prompt, calls LLM, validates with `SpeakerProfileOutput` Pydantic model, writes JSON to `speaker.ai_profile`
- `backend/app/providers/llm/deepseek.py` — `update_speaker_profile()` implemented with same `_chat + _parse_json + repair retry` pattern as other methods
- `backend/app/providers/llm/stub.py` — `update_speaker_profile()` returns realistic fake profile data
- `backend/app/api/routes_speakers.py` — `POST /api/speakers/{id}/generate-profile` endpoint; `SpeakerOut` gains `ai_profile` field
- `backend/app/api/routes_media.py` — `list_media()` gains `clip_score_min: float | None` param; LEFT JOIN to `media_summaries` and WHERE filter applied when param is set
- `frontend/src/types/index.ts` — `SpeakerProfile` interface; `Speaker` gains `ai_profile: string | null`
- `frontend/src/api/speakers.ts` — `generateProfile(id)` method added
- `frontend/src/api/media.ts` — `list()` gains optional `clipScoreMin` param
- `frontend/src/api/projects.ts` — `remove(id)` method added via `del()`
- `frontend/src/pages/SpeakerDetailPage.tsx` — AI Profile section with "Generate AI Profile" / "Regenerate" button, loading spinner, violet profile card (bio, communication_style italic, common_topics chips, notable_traits)
- `frontend/src/pages/HighlightsPage.tsx` — new page; slider (0.3–0.9, default 0.6) controls `clip_score_min`; card layout with `ScoreBadge`, per-card lazy summary fetch, tags, clip_worthy_reason; empty state prompts
- `frontend/src/pages/SettingsPage.tsx` — `ProjectsSection` component: inline rename (Enter/Escape), two-step delete confirm with cascade warning, New Project inline input; uses `projectsApi.update()` and `projectsApi.remove()`
- `frontend/src/components/Layout.tsx` — Highlights nav item (Sparkles icon, between Library and Search)
- `frontend/src/App.tsx` — `/highlights` route added inside Layout
- Build verified: 345 KB JS, zero TypeScript errors

---

### Phase 10 — Selective Reprocess + Speaker Split + Media Notes

Goal: fill three operational gaps that cause friction in daily use — re-running only the LLM summarization stage without redoing transcription, splitting an incorrectly merged speaker, and attaching personal notes to media files.

**Scope:**

1. **Re-summarize** — `POST /api/media/{id}/re-summarize` resets status to `speaker_matched` and clears existing summaries and interactions, then runs pipeline from summarize stage; Summary tab in MediaDetailPage gains a "Re-summarize" button distinct from full "Reprocess"
2. **Speaker split** — `POST /api/speakers/{id}/split` takes a list of `appearance_ids`, creates a new unnamed speaker, moves those appearances + their utterances (scoped to the relevant media files), updates stats on both speakers, logs a `user_split` entry in `speaker_merge_history`; SpeakerDetailPage gets a "Select to split" toggle mode with checkboxes per appearance row and a split confirm dialog that navigates to the new speaker on success
3. **Media user notes** — new `user_notes TEXT` column on `media_files` (ALTER TABLE migration); `PATCH /api/media/{id}` sets the field; MediaDetailPage shows a notes section at the bottom with auto-save on blur

**Backend changes:**

`models/media.py` — add `user_notes: Mapped[str | None]`

`database.py` — `_apply_migrations()` gains `ALTER TABLE media_files ADD COLUMN user_notes TEXT`

`api/routes_media.py` — `POST /{id}/re-summarize` (reset to speaker_matched, delete old summaries/interactions, queue task); `PATCH /{id}` with `MediaUpdate` schema (user_notes field)

`api/routes_speakers.py` — `POST /{id}/split` with `SplitBody` schema; cascades utterance re-assignment per media file; records split in speaker_merge_history

**Frontend changes:**

`types/index.ts` — `MediaFile` gains `user_notes: string | null`; `SplitResult` interface

`api/media.ts` — `resummarize(id)`; `updateNotes(id, notes)`

`api/speakers.ts` — `split(speakerId, appearanceIds)`

`pages/MediaDetailPage.tsx` — "Re-summarize" button in Summary tab header; Notes section at page bottom (textarea + auto-save on blur)

`pages/SpeakerDetailPage.tsx` — "Select to split" toggle; per-row checkboxes; split confirm dialog; navigate to new speaker on success

**Implementation order:**

1. `models/media.py` + `database.py` — user_notes column + migration
2. `api/routes_media.py` — PATCH user_notes + POST re-summarize
3. `api/routes_speakers.py` — POST split
4. `types/index.ts` + `api/media.ts` + `api/speakers.ts`
5. `pages/MediaDetailPage.tsx` — Re-summarize button + Notes section
6. `pages/SpeakerDetailPage.tsx` — split select mode + dialog

**Intentionally deferred:**
- LLM cross-file speaker matching suggestions (Phase 11)
- SQLite FTS5 / search filters (Phase 12)
- Desktop packaging (Phase 13)

**Remaining phases after 10:**
- Phase 11 — LLM cross-file speaker match suggestions (auto-detect probable duplicates, SpeakersPage "Suggested Merges" panel)
- Phase 12 — Search enhancements + media favorites (FTS5, speaker/date/tag filters, is_favorite field)
- Phase 13 — Desktop packaging (PyInstaller or Tauri evaluation, single-binary distribution)

---

### Phase 12 — Search Enhancements + Media Favorites ✅ COMPLETED

Goal: add media favorites, replace LIKE-based search with SQLite FTS5 for better relevance ranking, and add type/speaker filters to SearchPage.

#### 12.1 Media Favorites

`models/media.py` — `is_favorite: Mapped[int]` column

`database.py` — `ALTER TABLE media_files ADD COLUMN is_favorite INTEGER DEFAULT 0` migration

`api/routes_media.py` — `MediaUpdate` gains `is_favorite`; `GET /api/media` gains `is_favorite` filter param

`types/index.ts` — `MediaFile` gains `is_favorite: number`

`api/media.ts` — `list()` gains `isFavorite?`; `toggleFavorite(id, value)`

`pages/LibraryPage.tsx` — heart icon per row (optimistic toggle); Favorites chip alongside status chips

#### 12.2 FTS5 Search Index

Migration: `CREATE VIRTUAL TABLE IF NOT EXISTS search_fts USING fts5(content, source_type UNINDEXED, source_id UNINDEXED, media_id UNINDEXED, tokenize='unicode61')`

`services/search_service.py` — `rebuild_index_for_media(db, media_id)`: clears + re-inserts utterances, summary, and interactions for one file; `search()` tries FTS5 `MATCH` + `bm25()` ranking first, falls back to LIKE on error

`workers/pipeline.py` — call `rebuild_index_for_media` after `completed` stage

`api/routes_search.py` — `GET /api/search` gains `type` and `speaker_id` params; `POST /api/search/reindex` background task for full rebuild

#### 12.3 SearchPage Filters

Type chips (client-side filter): All | Transcript | Media | Speaker | Interaction — each shows count badge

Speaker dropdown (backend): appears when Transcript chip selected; passes `speaker_id` to search endpoint

`api/search.ts` — `search()` gains `type?` and `speakerId?` params

#### 12.4 Implementation order

1. `models/media.py` + `database.py` — is_favorite + FTS5 migration
2. `api/routes_media.py` — is_favorite in MediaUpdate + GET filter
3. `services/search_service.py` — rebuild_index_for_media + FTS5 search + speaker_id filter
4. `workers/pipeline.py` — rebuild after completed
5. `api/routes_search.py` — type/speaker_id params + reindex endpoint
6. `types/index.ts` + `api/media.ts` + `api/search.ts`
7. `pages/LibraryPage.tsx` — heart icon + Favorites chip
8. `pages/SearchPage.tsx` — type chips + speaker dropdown

#### 12.5 Intentionally deferred

- Search result pagination
- Date range filter
- FTS5 incremental triggers (on-demand reindex sufficient)

**Phase 12 complete when:**

```
LibraryPage → heart icon → toggle → persisted; Favorites chip → only favorited files
POST /api/search/reindex → FTS5 table populated
GET /api/search?q=队友 → results ranked by bm25, not just first-match order
SearchPage → Transcript chip → only transcript results shown
SearchPage → speaker dropdown → only that speaker's utterances
```

---

### Phase 11 — LLM Cross-file Speaker Match Suggestions

Goal: detect probable duplicate speakers across different media files and present them as merge suggestions on the Speakers page. Users can accept (triggers merge) or reject (never shown again) each suggestion. Analysis is user-triggered and backed by LLM profile comparison.

---

#### 11.1 Problem framing

The current speaker matcher creates new global speaker records per file. After many files, the archive accumulates duplicates — the same real person recorded as "未知说话人 B" in week 1 and "未知说话人 F" in week 3. The system should detect these and let the user resolve them.

Voice-embedding comparison requires GPU models. Phase 11 uses LLM profile similarity as the comparison method, which works without audio hardware and leverages the AI profiles already generated in Phase 9.

---

#### 11.2 New database table

```sql
CREATE TABLE IF NOT EXISTS speaker_match_suggestions (
    suggestion_id  TEXT PRIMARY KEY,
    project_id     TEXT,
    speaker_a_id   TEXT,
    speaker_b_id   TEXT,
    confidence     REAL,
    reason         TEXT,
    status         TEXT DEFAULT 'pending',
    created_at     TEXT,
    updated_at     TEXT
);
```

Added as `SpeakerMatchSuggestion` ORM class in `models/speaker.py`. Migration uses `CREATE TABLE IF NOT EXISTS` in `_apply_migrations()` — idempotent without try/except.

---

#### 11.3 Backend — LLM provider method

`providers/llm/base.py` — add abstract `suggest_speaker_match(payload: dict) -> dict`

`prompts/suggest_speaker_match.md` — input: two speaker summaries (name, role, stats, bio, communication_style, common_topics, notable_traits); output JSON: `{"is_match": bool, "confidence": 0.0–1.0, "reason": "one sentence"}`. Default to not matching.

`providers/llm/deepseek.py` — implement with same `_chat + _parse_json + repair retry` pattern

`providers/llm/stub.py` — alternates is_match=True/False based on pair index for varied test output

---

#### 11.4 Backend — analysis service

`services/speaker_match_suggester.py` — `generate_suggestions(db, project_id, llm, max_pairs=15) -> int`

Candidate filtering before LLM call:
1. Load all speakers in project
2. Load existing suggestion pairs (any status) → `seen_pairs: set[frozenset]`
3. Build `media_ids_by_speaker` from `speaker_appearances`
4. For each pair (a, b):
   - Skip if pair already in `seen_pairs`
   - Skip if both `user_named == 1` (already named differently by user)
   - Skip if they share any `media_id` (they co-appear in same file → handled by split, not merge)
5. Sort candidates: pairs where both have AI profiles first; cap at `max_pairs`
6. For each pair: call LLM, create suggestion if `is_match=True` and `confidence >= 0.5`

---

#### 11.5 Backend — API routes

New file `api/routes_speaker_suggestions.py`:

```
GET  /api/speaker-suggestions?project_id=   → list[SuggestionOut] (pending only)
POST /api/speaker-suggestions/generate      → BackgroundTask, returns {task_id}
POST /api/speaker-suggestions/{id}/accept   → merge b into a, mark accepted
POST /api/speaker-suggestions/{id}/reject   → mark rejected
```

`SuggestionOut` includes full `SpeakerOut` for both `speaker_a` and `speaker_b`.

`accept`: reuses existing merge DB operations (same as `POST /api/speakers/merge`); target = higher `appearance_count`, or the `user_named=1` speaker.

`generate`: creates `ProcessingTask` with `task_type="suggest_speaker_matches"`, runs `generate_suggestions` in background.

Register router in `main.py`.

---

#### 11.6 Frontend — types + API client

`types/index.ts` — `SpeakerMatchSuggestion` interface: `{suggestion_id, speaker_a: Speaker, speaker_b: Speaker, confidence, reason, status, created_at}`

`api/speakerSuggestions.ts` — new file: `list(projectId?)`, `generate(projectId)`, `accept(id)`, `reject(id)`

---

#### 11.7 Frontend — Suggested Merges panel on SpeakersPage

Collapsible panel above the speaker table:
- "Run Analysis" button → `generate()` mutation → invalidates tasks query
- Per-suggestion card: two speaker chips (name, appearances, speaking time), confidence badge (green ≥0.8 / amber ≥0.65 / gray), reason text, Accept/Reject buttons
- Accept: merge mutation → optimistic removal → invalidate speakers list
- Reject: optimistic removal from list
- Empty state: "No suggestions. Click 'Run Analysis' to scan for probable duplicates."
- Panel auto-collapsed when no suggestions and no project selected

---

#### 11.8 Implementation order

1. `models/speaker.py` — `SpeakerMatchSuggestion` ORM class
2. `database.py` — `CREATE TABLE IF NOT EXISTS` migration
3. `providers/llm/base.py` — abstract method
4. `prompts/suggest_speaker_match.md`
5. `providers/llm/stub.py` + `deepseek.py`
6. `services/speaker_match_suggester.py`
7. `api/routes_speaker_suggestions.py` + register in `main.py`
8. `types/index.ts` + `api/speakerSuggestions.ts`
9. `pages/SpeakersPage.tsx` — Suggested Merges panel

---

#### 11.9 Intentionally deferred

- Voice-embedding similarity (requires ML models)
- Auto-running analysis after every pipeline completion
- Batch accept all
- Cross-project speaker matching

---

**Phase 11 complete when:**

```
SpeakersPage → "Run Analysis" (project selected) → task created
GET /api/speaker-suggestions → returns pending suggestions with full speaker data
Suggestion card → "Accept Merge" → speakers merged → table updates
Suggestion card → "Reject" → card gone, skipped on next analysis run
```

**Phase 11 status: COMPLETE**

Implementation summary:

- `backend/app/models/speaker.py` — `SpeakerMatchSuggestion` ORM class (suggestion_id, project_id, speaker_a_id, speaker_b_id, confidence, reason, status, created_at, updated_at)
- `backend/app/database.py` — `CREATE TABLE IF NOT EXISTS speaker_match_suggestions` migration (idempotent)
- `backend/app/providers/llm/base.py` — abstract `suggest_speaker_match(payload) -> dict`
- `backend/app/prompts/suggest_speaker_match.md` — prompt comparing two speaker summaries; output: `{is_match, confidence, reason}`; defaults to not matching
- `backend/app/providers/llm/deepseek.py` + `stub.py` — `suggest_speaker_match()` implemented; stub uses topic overlap as heuristic
- `backend/app/services/speaker_match_suggester.py` — candidate filter logic (skips co-appearing speakers, both-user-named pairs, already-seen pairs); LLM call loop (max 15 pairs); stores suggestions with confidence ≥ 0.5
- `backend/app/api/routes_speaker_suggestions.py` — `GET /api/speaker-suggestions`, `POST /generate` (BackgroundTask + ProcessingTask), `POST /{id}/accept` (merge + SpeakerMergeHistory record), `POST /{id}/reject`; registered in `main.py`
- `frontend/src/types/index.ts` — `SpeakerMatchSuggestion` interface
- `frontend/src/api/speakerSuggestions.ts` — `list()`, `generate()`, `accept()`, `reject()`
- `frontend/src/api/speakers.ts` — `list()` gains optional `projectId` param
- `frontend/src/pages/SpeakersPage.tsx` — project selector added; `SuggestedMergesPanel` component (collapsible, Run Analysis button, confidence badge green/amber/gray, per-card Accept confirm + Reject); `SpeakerChip` subcomponent
- `frontend/src/pages/MediaDetailPage.tsx` — speakers `queryFn` wrapped in arrow fn to fix TanStack Query v5 type inference
- Build verified: 354 KB JS, zero TypeScript errors

**Phase 10 complete when:**

```
MediaDetailPage Summary tab → "Re-summarize" button → spinner → summary refreshes
GET /api/media/:id → status cycles through speaker_matched → summarized → completed
MediaDetailPage bottom → Notes textarea → type text → blur → auto-saved
GET /api/media/:id → user_notes field has value

SpeakerDetailPage → "Select to split" → checkboxes appear on appearance rows
Select 1+ rows → "Split N appearances" button appears
Confirm → new speaker created → navigated to new speaker detail page
Original speaker appearance_count decremented correctly
```

**Phase 10 status: COMPLETE**

Implementation summary:

- `backend/app/models/media.py` — new `user_notes: Mapped[str | None]` Text column
- `backend/app/database.py` — `_apply_migrations()` gains `ALTER TABLE media_files ADD COLUMN user_notes TEXT` (idempotent, try/except OperationalError)
- `backend/app/api/routes_media.py` — `PATCH /api/media/{id}` with `MediaUpdate` schema (user_notes); `POST /api/media/{id}/re-summarize` checks eligible status set, deletes existing MediaSummary + InteractionEvent rows, resets status to `speaker_matched`, queues pipeline task
- `backend/app/api/routes_speakers.py` — `POST /api/speakers/{id}/split` with `SplitBody` schema; creates new unnamed Speaker, re-assigns utterances per media_id, moves appearances, updates both speakers' stats, records `user_split` entry in `speaker_merge_history`; returns `{split, new_speaker, original_speaker}`
- `frontend/src/types/index.ts` — `MediaFile` gains `user_notes: string | null`; `SplitResult` interface added
- `frontend/src/api/media.ts` — `resummarize(id)` and `updateNotes(id, notes)` methods added
- `frontend/src/api/speakers.ts` — `split(speakerId, appearanceIds)` method added; `merge()` endpoint corrected to `POST /api/speakers/merge` with proper body schema
- `frontend/src/pages/MediaDetailPage.tsx` — "Re-summarize" button in header (disabled unless status is eligible); Notes textarea at page bottom with auto-save on blur via `updateNotesMut`; notes state initialized from `media.user_notes` on first load
- `frontend/src/pages/SpeakerDetailPage.tsx` — "Select to split" toggle enables per-row checkboxes in appearances list; selected rows highlighted; "Split selected (N)" button → confirm/cancel inline → `splitMut` → navigate to new speaker on success; only shown when appearance count > 1
- Build verified: zero TypeScript errors

---

### Evaluation Session — UX Fixes & Performance (post-Phase 12)

Real-world local evaluation revealed several bugs and UX gaps. All fixes below are implemented and committed.

---

#### E.1 Critical bugs fixed

**SPA routing 404 on refresh**

`StaticFiles(html=True)` mounted at `/` does not fall back to `index.html` for client-side routes like `/library`. Refreshing the page or navigating directly to any sub-route returned 404.

Fix: replaced the root `StaticFiles` mount with:
- `app.mount("/assets", StaticFiles(...))` — serves content-hashed assets only
- `@app.get("/{full_path:path}", response_model=None)` catch-all — returns `index.html` for every non-API, non-asset path

**CSS lost after rebuild (browser cache)**

Vite generates content-hashed filenames on each build. If the browser cached an old `index.html` referencing `index-OldHash.css`, the CSS 404'd after every rebuild.

Fix: `index.html` is now served with `Cache-Control: no-cache, no-store, must-revalidate`. Content-hashed assets under `/assets/` can still be cached indefinitely.

**FastAPI startup crash**

`@app.get("/{full_path:path}")` with a `FileResponse | JSONResponse` return type annotation caused a `FastAPIError` at startup (FastAPI tried to build a Pydantic response model from a union of response types).

Fix: added `response_model=None` to the decorator; removed the return type annotation.

---

#### E.2 UX improvements

**Language toggle not visible**

The language toggle button was placed at the very bottom of the sidebar using a `flex-col` layout. It was invisible because it was clipped or too subtle.

Fix: moved to the sidebar header bar next to the "Stream Archive" title as a small violet rounded-pill badge showing `EN` / `中`. Always visible regardless of window height.

**Native folder picker**

Users had to manually paste absolute directory paths. Added a native OS folder-picker button next to the path input on LibraryPage and SetupPage.

Implementation:
- `backend/app/api/routes_util.py` — `GET /api/util/pick-folder`; uses `osascript` on macOS (async subprocess, activates Finder to bring dialog to front), `tkinter` on Linux/Windows (run in thread pool executor)
- `frontend/src/api/util.ts` — `utilApi.pickFolder()`
- Both LibraryPage and SetupPage: path input has an inline "Browse" button; error message shown if picker fails

**Auto-select project**

If only one project exists, LibraryPage now auto-selects it on load (via `useEffect` watching `projects`). This prevents the scan button from being unexpectedly disabled.

**Scan button disabled hint**

The scan button's `title` attribute now explains why it is disabled: "请先选择一个项目" or "请先选择文件夹".

---

#### E.3 Scan progress streaming

The original scan returned only a final count after all processing was done. For large directories (especially external drives) users had no feedback.

New implementation:

- `POST /api/media/scan/stream` — SSE endpoint using `StreamingResponse` with an async generator
- `scanner.py` — new `scan_directory_stream()` async generator: runs `os.walk` in `run_in_executor` (non-blocking), then processes each file with SHA256 in `run_in_executor`, yielding `{type: "total"|"progress"|"done"|"error"}` events
- LibraryPage — replaced `mediaApi.scan()` call with a streaming `fetch()` + `ReadableStream` reader; used `flushSync` from `react-dom` to force per-event re-renders (React 18 batches async state updates without it)
- Progress bar: pulsing indeterminate while discovering files (`total === 0`), real percentage + filename once total is known

---

#### E.4 Scan performance — file fingerprint

**Problem**: the original `_sha256()` read every file in full to compute a deduplication hash. For a 597-file, 681 GB test directory on an external USB SSD:
- Full SHA256 per file: ~10 seconds per GB → would take **hours**
- The T9 drive confirmed: even a 37 GB file reads in ~7 ms at 64 KB

**Fix**: replaced `_sha256` with `_file_fingerprint`:

```python
def _file_fingerprint(path: Path) -> str:
    stat = path.stat()
    h = hashlib.sha256()
    h.update(f"{stat.st_size}:{int(stat.st_mtime * 1000)}:".encode())
    with open(path, "rb") as f:
        h.update(f.read(65536))  # first 64 KB only
    return h.hexdigest()
```

Uses `file_size + mtime_ms + first_64KB` — three independent signals. For media files this is effectively collision-free. Moved file detection still works (mtime and size are preserved on move).

**Benchmarks on `/Volumes/T9/视频` (Samsung T9 USB 3.2 SSD):**

| Method | Per file | 597 files total |
|--------|----------|-----------------|
| Full SHA256 (old) | ~10 s/GB | Hours |
| Fast fingerprint (new) | ~7 ms | ~4 seconds |

---

#### E.5 Real-world directory analysis (test dataset)

Directory: `/Volumes/T9/视频` — used as the primary test dataset.

| Metric | Value |
|--------|-------|
| Total files | 597 |
| Total size | 681 GB |
| Average file size | 1.14 GB |
| Format | All MP4 / MOV |
| Files > 10 GB | 14 |
| Files 5–10 GB | 26 |
| Files 1–5 GB | 106 |
| Files 100 MB–1 GB | 183 |
| Files < 100 MB | 268 |

Scan time with fast fingerprint: ~4–5 seconds.

AI pipeline estimate (if all files processed):
- Transcription at 5× realtime, average video 30 min → ~60 hours total
- Conclusion: pipeline must be used selectively, not bulk-processed in one session

---

#### E.6 Known issues / deferred work

| Issue | Status |
|-------|--------|
| Pipeline concurrency: currently 1 file at a time | Deferred — next priority |
| Selective processing UI (checkbox per file) | Deferred |
| `faster-whisper` end-to-end test on real audio | Not yet done — no short test file available |
| DeepSeek API end-to-end test on real transcript | Not yet done |
| Language toggle persistence after hard-refresh | Working (localStorage) |
| Windows/Linux folder picker (tkinter) | Code implemented, untested |

---

## 23. Coding Agent Instructions

When implementing this project, follow these rules:

1. Build the backend in modular services.
2. Do not mix UI code with media processing logic.
3. Keep provider abstractions for LLM, ASR, and diarization.
4. Store raw transcript separately from normalized transcript.
5. Preserve user-defined speaker names and notes.
6. Never overwrite user speaker edits automatically.
7. Every AI-generated summary or interaction should be traceable to transcript evidence.
8. Every long-running task should have status and progress.
9. The pipeline should be resumable.
10. The app should work locally without cloud database dependencies.
11. Keep external API keys in local config or environment variables.
12. Do not commit real API keys.
13. Use JSON schema validation for LLM outputs.
14. Keep the MVP simple before adding desktop packaging.
15. Prefer clear API contracts and database migrations.
16. Do not assume DeepSeek will always be the only LLM provider.
17. Do not assume faster-whisper will always be the only ASR provider.
18. Design speaker identity management as user-correctable.
19. Speaker matching should produce confidence and suggestions, not absolute claims.
20. All generated metadata should be editable or regenerable.

---

## 24. Initial Environment Variables

Example `.env`:

```env
APP_ENV=development
APP_DATA_DIR=./data
DATABASE_URL=sqlite:///./data/archive.db

LLM_PROVIDER=deepseek
DEEPSEEK_API_KEY=your_api_key_here
DEEPSEEK_MODEL=deepseek-chat

ASR_PROVIDER=local_faster_whisper
ASR_MODEL=small
DEFAULT_LANGUAGE=auto

MEDIA_ROOT=./media
CACHE_AUDIO=true
```

---

## 25. Prompt Design Requirements

Prompts should ask for strict JSON output.

The system should validate model output before writing to database.

If JSON parsing fails:

1. Retry with a repair prompt.
2. If repair fails, mark task as failed.
3. Store raw model output for debugging.
4. Do not silently write malformed data.

---

### 25.1 Media Summary Prompt Output

Required JSON keys:

```json
{
  "title": "string",
  "archive_title": "string",
  "short_summary": "string",
  "detailed_summary": "string",
  "tags": ["string"],
  "topics": ["string"],
  "clip_worthy_score": 0.0,
  "clip_worthy_reason": "string"
}
```

Rules:

- Use user-defined speaker names when available.
- Use speaker IDs only when no display name exists.
- Do not invent real-world identities.
- Summaries must be based on transcript evidence.
- If transcript quality is poor, mention uncertainty.

---

### 25.2 Interaction Extraction Prompt Output

Required JSON keys:

```json
{
  "interactions": [
    {
      "start_time": 0.0,
      "end_time": 0.0,
      "participants": ["speaker_id"],
      "interaction_type": "string",
      "topic": "string",
      "tone": "string",
      "summary": "string",
      "evidence_utterance_ids": ["utterance_id"],
      "clip_worthy_score": 0.0
    }
  ]
}
```

Rules:

- Every interaction must include evidence utterance IDs.
- Do not create interaction events without transcript evidence.
- Prefer fewer high-quality interaction events over many weak events.
- `participants` must use known speaker IDs.
- `interaction_type` should use the controlled vocabulary when possible.

---

### 25.3 Speaker Profile Update Prompt Output

Required JSON keys:

```json
{
  "speaker_id": "string",
  "profile_note_suggestion": "string",
  "common_topics": ["string"],
  "common_interaction_types": ["string"],
  "confidence": 0.0
}
```

Rules:

- Do not overwrite user-written notes automatically.
- New profile notes should be treated as suggestions.
- User confirmation may be required for important profile changes.

---

## 26. Speaker Naming and Identity Management

This is a core product feature.

System-generated speaker labels such as:

```text
Speaker_00
Speaker_01
spk_0007
未知说话人 A
```

are not useful enough for real users.

The WebUI must allow users to assign readable names:

```text
spk_0001 -> 主播本人
spk_0007 -> Bruce
spk_0012 -> 老王
spk_0015 -> 常见队友A
spk_0020 -> 路人队友
```

Speaker profile should support:

```json
{
  "speaker_id": "spk_0007",
  "display_name": "Bruce",
  "role": "frequent_teammate",
  "aliases": ["Speaker_02", "未知队友A", "NightFox"],
  "is_host": false,
  "user_named": true,
  "confirmed_by_user": true,
  "notes": "经常和主播一起打游戏，喜欢吐槽主播操作。"
}
```

All UI pages and generated summaries should prefer `display_name` over raw speaker IDs.

Good summary example:

```text
Bruce 在这段素材中多次调侃主播的操作。
```

Bad summary example:

```text
Speaker_02 在这段素材中多次调侃 Speaker_00。
```

The speaker naming system should support:

- Rename speaker
- Set speaker role
- Mark as host
- Add alias
- Add notes
- Merge duplicate speakers
- Unmerge speakers when possible
- View appearances
- View interactions

---

## 27. Important Product Principle

This project should be built as:

```text
AI-assisted media archive
```

not as:

```text
fully automatic identity recognition system
```

The AI should organize, suggest, summarize, and extract evidence-backed metadata.

The user should remain in control of:

- Speaker names
- Speaker roles
- Speaker merges
- Important profile notes
- Final interpretation of identities

---

## 28. Final MVP Success Criteria

The MVP is successful if the following workflow works end-to-end:

1. User selects a folder with media files.
2. System scans files.
3. System extracts audio.
4. System transcribes audio.
5. System assigns local speaker labels.
6. System creates global speaker records.
7. User can rename speakers.
8. System generates summaries, tags, and titles.
9. System extracts interaction events with transcript evidence.
10. User can search by speaker, keyword, tag, or interaction.
11. User can open a media detail page and view transcript plus summary.
12. User can export transcript or project data.

If this works, the core product is valid even before desktop packaging or visual analysis is added.