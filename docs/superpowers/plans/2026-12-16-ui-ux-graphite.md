# Graphite UI/UX Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restyle the Atomic Mail Manager shell into the Linear-style Graphite Command Center (dark, dense, keyboard-first) without changing any login/webview behavior.

**Architecture:** Three vanilla files. `index.html` carries semantic shell markup with inline SVG icons; `styles.css` is rewritten around CSS custom-property tokens; `app.js` updates sidebar row rendering, `setStatus`, platform-aware shortcut hints, and adds Cmd/Ctrl+K search focus + Escape clear. A dependency-free Node acceptance script (`tests/ui-check.mjs`) verifies static markup plus live Electron DOM/computed styles over CDP.

**Tech Stack:** Electron 33, vanilla HTML/CSS/JS, Node 26 (global `fetch`/`WebSocket`) for the acceptance check.

**Spec:** `docs/superpowers/specs/2026-12-16-ui-ux-graphite-design.md`

## Global Constraints

- CSP stays `default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:` — no inline styles, no external fonts/assets.
- Keep IDs: `#search`, `#account-list`, `#load-all`, `#toolbar`, `#back`, `#forward`, `#reload`, `#current-email`, `#views`, `#empty-state`, `#toast`.
- Do not modify `main.js`, `preload.js`, `accounts.json`, or the auto-login / auto-dismiss / hub-rail logic in `app.js`.
- All colors/typography/spacing come from the tokens in the spec.
- Preserve existing keyboard shortcuts (`Ctrl/Cmd+1…0`, `Ctrl/Cmd+Shift+1…5`).
- Banglish microcopy, consistent with the rest of the app.

## Review Focus

- Auto-login status updates still paint the right dot state and status text after `renderAliases`/alias removal (status text node must not be wiped by `setStatus`).
- Account click still switches webviews instantly and marks the row active after the markup rewrite.
- Search filter still hides non-matching rows when rows contain extra spans (uses `acc.email`, not row DOM).
- Cmd/Ctrl+K does not fire while typing in an input/textarea or break other browser shortcuts; Escape in search clears the filter and restores all rows.
- Sidebar/toolbar/empty-state never overflow at the 1000px minimum window width; toolbar buttons still have 28px hit areas and visible focus rings.

---

### Task 1: Acceptance check script (test-first)

**Files:**
- Create: `tests/ui-check.mjs`

**Interfaces:**
- Consumes: running Electron debug instance at `http://127.0.0.1:9223/json` (optional; static checks always run).
- Produces: exit code 0 when all checks pass, 1 with printed FAIL lines otherwise.

- [ ] **Step 1: Write `tests/ui-check.mjs`**

Static checks (always):
- `index.html` has no `style=` attributes and no `<style` tags; references `styles.css` and `app.js`.
- IDs `#search`, `#account-list`, `#load-all`, `#toolbar`, `#back`, `#forward`, `#reload`, `#current-email`, `#views`, `#empty-state`, `#toast` exist once each.
- `#toolbar` contains exactly the three nav buttons plus `#current-email`; no `copy-email`, `toggle-aliases`, `open-external`, `alias-panel`.
- `styles.css` defines tokens `--bg: #08090A`, `--panel: #0F1011`, `--accent: #5E69D1`, `--online: #4CB782`, and contains `focus-visible` and `prefers-reduced-motion` rules.
- `app.js` contains `status-text`, `kbd`, `metaKey` Cmd/Ctrl+K handling and `Escape` handling.

Live checks (when CDP is reachable):
- No `Runtime.exceptionThrown` events during the check.
- `getComputedStyle(document.body).backgroundColor === 'rgb(8, 9, 10)'`.
- Sidebar width is `316px`.
- Toolbar buttons = 3 with `aria-label` each (Back, Forward, Reload).
- 15 `.account` rows; each has `.num`, `.email .local`, `.email .domain`, `.status .dot`, `.status .status-text`, and a `kbd.kbd`.
- Clicking row 2 sets `.account.active` on it and `#current-email` text to `account02@example.com`.
- Clicking row 2 leaves row 2 `.status-text` non-empty and `.status .dot` still present with a state class (`online|loading|login|offline`).
- Dispatching `keydown` `{key:'k', metaKey:true}` focuses `#search`; typing `account15` filters rows to 1 visible; pressing `Escape` clears the input and all 15 rows are visible again.
- `#toolbar` height ≥ 40px and ≤ 48px; `#content` width + sidebar width equals window inner width (±1px).
- `#back`, `#forward`, `#reload` are 28px ±2px square and have an SVG child.

