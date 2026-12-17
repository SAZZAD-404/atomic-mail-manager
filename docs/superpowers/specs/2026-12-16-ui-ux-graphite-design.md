# Atomic Mail Manager — Graphite UI/UX Design

## Intent and why

The app is a keyboard-heavy power tool: 15 Atomic Mail accounts, each in its own
persistent webview, pre-warmed and instantly switchable. The current shell is a
generic dark dashboard (violet gradient brand/button, loud sidebar, tiny toolbar).
It should feel like a precision instrument: calm, dense, and keyboard-first, where
the mailbox is the brightest thing on screen and the sidebar recedes.

Chosen direction: **Linear-style Graphite Command Center** (option 1). Rejected:
Missive/Spark-friendly multi-account (color noise across 15 rows, lower density)
and OLED operator terminal (neon accents clash with Atomic Mail's own UI).

## Goals

- Graphite dark palette; one indigo accent used only for active/meaningful state.
- Sidebar (316px): brand, search box with `⌘K` hint, `ACCOUNTS` section label,
  compact account rows (local part + muted `@atomicmail.io`, inline status dot +
  text, hover shortcut hint), secondary "Sob account load koro" button, helper hint.
- Toolbar (44px): SVG icon buttons for back / forward / reload, active email label.
  No extra toolbar buttons (removed earlier by request).
- Empty state and toast restyled to the same system.
- Keyboard: existing Cmd/Ctrl+1…0 (accounts 1–10) and +Shift+1…5 (11–15) kept;
  add Cmd/Ctrl+K to focus search, Escape clears and blurs search.
- Accessible: visible `:focus-visible` rings, `aria-label`s on icon buttons, text
  contrast ≥4.5:1, `prefers-reduced-motion` disables transitions/pulse.

## Non-goals

- No new product features (no command palette, unified inbox, alias panel).
- No changes to `main.js`, `preload.js`, `accounts.json`, or webview login /
  auto-dismiss / hub-rail-hide logic.
- No light theme, no external fonts/CDN (app runs offline under strict CSP).

## Constraints

- CSP: `default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:`.
  No inline `<style>` or `style=""` attributes; all styling in `styles.css`.
  Inline SVG in HTML is allowed. No external network assets.
- Vanilla HTML/CSS/JS, Electron 33, macOS primary.

## Design tokens

| Token | Value |
|---|---|
| `--bg` | `#08090A` |
| `--panel` | `#0F1011` |
| `--raised` | `#161718` |
| `--hover` | `#1A1C20` |
| `--input` | `#0B0C0D` |
| `--border` | `#1E2026` |
| `--border-strong` | `#2A2D34` |
| `--text` | `#F7F8F8` |
| `--text-2` | `#D0D6E0` |
| `--muted` | `#8A8F98` |
| `--faint` | `#62666D` → implemented as `#7C818A` (4.59–5.09:1 on raised/panel/input/bg; original was 3.1–3.45:1, below AA) |
| `--accent` | `#5E69D1` |
| `--accent-hover` | `#6D78D5` |
| `--accent-soft` | `rgba(109, 120, 213, 0.16)` |
| `--accent-text` | `#C7CCFF` |
| `--online` | `#4CB782` |
| `--loading` | `#F5B83D` |
| `--error` | `#EF4444` |
| `--offline` | `#E5484D` |
| font sans | `Inter, -apple-system, "SF Pro Text", "Segoe UI", Roboto, Helvetica, Arial, sans-serif` |
| font mono | `ui-monospace, SFMono-Regular, Menlo, Consolas, monospace` |
| radius | 6px / 8px / 10px |
| motion | `140ms ease`; loading dot pulse 1.4s; reduced-motion: none |

## Layout

```
┌──────────────────────────┬────────────────────────────────────────────┐
│ [A] Atomic Mail          │  ←  →  ⟳   account04@example.com    │
│ 15 accounts · 150 aliases│                                            │
│ [🔍 Search…         ⌘K] │                                            │
│ ACCOUNTS             15  │                                            │
│ ┃ 01 account01  ●   │        (mailbox webview — full width,      │
│      @atomicmail.io      │         brightest area on screen)          │
│      Login ache · inbox  │                                            │
│   02 account02  ●   │                                            │
│   …                      │                                            │
│ [ Sob account load koro ]│                                            │
│ Click korlei auto login… │                                            │
└──────────────────────────┴────────────────────────────────────────────┘
```

- Active account: `--raised` row background, 2px indigo bar on the left, accent-tinted
  number badge, bright email text.
- Account row right side: shortcut `<kbd>` (`⌘1`, or `Ctrl+1` on non-Mac) revealed on
  hover/focus.
- Status dot (6px): green online, amber loading (subtle pulse), red login fail,
  red-offline. Status text uses `.status-text` so `setStatus` never wipes the dot.
- Toolbar email shows local part bright, domain muted.

## Addendum (2026-12-16): Sidebar branding + centered toolbar

User follow-up: "sidebar e title and heading customize koro, logo add koro, name section
professional koro; email er top bar e email and other item center e deu."

- Brand header: 38px rounded logo tile with an inline-SVG envelope + indigo dot mark
  (same mark reused in the empty state), `COMMAND CENTER` eyebrow in `--accent-text`,
  title `Atomic Mail Manager` (`Manager` in `--muted`).
- Stats card (input surface, 3 equal cells with hairline dividers): Accounts count,
  Aliases count (sum of alias arrays, set in `app.js`), and `Ready` with green dot under
  `AUTO-LOGIN`.
- Accounts heading: `ACCOUNTS` uppercase label + hairline rule + count pill (`15`).
- Toolbar: nav buttons and `#current-email` wrapped in `.toolbar-center`, a 34px
  pill (`--panel` bg, 1px `--border`, radius 999px) horizontally and vertically centered
  in the 44px toolbar, with a 1px separator between the nav group and the email.
- `main.js` window `backgroundColor` updated to `#08090A` to match `--bg`.
- Acceptance checks extended in `tests/ui-check.mjs` (logo/name/stats/heading + toolbar
  cluster centering), 68 checks total.

## Addendum (2026-12-16): Hidden macOS title bar

User follow-up: native title bar ("Atomic Mail Manager" bar) lagbe na.

- `main.js`: `titleBarStyle: isMac ? 'hiddenInset' : 'default'` — macOS hides the
  native title bar while keeping the traffic lights (inset); other platforms keep the
  native frame. Content fills the full 900px window height.
- Renderer adds `html.mac` class when on macOS. CSS gives the sidebar a 34px top
  padding and an absolutely positioned `#sidebar-drag` strip (34px, `-webkit-app-region:
  drag`) behind the traffic lights, so the gap under the traffic lights (~12px) matches
  the sidebar's section spacing. Brand: 46px tile, 27px mark, 16.5px name.
- `#toolbar` itself is a drag region; `.toolbar-center` and toolbar buttons are
  `no-drag` so they stay clickable.
- Acceptance checks in `tests/ui-check.mjs` extended (77 total): hiddenInset config,
  drag strips, brand below strip, drag/no-drag computed regions, full-height content.

## Addendum (2026-12-16): Sidebar trim

User follow-up: "section and Command Center txt remove koro" (screenshot of the
`150 ALIASES` stat).

- Removed the `COMMAND CENTER` eyebrow; the brand block is now logo + `Atomic Mail
  Manager` (Manager in `--muted`).
- Removed the Aliases stat cell and its `stat-aliases` counter from `app.js`; the
  stats card is a 2-column grid with `Accounts` and `Ready / Auto-login` only.
- Acceptance checks updated (static + live): eyebrow gone, 2 stat cells only, labels
  `Accounts,Auto-login`.

## Addendum (2026-12-16): Chrome-style top band + compact logo

User follow-up: align traffic lights with the sidebar header like a browser tab
strip ("ei rokom koro soman lagbe"), then "logo small koro".

- `main.js`: `titleBarStyle: 'hidden'` + `trafficLightPosition: { x: 16, y: 18 }`
  (hiddenInset ignores custom y), centring the traffic lights in a 52px top band.
- Shared 52px top band: `.sidebar-top` (margin 0 -14px, 1px bottom border) and
  `#toolbar` (`--toolbar-h: 52px`) share the same height and aligned bottom border.
- On macOS `.sidebar-top` gets `padding-left: 80px` so the logo starts right after
  the traffic lights (~68px cluster), and the whole row is a drag region.
- Brand: logo trimmed to 38px tile / 22px mark / 10px radius; name stays 16.5px.

## Addendum (2026-12-16): Official Atomic Mail logo

User follow-up: "ei logo add koro with best size" — replaced the placeholder envelope
mark with the official Atomic Mail SVG logo (viewBox `0 0 926 919`, `#0DF189`
gradient fade path), extracted from the Atomic Mail app webview.

- Sidebar brand tile: 38px dark tile with green-tinted border, 24px logo.
- Empty state: 56px tile with 34px logo.
- Gradient ids namespaced (`amm-logo-fade`, `amm-logo-fade-empty`) so both instances
  can coexist in the same document.

## Addendum (2026-12-16): One-by-one startup login + click-to-open

User follow-up: "app starting e all account aksate login off koro and smooth one by
one login auto hobe r je email er upor click korbo oita open hobe".

- Removed the parallel pre-warm (`setTimeout(ensureView, i * 150)`).
- Added a sequential startup queue (`bootQueue`, `runBootQueue`, `loginSettled` /
  `waitForLoginSettled`, `markLoginSettled`): starts account 0, waits until its
  auto-login settles (credentials submitted / mailbox reached / failed / 45s cap),
  breathes 300ms, then starts the next. The "Sob account load koro" button waits on
  the same queue and retries failed accounts.
- `selectAccount(i)` removes the clicked account from the queue and calls
  `ensureView(i)` immediately, so clicking any email opens it at once.

## Addendum (2026-12-16): Native right-click context menu

User report: "email browser er vitor right click kaj korse na". Electron webviews have
no default context menu, so `main.js` now attaches a `context-menu` handler to every
webview guest (and the app shell window) that pops up a native `Menu`:

- Navigation (webviews only): Back, Forward, Reload.
- Links: Open Link in Browser, Open Link in App (atomicmail.io only), Copy Link Address.
- Images: Copy Image, Copy Image Address.
- Editable fields: Undo, Redo, Cut, Copy, Paste, Select All (+ spellcheck suggestions /
  Add to Dictionary).
- Otherwise: Copy (enabled only with a selection), Select All.

## Addendum (2026-12-16): English-only interface copy

User request: "app er all text English e koro". Translated every visible string in the
app shell and status labels from Banglish to English: "Select an account", empty-state
copy, sidebar hint, "Load all accounts" + "Loading…" + "All accounts loaded" toast,
and row statuses (Not loaded, Loading…, Signing in automatically…, Signing in…,
Signed in · inbox ready, Sign in required, Login failed · Reload to retry, Failed to
load · Try again). Auto-login failure reasons are English too. README docs remain
Banglish (developer notes, not app UI).

## Addendum (2026-12-16): Remove sidebar button/hint, add User Guide page

User request: remove the sidebar bottom section ("Load all accounts" button + shortcut
hint) and add a new blank page named "User Guide" in the sidebar.

- Removed `#load-all`, `#sidebar-hint`, `#hint-keys` from `index.html`, their CSS,
  and the load-all click handler + hint label code from `app.js`. Startup still
  auto-logs in one-by-one; no manual load button is needed.
- Sidebar footer `.sidebar-footer` holds `#open-guide` (book icon + "User Guide"),
  styled like the account rows and pinned at the bottom below the account list.
- New `#guide-page` inside `#views`: hidden by default, shows a blank sheet
  (`.guide-sheet`, title "User Guide", empty `#guide-body`). Clicking User Guide
  deselects accounts, hides webviews/empty state and shows "User Guide" in the
  toolbar; clicking any account hides the guide page and opens that mailbox.

## Addendum (2026-12-16): Full User Guide page + user prompt copy

Follow-up request turned the blank User Guide sheet into the full guide page:

- Sidebar footer button is now "📖 User Guide" (emoji tile + label). Clicking it opens
  `#guide-page` in the main area and hides webviews/empty state; clicking any account
  closes the guide and opens that mailbox.
- Guide content (English, simple wording): AI Account Creator lead line (AI does
  signup, seed skip, inbox, 10 aliases, list add; user only solves captcha), Step by
  step (7 steps incl. captcha sound + window-front + auto restart), Unlimited (max 20
  per batch, manual captcha, small batches, test with 1), Password & seed phrase
  warning callout, If something goes wrong (username taken, log panel, Settings alias,
  Stop), and User prompt section.
- The "User prompt" section shows the complete original prompt verbatim inside
  `#user-prompt-text` and has the "Prompt copy koro" button. Copy goes through
  `window.atomicAPI.copyText` -> `clipboard:write-text` IPC (`clipboard.writeText` in
  main.js) with navigator.clipboard/execCommand fallbacks; the button shows
  "Prompt copied!" + toast "User prompt copied" for 1.8s.
- Styling extends the Graphite tokens (panel sheet, accent bars, numbered step cards,
  amber callout, mono prompt block).
- Note: the supplied prompt mentions an AI Account Creator button; that feature is not
  present in this workspace build, so no sidebar AI button is added here — the guide
  page is added without touching the existing account list, search and webviews.

## Addendum (2026-12-16): Muse AI skill in the User Guide + download

User request: add the attached `SKILL.md` into the User Guide page, explain how the
user downloads it and gives it to Muse AI so Muse auto-creates Atomic Mail accounts,
with full step-by-step instructions.

- Copied the supplied `SKILL.md` into the project root as
  `SKILL.md` (bundled verbatim; 336 lines).
- `main.js`: added `skill:get` (sync IPC returning the file text) and `skill:download`
  (saves the exact file to `app.getPath('downloads')`, choosing `SKILL.md` then
  `SKILL (1).md`, `SKILL (2).md`, … so an existing file is never overwritten).
- `preload.js`: exposes `window.atomicSkill` (skill text) and
  `window.atomicAPI.downloadSkill()`.
- Guide page new first section "Create accounts with Muse AI": intro + **Download
  SKILL.md** button (hint: saves to Downloads) + 10-step full guide (download → upload
  to Muse AI → tell details → confirm plan → password only in Secure Vault card → seed
  phrase warning/skip → captcha auto-solve/manual → verified report with self-test +
  10 aliases → username-taken/site-block handling → save result, test with 1, timing)
  + scrollable preview of the full `SKILL.md` loaded from `window.atomicSkill`.
- Button feedback: "Downloaded!" + toast "Skill saved to Downloads (SKILL.md)" for
  1.8s; stores the saved path in `data-saved-path` for tests.
- Existing sections (Step by step, Unlimited, Password & seed phrase, If something goes
  wrong, User prompt) and features remain unchanged; all new guide copy is English.

## Addendum (2026-12-16): Trim Muse AI guide steps

User request (screenshot): remove the Muse AI step cards 4–9 (Confirm plan, Secure
Vault card, seed-phrase option, captcha, verified report, something blocks it).
`#muse-steps` now keeps 4 steps: Download the skill file → Give the file to Muse AI →
Tell Muse what to create → Save the result (renumbered automatically by CSS counter).
The skill preview and download button are unchanged.

## Addendum (2026-12-16): User Guide keeps only the Muse AI section

User pasted the rest of the guide page (`Skill file content (SKILL.md)` preview +
Step by step, Unlimited, Password & seed phrase, If something goes wrong, User prompt)
and asked to remove those too. The guide now contains only the "Create accounts with
Muse AI" section: intro, **Download SKILL.md** button + hint, and 4 steps. Removed
the SKILL.md `<pre>` preview, the 5 legacy sections, `#copy-prompt`,
`#user-prompt-text`, and the corresponding renderer JS (`copyPromptBtnEl`,
`userPromptEl`, `userSkillEl`, `copyText`). `skill:get` / `downloadSkill` remain so
the Download button works. The download test now deletes its own copy from Downloads.

## Decisions (builder calls)

- Font stays system-first with `Inter` first so offline macOS uses SF Pro; no bundled
  webfont.
- Search shortcut label is platform-aware (`⌘K` on Mac, `Ctrl K` elsewhere); same for
  row shortcut hints and sidebar hint.
- Shortcut `<kbd>` in rows is hidden until hover/focus to keep rows quiet.
- Row email line shows full email as local + muted domain; tooltip has full email.
- Existing IDs (`#search`, `#account-list`, `#load-all`, `#toolbar`, `#back`, `#forward`,
  `#reload`, `#current-email`, `#views`, `#empty-state`, `#toast`) are preserved so
  `app.js` wiring stays intact; only additive IDs/classes are introduced.
