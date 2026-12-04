---
trigger: always_on
description: Enforce strict separation, isolation, and independence of all micro-projects in the repository. Never combine or bind them together.
---

# Strict Micro-Projects Separation & Isolation Rule

This repository (`MicroProjects`) hosts completely separate, standalone micro-projects, each isolated on its own **orphan Git branch**. Every agent working in this repository MUST follow these rules without exception:

## 1. Keep `main` Documentation-Only / Never Combine Projects
- **NEVER** create an `index.html`, root portal, navigation hub, dashboard, or combining router on `main`.
- The `main` branch must only contain `.gitignore`, `.agents/`, and repository-level documentation (`README.md`, `AGENTS.md`).
- Never bind, aggregate, merge, or bundle orphan project branches into `main` or into each other.

## 2. Complete Orphan-Branch Autonomy & Self-Containment
- Each micro-project (e.g., `RFcolor`, `sumospik`, `shoptak`, `Stenograma`, `Scans`, `spotify-albums`, `BibliotecaDiscurs`) lives on its own orphan branch with its files at the branch root.
- Each micro-project branch must be entirely self-contained (including its own `.gitignore`, `README.md`, and application assets).
- **NEVER** merge, cherry-pick across unrelated project branches, or share dependencies/assets across project boundaries.

## 3. Dedicated Local Deployment & Execution
- When serving or deploying a micro-project locally, **ALWAYS** check out that project's orphan branch (or use `git worktree add ../MicroProjects-<branch> <branch>`) and serve from that branch's root:
  - Correct: `python -m http.server 8080` or `php -S localhost:8080` inside the project branch / worktree.
  - **FORBIDDEN**: Serving multiple micro-projects together under one root server.

## 4. Strict Backend & Multi-Tenant Isolation
- Each micro-project interacts exclusively with its own assigned PocketBase collections using its unique prefix (e.g., `sumospik_` for SumoSpik, `RFALL_` for Alliance Roster).
- Each project uses its own dedicated service user account (`sumospik@zece.info`, `rfall@zece.info`), tokens, and least-privilege API rules.
- Projects must never read, write, or query collections belonging to another project.
