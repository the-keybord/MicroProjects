---
trigger: always_on
description: Enforce automatic client browser cache busting on every web asset, UI, or media change across projects.
---

# Mandatory Client Cache-Busting & Reload Enforcement

Whenever you modify any frontend file in a web project (HTML, CSS, JS, images, logos, favicons, manifests, or product data), you MUST ensure returning client browsers and mobile devices immediately load the fresh version without requiring manual hard refreshes:

## 1. Never Cache HTML Entrypoints
- Ensure `index.html` / `index.php` and `.htaccess` send `Cache-Control: no-cache, no-store, must-revalidate` (plus `Pragma: no-cache` and `Expires: 0`) for `.html` and `.php` responses so browsers always fetch the latest HTML shell.

## 2. Version Every Static Asset Reference
- Every local CSS, JS, logo, OG image, favicon, manifest, and replaced media reference MUST be cache-busted via either:
  - **Versioned query strings** (`styles.css?v=<VER>`, `app.js?v=<VER>`, `assets/logo.png?v=<VER>`) or **content-hashed filenames** (`app.<hash>.js`).
  - **Automatic server-side versioning** when PHP is present (`index.php` hashing `filemtime()` of HTML/CSS/JS/assets and injecting the version token automatically).
- On static-only changes (or whenever editing `index.html` / `app.js` / `styles.css` / images), **always bump the version token** (e.g. `YYYYMMDD_N`) in all HTML/manifest references before finishing the task.

## 3. Clear Stale Client Storage & Trigger One-Time Reload
- When changing cached client data schemas or default datasets stored in `localStorage` / `Cache Storage`, bump the storage version key (e.g. `STORAGE_KEY`) and include a loop-safe one-time version check in `<head>` that:
  1. Compares the stored app version against the current build `VER`.
  2. Clears stale app cache keys (preserving auth tokens) and browser `caches`.
  3. Performs a single cache-busted `location.replace` with `?_r=<VER>` and strips `_r` via `history.replaceState` on the refreshed load.

## 4. Social & Messaging App Previews
- Always keep `og:image`, `og:image:secure_url`, `twitter:image`, and `og:url` versioned and resolved to absolute `https://...` URLs when served dynamically so WhatsApp, Telegram, Viber, iMessage, and Facebook fetch updated previews.
