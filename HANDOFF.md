# Hotel audit dashboard: handoff for visual / layout work

## What this is
A single-page, bilingual (Arabic default, RTL / English LTR) dashboard for a hotel management company's auditor. The user loads Excel files in the browser (nothing is uploaded anywhere) and the page analyses them. It is delivered as ONE self-contained HTML file (about 240 KB) published as a claude.ai artifact. The source is split into parts and assembled by `python3 build.py out.html` using `manifest.json`.

Pages (tabs; order and labels come from `manifest.json` -> `pages`):
1. overview (الإحصائيات): monthly P&L KPIs, charts, tables. Needs the P&L data file + chart-of-accounts file.
2. fb (تحليل إيرادات F&B): daily food and beverage revenue (separate workbook).
3. history (مقارنة العام السابق) and 4. budget (مقارنة الميزانية).
5. review (تقرير المراجعة): audit findings, and the file drop zone (`.dz`) where all files are chosen.
6. salaries (تحليل الرواتب): payroll totals, growth, joiners/leavers, P&L reconciliation, basic vs extras, pay by title, employee checks. Long page.
7. assets (مراقبة الأصول): search items/places (typeable dropdown), current location, transfers log, summary, printable report.

## Files you will mostly touch for visuals
- `parts/styles.css`: all CSS (about 12 KB). Design tokens are CSS variables on `:root` (light) and redefined under `@media (prefers-color-scheme:dark)`: `--bg --fg --card --card-alt --mut --bd --acc --acc-soft --pos --pos-soft --neg --neg-soft --warn --warn-soft --shadow --sticky-bg`. Also `@media (max-width:640px)` and `@media print`.
- `parts/html/*.html`: page markup, one file per page (`10_shell.html` = header, tab bar, sticky filters; `00_head.html` = `<head>`; `60_page_review.html` also holds the drop zone).
- `parts/html/55_page_salaries.html`, `57_page_assets.html` carry a few page-specific inline styles (`.as-*`, `.sl-filters`).
- Layout building blocks (reuse them rather than inventing new ones): `.card`, `.grid` (KPI cards; colour variants `k-rev k-pr k-exp k-mg k-no k-ng`), `.two` (2-column row), `.cv` (chart box, fixed height), `.sc` (scrollable table wrapper), `.chip` (+ `.pos .neg .nt`), `.big` (KPI number), `.sm` / `.mut` (small / muted text), `.fb-slicer-bar` + `.fb-slicer` (toggle buttons), `.fb-insight(s)`, `.icon-btn`, `.nx` (bottom "previous page" button), `.sticky-bar`, `.nav`, `.dz` (drop zone), `.f-badge` (file loaded badges).
- Tables are built in JS as strings (helpers `slTbl(heads,bodyRows)` and `slTd(value,cls)` in `parts/js/58_salaries_page.js`); class `tl` = left/start aligned text cell, `grp` = total row, `clk` = clickable row. Changing their look = CSS only.

## Rules that must not be broken (the JS depends on them)
1. Do NOT rename or remove element `id`s or `data-*` attributes (e.g. `sl-*`, `as-*`, `data-go`, `data-sl-group`, `data-as-it`). JS finds elements by them. Adding wrappers, classes and new elements is fine.
2. Every visible Arabic string must have an English entry: dictionaries are `parts/js/10_i18n_dict.js` (main) and `10b_i18n_salaries.js`, `10c_i18n_assets.js` (`Object.assign(EN,{"عربي":"English"})`). The language engine translates text nodes by exact phrase. If you add or change Arabic text, add the English too. Never put `->`/`<-` arrow characters inside a translated Arabic string (the engine flips them in English mode).
3. Both directions must work: Arabic is RTL (`dir="rtl"`), English switches to LTR. Use logical CSS (`margin-inline-*`, `inset-inline-*`, `text-align:start`) instead of left/right.
4. Light AND dark mode (variables above; no hard-coded colours except chart palettes in JS). Charts are Chart.js (loaded from cdnjs), their colours are set in JS and read the CSS variables via `slThemeColors()` in `58_salaries_page.js`.
5. Published-page restrictions (it runs sandboxed): scripts only from cdnjs.cloudflare.com, cdn.jsdelivr.net/npm, cdn.tailwindcss.com, code.jquery.com; stylesheets only from fonts.googleapis.com (fonts from fonts.gstatic.com); no remote images; no `alert/confirm/prompt`; `window.print()` does nothing (printing is done by the artifact's own export to PDF, so keep `@media print` rules). Keep everything in one file after the build. Keep the viewport meta and safe-area padding that already exist.
6. Mobile (about 380 px wide) must stay usable: wide tables scroll inside `.sc`, never the page body.
7. Keep `manifest.json` as the only file that connects pages (tab list and file list).

## Build and check
- `python3 build.py out.html` assembles the page. Open `out.html` in a browser to see it.
- Real data files are NOT included (they are confidential): `Salaries.xlsx`, `Assets.xlsx`, and the P&L / accounts / F&B workbooks. To see the pages populated you need your own sample files with the same sheets and headers (see below), or ask the owner for a screenshot.
- `tests/salaries_test.js` and `tests/assets_test.js` run the page in jsdom against a real workbook (`npm i jsdom xlsx@0.18.5`; `node tests/assets_test.js Assets.xlsx`). They also fail if any Arabic UI text is left untranslated in English mode.
- Expected workbook shapes. Salaries: sheet `Data` with columns Code, Name, Total Earnings, Total Deductions, Total Loans, Tax, Insurance, Net Salary, Date, Section, Department, P&L Dep (plus optional sheets `Employes`, `Basic Salary`). Assets: sheets `Entry` (item and place ledger with Arabic headers such as رقم الصنف, رقم المكان, العدد), `Out`, `Places`, `Items`, and an optional `Transfers` sheet (Ref, Date, Item No, From, To, Qty, Note).

## Where visual work would help most (suggestions, not requirements)
- The salaries page is very long (about 15 cards): consider sub-tabs or a sticky mini-navigation.
- The assets search fields (combobox dropdown, results table, transfer form) were built functionally; they need real styling.
- Tables with many columns (salary pivot by month, growth table) need better density and header styling on mobile.
- A consistent empty state when a file has not been loaded yet.
- Print layout of the assets "matching items report" (`#as-rep-c`): header, column widths, page breaks.

## How changes come back
Return only the files you changed, with the same relative paths (most likely `parts/styles.css` and some `parts/html/*.html`). The owner copies them over his local project and rebuilds. If you must add a new JS-generated element or class, say so explicitly because it also touches `parts/js/*.js`.
