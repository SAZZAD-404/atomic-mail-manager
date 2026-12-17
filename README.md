# Atomic Mail Manager

A fast, native desktop manager for multiple **Atomic Mail** accounts. Every
account keeps its own persistent login session inside an isolated Electron
partition, so you can switch between inboxes without logging in and out.

> Not affiliated with or endorsed by Atomic Mail. "Atomic Mail" and its logo
> are trademarks of their respective owner and are used here for
> identification only.

## Downloads

Installers for every supported platform are attached to the
[latest release](../../releases/latest):

- macOS (Intel + Apple Silicon): `.dmg` and `.pkg` installer wizard
- Windows 10/11 (x64): NSIS assisted setup `.exe`
- Ubuntu / Debian (x64): `.deb` package and portable `.AppImage`

See [PACKAGING.md](PACKAGING.md) for installation steps, build commands and
signing notes.

## Screenshots

![Atomic Mail Manager — Settings, App Lock and credential protection](docs/screenshots/settings-security.png)

![Edit account — private notes and password](docs/screenshots/edit-account.png)

![App Lock screen](docs/screenshots/lock-screen.png)

## Features

- **Multi-account inboxes** — each account runs in its own persistent session
  (`persist:atomic-*` partition) and stays signed in between launches.
- **Automatic background sign-in** — accounts sign in two at a time; click a
  queued account to load it immediately.
- **Fast sidebar** — search by email, alias or notes; keyboard navigation
  (`Cmd/Ctrl+K` for search); compact account rows with live status.
- **Account editing & notes** — edit saved password, add private notes and
  copy the email from the edit dialog.
- **Add accounts** — add one account manually or import accounts from a JSON
  file; export a local backup from Settings.
- **Delete with confirmation** — removing an account clears its saved session.
- **App Lock** — optional master password (scrypt-hashed in `security.json`),
  lock on start, and auto-lock after 5/15/30 minutes of inactivity or on sleep.
- **Credential protection** — saved account passwords are encrypted at rest
  with Electron `safeStorage` (macOS Keychain, Windows DPAPI, Linux Secret
  Service where available), falling back to plain text only if the OS store
  is unavailable.
- **Branded installers** — Atomic Mail icon and app name in the Dock, taskbar,
  app menu, About panel and installers.

## Run from source

Requires [Node.js](https://nodejs.org) 18+.

```bash
npm install
npm start
```

The app stores its data in the OS user-data folder (not in the project):

- macOS: `~/Library/Application Support/atomic-mail-manager/`
- Windows: `%APPDATA%\atomic-mail-manager\`
- Linux: `~/.config/atomic-mail-manager/`

Saved login sessions, `custom-accounts.json`, notes, `security.json` and
export files stay on your computer; the app has no backend server and sends
no telemetry.

## Packaging

```bash
CSC_IDENTITY_AUTO_DISCOVERY=false npm run dist:mac    # DMG + PKG
CSC_IDENTITY_AUTO_DISCOVERY=false npm run dist:win    # Windows NSIS
CSC_IDENTITY_AUTO_DISCOVERY=false npm run dist:linux  # AppImage + deb
```

Artifacts are written to `dist/`. The bundled installer wizard artwork,
license text, icons and DMG background live in `build/` and `assets/`.

## Project layout

- `main.js` — Electron main process (window, sessions, IPC, encryption, app lock)
- `preload.js` — context-isolated renderer bridge
- `index.html`, `styles.css`, `app.js` — interface and webview/account logic
- `assets/` — Atomic Mail app icon
- `build/` — installer assets and license page text
- `SKILL.md` — example Atomic Mail account-creation skill for Muse AI
- `tests/ui-check.mjs` — legacy UI acceptance checks
- `docs/superpowers/` — original design notes

## Security notes

- Account passwords are encrypted with the OS credential store when available.
  Anyone with access to your OS user account and app data may still be able
  to decrypt them; use OS login security and App Lock.
- App Lock is a UI lock and a gate for the app's interface, not full disk
  encryption.
- Never share your `custom-accounts.json`, `security.json` or exported backup
  files with anyone.
- On macOS ad-hoc signed builds, the Keychain item is tied to the app's code
  hash; see [PACKAGING.md](PACKAGING.md) for signing and update notes.

## License

[MIT](LICENSE) © Atomic Mail Manager contributors.
