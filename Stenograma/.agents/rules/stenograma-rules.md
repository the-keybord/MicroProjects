---
trigger: always_on
description: Rules for transcribing and structuring meeting recordings in Romanian, attributing speakers, clarifying unknown speakers, and generating a task table with deadlines.
---

# Stenograma — Agent Rules for Meeting Recordings

This repository stores meeting recordings organized by date and their corresponding structured Romanian meeting notes (`.md`). Follow these rules strictly for every meeting recording dropped into this workspace.

## 1. Repository & File Organization

- Recordings are organized by date under `meetings/YYYY-MM-DD/` (e.g., `meetings/2026-12-01/recording.m4a`).
- If the user drops a recording at the root or in another dated folder, process it cleanly and place the generated Markdown file alongside the recording (or move/organize into `meetings/YYYY-MM-DD/` if the user prefers).
- Naming convention for generated Markdown files:
  - Standard format: `meetings/YYYY-MM-DD/meeting_TAK_YYYY-MM-DD.md` (e.g., `meetings/2026-12-01/meeting_TAK_2026-12-01.md`)
  - Multiple meetings on the same date: `meetings/YYYY-MM-DD/meeting_TAK_YYYY-MM-DD_<titlu-scurt>.md` (or `_2`, `_3`)

## 2. Language & Content Quality

- **Language**: Write the entire Markdown output in clear, natural **Romanian** (`Română`), using proper Romanian diacritics (`ă, â, î, ș, ț`).
- **Clarity**: Produce clean, structured meeting content — remove verbal filler (`ăăă`, false starts, repetitions) while faithfully preserving all factual details, decisions, arguments, numbers, names, and context.
- **Structure**:
  1. Title & Metadata (`Data`, `Participanți`, `Înregistrare`, `Subiecte principale` / brief executive summary).
  2. **Conținutul ședinței** — clear chronological breakdown of the meeting, divided clearly by **speaker name** (with timestamps `[MM:SS]` where helpful, and optional topic subheadings for long meetings).
  3. **Decizii luate** (optional concise bullet list if key decisions were made).
  4. **Sarcini și Termene Limită** — mandatory table at the very end of the file.

## 3. Speaker Attribution & Asking About Unknown Names

- **Divide all meeting content clearly by speaker name** (e.g., `**[Nume Vorbitor]** ([MM:SS]): ...` or dedicated speaker blocks).
- Check `speakers.md` in the repository root for known participants, roles, and aliases before asking.
- **NEVER guess or invent a speaker's name.**
- Whenever you are uncertain who is speaking:
  1. Assign a consistent temporary label (`Vorbitor 1`, `Vorbitor 2`, etc.) throughout the draft `.md` file (including in the tasks table if they have tasks).
  2. **Explicitly ask the user** to identify each unknown speaker, giving concise clues for every unknown voice so the user can easily recognize them:
     - Timestamps where they speak (e.g., `[00:35]`, `[04:12]`)
     - A brief quote or summary of what they said / topic they brought up
     - Any context clues from the audio (e.g., role mentioned)
  3. Once the user provides the names, immediately update the generated `.md` file to replace all `Vorbitor N` labels with the confirmed names (in metadata, body, and tasks table), and add new recurring participants to `speakers.md`.

## 4. Mandatory Tasks Table (End of File)

Every meeting `.md` file **MUST** end with a Markdown table of tasks grouped/sorted by person, detailing what needs to be completed and the deadline if mentioned:

```markdown
## Sarcini și Termene Limită

| Persoană | Sarcină (Ce trebuie finalizat) | Termen limită |
| :--- | :--- | :--- |
| Nume Persoană 1 | Descriere clară și acționabilă a sarcinii | DD.MM.YYYY |
| Nume Persoană 1 | A doua sarcină pentru aceeași persoană | Nespecificat |
| Nume Persoană 2 | Descriere clară și acționabilă a sarcinii | Până vineri, 04.12.2026 |
```

Rules for the tasks table:
- Group/sort rows by **Persoană** so each person's responsibilities are easy to scan.
- Make each task concrete and self-contained ("what should be completed").
- Fill **Termen limită** with the exact date or relative timeframe mentioned in the meeting (resolved to an exact date when the meeting date makes it unambiguous); write `Nespecificat` if no deadline was mentioned.
- If a task belongs to an unidentified speaker, use `Vorbitor N (de confirmat)` until the user confirms the name.
- If no tasks were assigned during the meeting, still keep the section and state: `*Nu au fost stabilite sarcini specifice în această ședință.*`

## 5. Standard Meeting Markdown Template

```markdown
# Stenogramă Ședință — DD.MM.YYYY

- **Data:** DD.MM.YYYY
- **Participanți:** Nume 1, Nume 2
- **Înregistrare:** `[nume-fisier]`

## Rezumat pe scurt
- Punct cheie 1
- Punct cheie 2

## Conținutul ședinței

### [Subiect / Secțiune — opțional pentru ședințe lungi]

**[Nume 1]** *(00:00)*:
Conținut clar, structurat al intervenției...

**[Nume 2]** *(01:15)*:
Răspunsul și punctele discutate...

## Sarcini și Termene Limită

| Persoană | Sarcină (Ce trebuie finalizat) | Termen limită |
| :--- | :--- | :--- |
| Nume 1 | Descrierea sarcinii | DD.MM.YYYY |
| Nume 2 | Descrierea sarcinii | Nespecificat |
```