- [ ] **Step 2: Run against the current app to confirm it fails**

Run: `node tests/ui-check.mjs`
Expected: static checks FAIL on missing tokens/status-text/kbd, live checks skipped if no CDP.

### Task 2: `index.html` shell markup

**Files:**
- Modify: `index.html`

**Interfaces:**
- Produces: IDs listed in Global Constraints; new `#search-box` wrapper with `<svg class="icon">`, `#search`, `kbd#search-kbd`; `#accounts-label` header row with `span#accounts-count`; `#sidebar-hint` with `kbd#hint-keys`; toolbar buttons containing `<svg>` + `aria-label` + `title`; empty state with `kbd.hint-key` chips.

- [ ] **Step 1: Update sidebar brand, search box, accounts label**
  - Brand mark stays text `A` inside `.brand-mark`.
  - Search: `<div id="search-box">` with a 14px magnifier SVG (stroke 1.5, `aria-hidden="true"`), `<input id="search" ... aria-label="Search account or alias">`, `<kbd id="search-kbd" class="kbd">⌘K</kbd>`.
  - Accounts header: `<div id="accounts-label"><span>Accounts</span><span id="accounts-count">15</span></div>`.
  - Keep `#account-list`, `#load-all` button text `Sob account load koro`, and `#sidebar-hint` paragraph.
- [ ] **Step 2: Update toolbar**
  - `#back`, `#forward`, `#reload` become icon buttons with inline SVG (arrow-left, arrow-right, rotate-cw; 16px, stroke 1.5, `aria-hidden="true"`) plus `aria-label`/`title` (Back/Forward/Reload). Keep `#current-email`.
- [ ] **Step 3: Update empty state and toast**
  - Empty state: `.empty-mark`, `<h1>Atomic Mail Manager</h1>`, paragraph, and a small `.empty-keys` row showing `<kbd class="hint-key">⌘K</kbd> Search` and `<kbd class="hint-key">⌘1–0</kbd> Account switch`.
  - Keep `#toast`.
- [ ] **Step 4: Check syntax**

Run: `node tests/ui-check.mjs` (static part should pass for IDs/CSP/no inline style; token checks still fail until Task 3).
Expected: only token/script-string FAILs remain.

### Task 3: `styles.css` Graphite redesign

**Files:**
- Modify: `styles.css` (full rewrite)

**Interfaces:**
- Consumes: token table from the spec.
- Produces: classes used by Tasks 2 & 4: `.icon`, `#search-box`, `#search-box:focus-within`, `.kbd`, `#accounts-label`, `.account`, `.account.active`, `.account .num`, `.account .meta`, `.account .email`, `.account .domain`, `.account .status`, `.status-text`, `.dot` + state classes, `.account .kbd`, `.load-all`, `.hint`, `#toolbar`, `#toolbar button`, `.empty-keys`, `.hint-key`, `#toast`, `#toast.hidden`.

- [ ] **Step 1: Write tokens and base**
  - `:root` tokens exactly from the spec table (bg, panel, raised, hover, input, border, border-strong, text, text-2, muted, faint, accent, accent-hover, accent-soft, accent-text, online, loading, error, offline, radius, sidebar-w 316px, toolbar-h 44px, motion 140ms ease, font stacks).
  - `html, body` dark bg, font stack, antialiased; `body` flex, overflow hidden.
  - Global `button { font: inherit; }`, `:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }`.
