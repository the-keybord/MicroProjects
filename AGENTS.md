# MicroProjects Repository Guidelines

## Strict Micro-Projects Separation & Orphan-Branch Isolation

Every micro-project in this repository is completely autonomous, standalone, and strictly isolated on its own **orphan Git branch**.

### Core Rules:
1. **Keep `main` Documentation-Only**:
   - `main` holds only repository-level documentation and configuration (`README.md`, `AGENTS.md`, `.agents/`, `.gitignore`).
   - Do NOT commit application code or create a combined `index.html`, hub, launcher, or portal on `main`.
2. **Orphan-Branch Independence**:
   - Every micro-project (e.g., `RFcolor`, `sumospik`, `shoptak`, `Stenograma`, `Scans`, `spotify-albums`, `BibliotecaDiscurs`) lives on its own orphan branch with its files directly at the branch root.
   - Never merge orphan branches into `main` or into each other.
   - Zero cross-project dependencies, asset sharing, or imports across branches.
3. **Standalone Serving / Deployment**:
   - When serving locally or deploying, always check out the target project branch (or its dedicated `git worktree`) and serve directly from its root (e.g., `python -m http.server 8080` or `php -S localhost:8080`).
4. **Isolated Multi-Tenant Backends**:
   - Each project has its own dedicated PocketBase prefix (`sumospik_*`, `RFALL_*`, etc.), service account (`sumospik@zece.info`, `rfall@zece.info`), and least-privilege collection rules.
