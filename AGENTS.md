# Instructions for any AI assistant working on this repository

This is a bilingual (Arabic/English) hotel audit dashboard built from small source files into ONE self-contained HTML file.

1. Read `HANDOFF.md` (structure, design tokens, rules that must not be broken) and `README.md` (file map, how to add a page) before changing anything.
2. Build with `python3 build.py out.html`. The page list and file list live ONLY in `manifest.json`.
3. Every Arabic UI string needs an English entry in the matching `parts/js/10*_i18n_*.js` dictionary. Do not rename element ids or `data-*` attributes (JS depends on them).
4. Real data workbooks (.xlsx) are confidential: never commit them, never ask for them to be committed.
5. Commit small, focused changes with a clear message; say which files changed and which pages are affected.
6. The published dashboard is the GitHub Pages site. A push to `main` rebuilds and deploys it (`.github/workflows/pages.yml`).
7. After any change, update `README.md`, `HANDOFF.md` or this file if it affects the file structure, build steps, hosting or project rules. Don't keep a log of small changes here; Git history already does that.
