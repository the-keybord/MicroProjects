# Spotify Album & Cover Grabber

A standalone micro-project application that extracts complete album metadata, track information, 30s audio previews, and full high-resolution (640x640) album cover art from a collection of Spotify track URLs.

## Features
- **Zero-Credential Spotify Scraping**: Two-stage extraction leveraging public embed CDN and fallback metadata resolution.
- **High-Resolution Album Art**: Downloads original 640x640 album covers locally to `covers/`.
- **Views Available**:
  - **Random Flat Mosaic (`grid.html`)**: Seamless zero-border, edge-to-edge grid displaying album covers in a randomized order with instant shuffle (`Spacebar` or 🔀 button), size scaling slider, fullscreen mode, and lightbox inspection.
  - **Detailed Web Gallery (`index.html`)**: Filter by artist, search, dual views (Albums / Tracks with audio previews), and dataset exports.
- **Export Data Formats Included**:
  - `albums.json`: Structured list of all albums with associated tracks and covers.
  - `tracks.json`: Complete dataset of all 660 songs.
  - `albums.csv`: Excel-ready CSV spreadsheet.
  - `albums.md`: Clean Markdown table view.

## Local Execution
To run and serve this micro-project locally:
```bash
python -m http.server 8090 -d spotify-albums
```
Then visit:
- **Borderless Random Mosaic**: [http://localhost:8090/grid.html](http://localhost:8090/grid.html)
- **Detailed Album Browser**: [http://localhost:8090/index.html](http://localhost:8090/index.html)

## Repository Isolation
In accordance with `MicroProjects` workspace guidelines:
- This project is 100% self-contained in `spotify-albums/`.
- No root dependencies or relative imports across other projects.
