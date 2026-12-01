# Stenograma — Repository Agent Guidelines

For every meeting recording dropped into this repository, follow the full workflow defined in [.agents/rules/stenograma-rules.md](.agents/rules/stenograma-rules.md):

1. **By Date & File Naming**: Keep recordings and generated notes organized under `meetings/YYYY-MM-DD/`, naming each meeting's Markdown file `meeting_TAK_YYYY-MM-DD.md` (e.g., `meeting_TAK_2026-12-01.md`).
2. **Romanian Markdown Output**: Generate a clean, well-structured `.md` file in **Romanian** (with diacritics) for each meeting.
3. **Divided by Speaker Names**: Clearly attribute every part of the discussion to the speaker's name. Check `speakers.md` for known participants.
4. **Ask When Unsure About Speakers**: Never guess a speaker's name. Label unknown voices as `Vorbitor 1`, `Vorbitor 2`, etc., and ask the user to identify them (with timestamps and brief context/quotes), then update the `.md` file and `speakers.md` once confirmed.
5. **Tasks Table at the End**: Always end every meeting `.md` file with a `## Sarcini și Termene Limită` table (`Persoană | Sarcină (Ce trebuie finalizat) | Termen limită`) grouped by person, using `Nespecificat` when no deadline exists.