- [ ] **Step 2: Sidebar**
  - `#sidebar`: 316px fixed, `--panel` bg, 1px right border `--border`, padding 16px 14px 14px, gap 12px.
  - `.brand`: 28px `.brand-mark` (bg `--raised`, 1px `--border-strong`, radius 8px, 13px 700), `.brand-name` 14px 600 `--text`, `.brand-sub` 11.5px `--muted`.
  - `#search-box`: flex, align center, gap 8px, bg `--input`, 1px `--border`, radius 8px, padding 0 10px, height 34px; `:focus-within` border `--accent`, box-shadow `0 0 0 3px var(--accent-soft)`; `#search` transparent border-0 bg transparent color `--text` 12.5px flex 1 outline none; placeholder `--faint`; `.kbd` 10px mono `--faint` bg `--raised` 1px `--border` radius 4px padding 1px 5px.
  - `#accounts-label`: flex space-between, 10.5px 600 uppercase letter-spacing .08em `--faint`; `#accounts-count` mono normal-case `--muted`.
  - `#account-list`: flex 1 overflow-y auto gap 2px, thin scrollbar `--border-strong`.
  - `.account`: position relative, flex align center gap 10px, padding 8px 10px, radius 8px, border 0, bg transparent, text align left, color inherit, cursor pointer, width 100%, transition background var(--motion).
  - `.account:hover`: bg `--hover` (subtle: use `#121316` maybe define as hover #121316? spec says --hover #1A1C20; use it but maybe rgba? Follow spec).
  - `.account.active`: bg `--raised`; `::before` absolute left 0 top 10px bottom 10px width 2px radius 2px bg `--accent`.
  - `.account .num`: 28px square, radius 7px, bg `#121316`? Use bg `rgba(255,255,255,0.03)`, color `--muted`, 10.5px 600 mono, centered, flex-shrink 0; `.account.active .num` bg `--accent-soft`, color `--accent-text`.
  - `.account .meta`: flex 1 min-width 0, column gap 2px.
  - `.account .email`: 12.5px 600, color `--text-2`, white-space nowrap, overflow hidden, text-overflow ellipsis; `.domain` color `--faint`, font-weight 400; `.account.active .email` color `--text`; `.account.active .domain` color `--muted`.
  - `.account .status`: inline-flex align center gap 5px, 11px `--muted`, white-space nowrap overflow hidden text-overflow ellipsis.
  - `.dot`: 6px circle bg `--faint` flex-shrink 0; `.dot.loading` bg `--loading` animation `pulse 1.4s ease-in-out infinite`; `.dot.login`/`.dot.offline` bg `--error`/`--offline`; `.dot.online` bg `--online`.
  - `.account .kbd`: absolute right 10px top 50% translateY(-50%), opacity 0, transition opacity var(--motion), pointer-events none; `.account:hover .kbd, .account:focus-visible .kbd` opacity 1. (When hovered row bg is `--hover`; give kbd bg `--hover`? Keep `--raised` readable.)
  - `.load-all`: bg `--raised`, 1px `--border-strong`, color `--text`, radius 8px, font 12.5px 500, padding 9px 12px, cursor pointer, transition background/border var(--motion); hover bg `--hover`; disabled opacity .5 cursor default.
  - `.hint`: 11px line-height 1.55 `--faint`; `.hint .kbd` inherits `.kbd`.
- [ ] **Step 3: Main, toolbar, content**
  - `#main`: flex 1 column min-width 0 bg `--bg`.
  - `#toolbar`: height 44px flex align center gap 2px padding 0 10px bg `--bg` border-bottom 1px `--border`; `#toolbar button`: 28px square flex center bg transparent border 0 radius 6px color `--muted` cursor pointer transition; hover bg `--raised` color `--text`; active translateY(0.5px) or opacity; `.icon` width/height 16px stroke currentColor fill none.
  - `#current-email`: flex 1 padding 0 10px font-size 12.5px font-weight 500 color `--text-2` nowrap ellipsis; `#current-email .domain` color `--muted` font-weight 400 (app.js sets plain textContent — so keep plain).
  - `#content`: flex 1 flex min-height 0; `#views`: flex 1 relative min-width 0 bg `--bg`; `#views webview` absolute inset 0 w/h 100% display none; `.visible` display flex.
  - `#empty-state`: absolute inset 0 flex column center gap 12px padding 40px center text; `.empty-mark` 48px radius 13px same raised/border treatment as brand mark (no gradient); h1 20px 600 letter-spacing -0.01em; p max-width 420px 13px line-height 1.6 `--muted`; `.empty-keys` flex center gap 14px margin-top 6px font 11.5px `--muted`; `.hint-key` as `.kbd` style.
  - `#toast`: fixed bottom 22px left 50% translateX(-50%) bg `--raised` color `--text` 1px `--border-strong` padding 9px 14px radius 8px 12.5px box-shadow `0 8px 24px rgba(0,0,0,.45)` z-index 50; `.hidden` display none.
- [ ] **Step 4: Motion & reduced motion**
  - `@keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.45} }`.
  - `@media (prefers-reduced-motion: reduce) { *, *::before, *::after { transition: none !important; animation: none !important; } }`.
- [ ] **Step 5: Check CSS applies via live app**

Run debug app and `node tests/ui-check.mjs`; layout/computed token checks pass, account-row live checks fail until Task 4.
Expected: static all PASS; live fails only on `.status-text`/`kbd` inside rows, search shortcut (until Task 4).

### Task 4: `app.js` sidebar rows, status node, shortcut hints, search focus

**Files:**
- Modify: `app.js` (sidebar builder, `setStatus`, keyboard handler, search listener; add helpers `isMac`, `shortcutLabel`, `formatEmail`)

**Interfaces:**
- Consumes: `accounts`, `buttons`, `listEl`, `selectAccount`, `ensureView`, existing login/status logic.
- Produces: `.status-text` text node updates in `setStatus`; row markup with `.local`/`.domain`/`.dot`/`.status-text`/`kbd.kbd`; `#search-kbd`, `#hint-keys` label text; `#accounts-count` set to `accounts.length`.

- [ ] **Step 1: Add platform + shortcut helpers near top**
  - `const isMac = /Mac/i.test(navigator.platform || navigator.userAgent || '');`
  - `const MOD = isMac ? '⌘' : 'Ctrl';`
  - `function shortcutLabel(i) { if (i < 10) return MOD + (i === 9 ? '0' : String(i + 1)); return MOD + '⇧' + (i - 9); }` (index 10→⇧1 … index 14→⇧5).
- [ ] **Step 2: Update `setStatus`**
  - Keep dot class update; set `btn.querySelector('.status-text').textContent = label;` instead of `.status` textContent.
- [ ] **Step 3: Update sidebar row builder**
  - Build via DOM APIs (no innerHTML for text):
    - `button.className = 'account'`, `type='button'`, `title = acc.email + ' · ' + shortcutLabel(i)`.
    - `.num` = `String(i+1).padStart(2,'0')`.
    - `.meta` > `.email` (with `.local` = local part, `.domain` = `@` + domain) + `.status` (with `.dot` + `.status-text` initial `Load kora hoyni`).
    - `kbd.kbd` textContent `shortcutLabel(i)`.
    - `btn.onclick = () => selectAccount(i)` unchanged; push to `buttons`; append to `listEl`.
  - Set `#accounts-count` textContent to `accounts.length`; `#search-kbd` textContent to `MOD + 'K'`; `#hint-keys` textContent to `MOD + '1–' + MOD + '0 / ' + MOD + '⇧1–5'`.
- [ ] **Step 4: Search focus/clear shortcuts**
  - Cache `searchEl = document.getElementById('search')`.
  - Keydown handler (before or after account shortcuts): if `(e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && (e.key || '').toLowerCase() === 'k'`, `e.preventDefault(); searchEl.focus(); searchEl.select(); return;`.
  - On `searchEl` keydown `Escape`: if value non-empty, clear value and dispatch `input` event; else `searchEl.blur()`.
- [ ] **Step 5: Update empty-state/static hint copy in index.html if keys placeholders shown**
  - Replace static `⌘K`/`⌘1–0` in `.empty-keys` with ids (`#empty-key-search`, `#empty-key-switch`) or leave `⌘` labels only on Mac? Simpler: give ids and set textContent in app.js using `MOD` so non-Mac shows Ctrl.

### Task 5: Live verification and restart app

**Files:**
- Modify: `README.md` (design note: Graphite UI, ⌘K search, shortcuts)

- [ ] **Step 1: Syntax**
  - Run `node --check app.js && node --check main.js`
  - Expected: exit 0, no output.
- [ ] **Step 2: Kill normal app, launch debug instance**
  - `pkill -f "atomic-mail-manager/node_modules/electron/dist/Electron.app/Contents/MacOS/Electron"` then `npm start -- --remote-debugging-port=9223` in background.
- [ ] **Step 3: Wait for 15 accounts to pre-warm, run acceptance check**
  - Run `node tests/ui-check.mjs` against live app; verify all PASS including clicking account 2, search filter/Escape, computed colors/metrics, no console errors.
  - Expected: all checks PASS.
- [ ] **Step 4: Screenshot review**
  - Capture main-window screenshot via CDP `Page.captureScreenshot` to `/tmp/amm-graphite.png`; inspect with `read` tool against the spec (sidebar calm, active row accent bar, toolbar icons, no clipped text, status dots).
- [ ] **Step 5: Kill debug instance, launch normal app, verify running + clean log**
- [ ] **Step 6: Update README with UI design + Cmd/Ctrl+K shortcut.**
