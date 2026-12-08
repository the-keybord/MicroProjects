# MicroProjects

This repository hosts completely independent micro-projects, each stored on its own **orphan branch** (zero shared Git history between projects or with `main`).

The `main` branch intentionally contains only repository-level documentation and rules—no application code.

## Project Branches

| Branch | Description |
| :--- | :--- |
| [`bankingSim`](../../tree/bankingSim) | Banking simulator micro-project (initial concept pending) |
| [`BibliotecaDiscurs`](../../tree/BibliotecaDiscurs) | Speech notes, cheat sheet, presentation prompts, and Hasdeu event context |
| [`feedbackCourses`](../../tree/feedbackCourses) | Monthly course feedback reports & swipeable photo galleries for parents with password-protected admin (`feedco_*`) |
| [`RFcolor`](../../tree/RFcolor) | Alliance Roster web/PHP app with PocketBase (`RFALL_*`) |
| [`Scans`](../../tree/Scans) | Scanned document PDFs, transcriptions, and Russian translations (`page_001`–`page_048`) |
| [`shoptak`](../../tree/shoptak) | Minimal product gallery, 3D assets, and PocketBase admin panel |
| [`spotify-albums`](../../tree/spotify-albums) | Spotify album metadata, cover art grid, and Python builder/server |
| [`Stenograma`](../../tree/Stenograma) | Meeting audio recordings, transcripts, speaker notes, and PHP wiki viewer |
| [`sumospik`](../../tree/sumospik) | SumoSpik sumobot scoring & tournament engine with PocketBase (`sumospik_*`) |

## Working with Orphan Branches

### Switch to a project branch

```bash
git switch RFcolor
```

Return to the repository index branch:

```bash
git switch main
```

### Work on all projects side-by-side (`git worktree`)

Because each project is an orphan branch and its folder name is ignored on `main`, you can mount every orphan branch directly as a subfolder inside `MicroProjects/`:

```bash
# Mount individual project branches as subfolders inside MicroProjects/
git worktree add bankingSim bankingSim
git worktree add RFcolor RFcolor
git worktree add sumospik sumospik

# List active worktrees
git worktree list

# Unmount a worktree folder when no longer needed
git worktree remove RFcolor
```

Inside any mounted folder (e.g., `cd RFcolor`), normal Git commands (`git status`, `git commit`, `git push`) operate exclusively on that project's orphan branch.

### Clone a single project only

```bash
git clone --single-branch --branch RFcolor https://github.com/the-keybord/MicroProjects.git RFcolor
```

### Create a new micro-project orphan branch

```bash
git switch --orphan my-new-project
# Add your project files at the branch root (plus a .gitignore)
git add .
git commit -m "Initial commit: my-new-project standalone orphan branch"
git push -u origin my-new-project
```
