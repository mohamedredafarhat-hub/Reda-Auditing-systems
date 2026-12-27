# Hotel P&L dashboard: source parts

The dashboard is published as ONE self-contained HTML file. This folder holds the same code cut into small parts so a change can be made by opening only the relevant part.

**Build:** `python3 build.py` joins the parts into `../hotel_pl_dashboard.html` (or `python3 build.py some.html`). Python standard library only.
**Check (salaries page):** `node tests/salaries_test.js <Salaries.xlsx>` loads only the salaries workbook, prints totals/joiners/leavers, clicks the filters and slicers, scans English mode for untranslated Arabic.
**Check:** `node tests/smoke_test.js <folder-with-the-3-excel-files> [fb-workbook.xlsx]` (needs `npm i jsdom xlsx@0.18.5` once). It loads the page, prints the headline numbers, scans every page for untranslated Arabic in English mode and reports script errors.

## Map: which part to open
| Part | What lives there |
|---|---|
| `parts/styles.css` | all styling, dark/light tokens, print rules |
| `parts/html/10_shell.html` | header and logo, file picker (drop zone), year/month bar, page tabs, the search/ask panel markup |
| `parts/html/20_page_overview.html` | Statistics page markup (KPI cards, tables, charts c1-c5) |
| `parts/html/30_page_fb.html` | F&B revenue analysis page markup |
| `parts/html/40_page_history.html` | Last-year comparison page markup (charts h1-h4, yearly table) |
| `parts/html/50_page_budget.html` | Budget comparison page markup |
| `parts/html/55_page_salaries.html` | Salaries page markup (filters, KPI grid, charts s1-s4, growth tables, joiners/leavers, findings) |
| `parts/html/60_page_review.html` | Audit Report page markup (custom-rule card, findings table `#an`, classification `#t5`, matching table `#t4`) |
| `parts/js/05_audit_rules.js` | every built-in audit limit (P&L and salaries); change limits here |
| `parts/js/00_core_helpers.js` | month names, group names (`MN`, `OPX`, `GL`), `$` |
| `parts/js/10_i18n_dict.js` | the English dictionary `EN` (every Arabic UI phrase needs a key here) |
| `parts/js/11_i18n_engine.js` | language switch engine (`tr`, `trEn`, `applyLang`) |
| `parts/js/20_ui_shell.js` | theme toggle, drop-zone behaviour |
| `parts/js/25_state_and_helpers.js` | shared state (`M`, `ACC`, `BM`, `BACC`, `DR`, `IDX`, `SEL`...) and helpers (`lab`, `mshort`, `sm`, `kp`, `dl`, `chip`, `fx`, `k0`, `htmlEsc`, `ymOf`) |
| `parts/js/30_fb_data.js` | F&B workbook parsing and F&B statistics/tables/filters |
| `parts/js/35_salaries_data.js` | Salaries workbook parsing (sheet `Data`, titles from `Employes`), department-name unification, filters, joiner/leaver/transfer detection (`SAL`, `parseSalaries`, `slEvents`) |
| `parts/js/40_navigation.js` | page switching (`show`, `go`, hash routing) |
| `parts/js/45_data_load.js` | reading the Excel files, mapping accounts to groups (`load`) |
| `parts/js/50_render_overview.js` | `periods()`, `render()` (Statistics page content, calls the other page drawers) |
| `parts/js/55_fb_page.js` | F&B page drawing (`drawFB`, insights) |
| `parts/js/58_salaries_page.js` | Salaries page drawing (`drawSalaries`: KPIs, charts, growth, employees, joiners/leavers, findings thresholds `SL_*`) |
| `parts/js/60_audit_findings.js` | the findings table of the Audit Report (`anomalies(P)`, finding types in `T`) |
| `parts/js/65_overview_charts.js` | Statistics page charts (`drawCharts`) |
| `parts/js/70_yoy_page.js` | year-over-year comparison block (`drawYearComparison`) |
| `parts/js/75_budget_page.js` | Budget page (`drawBudget`, items-to-review tables `#bt2r`/`#bt2`) |
| `parts/js/80_history_page.js` | Last-year page charts (`drawHist`) |
| `parts/js/85_ask_engine.js` | the local search engine (`answer`, entity/period/department matching) |
| `parts/js/86_ask_voice_and_log.js` | search panel: answer log by source, read-aloud, example chips, voice hints |
| `parts/js/87_ask_ai_providers.js` | Ask AI: Claude tools/prompt, ChatGPT/Gemini (copy-prompt and API key) |
| `parts/js/90_audit_custom_rules.js` | custom audit rules (plain text -> rule), code-change prompt builder |
| `parts/js/99_init.js` | start-up calls |

## Typical changes -> where
- A number, rule or ratio on the Statistics page: `50_render_overview.js` (+ `20_page_overview.html` for layout).
- A chart's look or labels: the page's draw part (`65`, `80`, `75`, `55`).
- New audit finding or column: `60_audit_findings.js` and the dropdown in `60_page_review.html`.
- Something the search box should understand: `85_ask_engine.js`.
- Colours, spacing, fonts: `styles.css`.
- Any new Arabic text anywhere: also add its English text to `10_i18n_dict.js`.
- Never put `←`/`→` inside a translated Arabic string unless it is a navigation button: the language engine flips them in English mode.
- Salaries file: sheet `Data` (Code, Name, Total Earnings, Total Deductions, Total Loans, Tax, Insurance, Net Salary, Date, Section, Department, P&L Dep) is detected by its header; `Employes` (Code, Title) is optional. Joiner = first month on payroll after the first month in the data; leaver = last month on payroll before the last month in the data.
- In Arabic UI: Department = "الإدارة", Section = "القسم الفرعي" (bare "القسم" is already translated as Department elsewhere).

## Rules that must stay true
- The JS parts are joined in the order listed in `manifest.json`; keep the order (shared `const`/`let` are used across parts).
- Calculations: gross profit = revenue - (Cost + Payroll + P.T & others + Other Expensess); net profit = gross profit - NonOp; HR and Cafeteria are excluded as allocations.
- Reference numbers on the provided files (Jan-Oct 2026): revenue 167,494,882.00, gross profit 83,759,927.20, net profit 77,168,094.32.
- Allowed outside scripts: only the two pinned libraries already in `90_scripts_open.html` (SheetJS 0.18.5, Chart.js 4.4.1 from jsDelivr). No other network calls from the hosted page.

## Working with Claude on this
1. Attach this folder (zip) or at least `README.md` + the part(s) you want changed.
2. Say which page/part and what should change; Claude edits only that part, runs `build.py` and the smoke test, then pushes to `main`.
3. The published site is https://mohamedredafarhat-hub.github.io/Reda-Auditing-systems/ (deployed automatically on push).


## Adding a page (only `manifest.json` connects it)
1. Create `parts/html/NN_page_<id>.html` (root `<div id="pg-<id>" style="display:none">`) and `parts/js/NN_<id>.js` (a `draw<Id>()` function).
2. English text: `parts/js/10b_i18n_<id>.js` with `Object.assign(EN,{...})` (it must load before `11_i18n_engine.js`).
3. In `manifest.json`: add the three files to `html`/`js`, and one line to `pages` (`{"id":"<id>","label":"..."}`) - the tab and the page list are generated from it.
4. Only if the page needs a new data file: file detection in `45_data_load.js`; and a call to the page's draw function from `show()` in `40_navigation.js`.
