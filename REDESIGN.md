# Premium UI redesign (branch `premium-ui-redesign`)

Original version: tag `original-before-redesign`; `main` (the live site) is unchanged.

**Changed:** `parts/styles.css`, `manifest.json` (menu order), `parts/html/10_shell.html`, `parts/html/15_page_home.html`, `parts/js/10_i18n_dict.js`, `parts/js/20_ui_shell.js`, `parts/js/40_navigation.js` (sidebar lists all sections, home summary), chart colours in `parts/js/`. Salaries: department doughnut and growth table with employee rows and a ranked employee table (`55_page_salaries.html`, `35_salaries_data.js`, `58_salaries_page.js`, `10b_i18n_salaries.js`).

**Preview:** `git checkout premium-ui-redesign && python3 build.py preview.html`, then open `preview.html`.

**Publish (only when approved):** `git checkout main && git merge --no-ff premium-ui-redesign && git push`.

**Restore after publishing:** `git checkout main && git revert -m 1 <merge commit> && git push`.
**Before publishing:** nothing to restore; `git checkout main`.
