# feedbackCourses (`feedco_*`)

A standalone micro-project for sharing monthly course progress reports and swipeable photo galleries with parents—paired with a password-protected Admin Console for instructors.

## Features

### 1. Private Parent View (`index.html?g=<random_token>`)
- **Privacy by random link**: Each course group has its own cryptographically random 16-character share token (`?g=...`). Visiting the root URL without a valid token displays a private notice without exposing other groups.
- **Opens on the latest month automatically**: Reports are sorted chronologically so parents immediately see the most recently added month.
- **Top Month Navigation Arrows**: Sticky header with `◀` / `▶` arrows, quick month dropdown, and keyboard arrow support.
- **Big Monthly Narrative & Highlights**: Spacious summary of what the kids built and learned each month, plus skill/topic tags.
- **Grid + Swipeable Photo Gallery**: Toggle between a responsive photo grid and an inline touch-swipe strip, or tap any photo to open the fullscreen touch-swipeable lightbox.

### 2. Password-Protected Admin Panel (`admin/index.html`)
- **Zero Hardcoded Passwords**: No default or service password is ever stored in source code or Git.
  - In **PocketBase mode**, the admin signs in directly with the `feedco@zece.info` password (short-lived JWT kept in `sessionStorage` only).
  - In **Local mode**, first visit prompts you to set your own password (stored locally as a SHA-256 hash only).
- **Courses & Groups Menu**: Searchable sidebar of all groups, create/edit/delete groups, 1-click **Copy Private Link**, **Open Parent View**, and **Regenerate Random Link**.
- **Gallery-Calendar-Report Editor**: Add or select any month, write the monthly course report, manage highlights, toggle Draft/Published, and drag-and-drop multiple photos.

## PocketBase Multi-Tenant Backend

Compliant with the MicroProjects multi-tenant isolation standard:
- **Backend URL**: `https://db.zece.info`
- **Assigned Prefix**: `feedco_`
- **Dedicated Service User**: `feedco@zece.info` (created in central `users` collection)
- **Least-Privilege API Rules**:
  - All write operations (`create`, `update`, `delete`) on `feedco_courses` and `feedco_reports`, plus **all 5 rules** on `feedco_settings`, are strictly locked to `@request.auth.email = 'feedco@zece.info'`.
  - Parent read-only access on `feedco_courses` requires filtering by `share_token`, and `feedco_reports` exposes only `published = true`.

### Collections (`pb_schema.json`)
1. **`feedco_courses`** — Group metadata (`title`, `course_name`, `schedule`, `teacher`, `age_group`, `accent_color`, unique `share_token`, `description`, `is_active`).
2. **`feedco_reports`** — Monthly reports (`course` relation, `year`, `month`, `month_key`, `headline`, `summary`, `highlights`, `photos` multi-file upload, `photo_urls`, `published`).
3. **`feedco_settings`** — Key/value settings (`admin_password_hash`, etc.).

> Import `pb_schema.json` at `https://db.zece.info/_/` → **Settings → Import collections**. Until imported, the app automatically runs in local browser storage demo mode so you can test every feature immediately.

## Local Serving

```powershell
python -m http.server 8090 -d feedbackCourses
```

- Parent view: `http://localhost:8090`
- Admin panel: `http://localhost:8090/admin/` (sign in with your `feedco@zece.info` password, or set a local password on first run)
