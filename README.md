# Akoma - SHS Skills Hub (Offline-First PWA)

Akoma is a low-resource, offline-first learning prototype for Ghanaian SHS students (ages 15–19). It focuses on life skills, not academic curriculum. All lessons are stored locally and cached for offline use.

**Core features**
- Offline-first lessons and quizzes
- Simple student profile (name + school)
- Progress tracking per pillar
- Minimal gamification (progress bars + completion badges)
- Hidden teacher/admin view at `/admin`

## Folder structure
- `index.html` - Main student app shell
- `admin.html` - Teacher/admin view (hidden route)
- `styles.css` - Shared styles
- `app.js` - Student app logic (offline storage + lessons + quizzes)
- `admin.js` - Admin logic (student list + CSV export)
- `manifest.json` - PWA manifest
- `sw.js` - Service worker (offline caching)
- `icons/` - App icons
- `data/`
  - `pillars.json` - Pillar list and UI colors
  - `lessons/*.json` - Lesson content per pillar

## Run locally
1. Open a terminal in this folder:
   ```bash
   cd /Users/chaser/akoma-shs-skills-hub
   ```
2. Start a simple server:
   ```bash
   python3 -m http.server 8000
   ```
3. Open in your browser:
   ```
   http://localhost:8000
   ```

## Install on an Android tablet
1. Open the app in Chrome using the device browser.
2. Wait for the first page load to finish so content caches.
3. Tap the Chrome menu and choose **Add to Home screen**.
4. Launch from the home screen. It works offline after caching.

## Add new lessons
1. Edit an existing lesson file in `data/lessons/` (or add a new JSON file).
2. If you add a new pillar, also update `data/pillars.json`.
3. Update `sw.js` `PRECACHE_URLS` to include any new lesson files.
4. Bump the cache name in `sw.js` (e.g., `akoma-v2`) to force a refresh.

## Admin view
- The admin view is available at `/admin` (hidden route).
- For local testing without a rewrite, open `admin.html` directly.
- Export progress as CSV using the **Export CSV** button.

## Notes
- Progress is stored locally on the device (LocalStorage).
- Sync is stubbed and not implemented.
