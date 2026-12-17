# Atomic Mail Manager

**Open-source multi-account Atomic Mail desktop app for macOS, Windows and Linux.**

[![GitHub release](https://img.shields.io/github/v/release/SAZZAD-404/atomic-mail-manager?style=flat-square&label=release&color=22c55e)](https://github.com/SAZZAD-404/atomic-mail-manager/releases/latest)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](LICENSE)
[![Platforms](https://img.shields.io/badge/platforms-macOS%20%7C%20Windows%20%7C%20Linux-6b7280?style=flat-square)](#download)
[![Electron](https://img.shields.io/badge/Electron-33-47848f?style=flat-square&logo=electron&logoColor=white)](https://www.electronjs.org/)
[![Website](https://img.shields.io/badge/website-sazzad--404.github.io%2Fatomic--mail--manager-7c8cff?style=flat-square&logo=githubpages&logoColor=white)](https://sazzad-404.github.io/atomic-mail-manager/)
[![GitHub stars](https://img.shields.io/github/stars/SAZZAD-404/atomic-mail-manager?style=flat-square)](https://github.com/SAZZAD-404/atomic-mail-manager/stargazers)

Atomic Mail Manager is a free, open-source Electron desktop email manager that
keeps multiple **Atomic Mail** accounts signed in side by side. Every account
runs in its own persistent session, so you can switch inboxes instantly without
logging in and out.

> Not affiliated with or endorsed by Atomic Mail. "Atomic Mail" and its logo
> are trademarks of their respective owner and are used here for
> identification only.

## Contents

- [Screenshots](#screenshots)
- [Features](#features)
- [Download](#download)
- [Installation](#installation)
- [Security &amp; privacy](#security--privacy)
- [Run from source](#run-from-source)
- [Build installers](#build-installers)
- [Project structure](#project-structure)
- [FAQ](#faq)
- [Keywords &amp; tags](#keywords--tags)
- [Contributing](#contributing)
- [License](#license)

## Screenshots

![Atomic Mail Manager — Settings, App Lock and credential protection](docs/screenshots/settings-security.png)

| Edit account | App Lock screen |
| :---: | :---: |
| ![Edit account — private notes and password](docs/screenshots/edit-account.png) | ![Atomic Mail Manager App Lock screen](docs/screenshots/lock-screen.png) |

## Features

- **Multi-account inboxes** — each account runs in its own persistent session
  (`persist:atomic-*` partition) and stays signed in between launches.
- **Automatic background sign-in** — accounts sign in two at a time; click a
  queued account to load it immediately.
- **Fast sidebar** — search by email, alias or private notes; `Cmd/Ctrl+K`
  focuses search; live status dots show loading, queued, online and error states.
- **Account editing &amp; notes** — edit the saved password, add private notes
  and copy the email or password from the edit dialog.
- **Add, import &amp; export** — add accounts manually, import from a JSON file
  and export a local backup from Settings.
- **Safe deletion** — delete an account with a confirmation dialog; its saved
  session is cleared from disk.
- **App Lock** — optional master password stored as a salted scrypt hash,
  lock on startup, and auto-lock after 5, 15 or 30 minutes of inactivity or on
  system sleep.
- **Encrypted credentials** — saved account passwords are encrypted at rest
  using Electron `safeStorage` (macOS Keychain, Windows DPAPI, Linux Secret
  Service where available), with plain-text fallback only if the OS credential
  store is unavailable.
- **Polished desktop experience** — native app menu and context menu, branded
  Dock/taskbar icon and name, custom installer wizards, dark Graphite UI.
- **Local-first &amp; private** — no backend server, no analytics and no
  telemetry; account data stays on your computer.

## Download

Installers are attached to the [latest GitHub release](https://github.com/SAZZAD-404/atomic-mail-manager/releases/latest)
and presented on the project website: **https://sazzad-404.github.io/atomic-mail-manager/**.
All builds are free and open source under the [MIT License](LICENSE).

| Platform | File | Format |
| --- | --- | --- |
| macOS (Intel + Apple Silicon) | [Atomic-Mail-Manager-1.0.0-mac-universal.dmg](https://github.com/SAZZAD-404/atomic-mail-manager/releases/latest/download/Atomic-Mail-Manager-1.0.0-mac-universal.dmg) | DMG — drag to Applications |
| macOS (Intel + Apple Silicon) | [Atomic-Mail-Manager-1.0.0-mac-universal.pkg](https://github.com/SAZZAD-404/atomic-mail-manager/releases/latest/download/Atomic-Mail-Manager-1.0.0-mac-universal.pkg) | PKG — installer wizard |
| Windows 10/11 (x64) | [Atomic-Mail-Manager-Setup-1.0.0-x64.exe](https://github.com/SAZZAD-404/atomic-mail-manager/releases/latest/download/Atomic-Mail-Manager-Setup-1.0.0-x64.exe) | NSIS assisted installer |
| Ubuntu / Debian (x64) | [Atomic-Mail-Manager-1.0.0-linux-amd64.deb](https://github.com/SAZZAD-404/atomic-mail-manager/releases/latest/download/Atomic-Mail-Manager-1.0.0-linux-amd64.deb) | Debian package |
| Linux (x64) | [Atomic-Mail-Manager-1.0.0-linux-x86_64.AppImage](https://github.com/SAZZAD-404/atomic-mail-manager/releases/latest/download/Atomic-Mail-Manager-1.0.0-linux-x86_64.AppImage) | Portable AppImage |

SHA-256 checksums: [SHA256SUMS.txt](https://github.com/SAZZAD-404/atomic-mail-manager/releases/latest/download/SHA256SUMS.txt)

## Installation

### macOS

- **DMG:** open the `.dmg` and drag **Atomic Mail Manager** onto the
  **Applications** shortcut.
- **PKG wizard:** open the `.pkg` and follow Introduction → License →
  Installation Type → Install → Summary. It installs to `/Applications`.

The macOS app is universal (Intel + Apple Silicon). Builds are ad-hoc signed:
if Gatekeeper blocks a copy downloaded on another Mac, right-click the app →
**Open**, or allow it from **System Settings → Privacy & Security → Open Anyway**.

### Windows

Run `Atomic-Mail-Manager-Setup-1.0.0-x64.exe` and follow the assisted setup
wizard (license → install folder → finish). The installer creates Desktop and
Start Menu shortcuts and adds an uninstaller to Windows "Apps &amp; features".

Builds are not Authenticode-signed; if SmartScreen appears, choose
**More info → Run anyway**.

### Ubuntu / Linux

```bash
# Debian / Ubuntu package
sudo apt install ./Atomic-Mail-Manager-1.0.0-linux-amd64.deb

# Or run the portable AppImage
chmod +x Atomic-Mail-Manager-1.0.0-linux-x86_64.AppImage
./Atomic-Mail-Manager-1.0.0-linux-x86_64.AppImage
```

See [PACKAGING.md](PACKAGING.md) for installer details, build commands and
code-signing guidance.

## Security &amp; privacy

- **No server, no tracking.** Atomic Mail Manager does not operate a backend,
  does not collect analytics and does not transmit your credentials to the
  developer. Sign-in and mail traffic go directly between your computer and
  your email provider.
- **Credential encryption.** Saved account passwords are encrypted with
  Electron `safeStorage` before being written to `custom-accounts.json`
  (macOS Keychain, Windows DPAPI, Linux Secret Service where available).
- **App Lock.** The master password is never stored; only a salted scrypt
  hash is kept in `security.json`. Lock on startup and inactivity auto-lock
  are configurable from **Settings → Security**.
- **Local data locations:**
  - macOS: `~/Library/Application Support/atomic-mail-manager/`
  - Windows: `%APPDATA%\atomic-mail-manager\`
  - Linux: `~/.config/atomic-mail-manager/`
- **Exports contain credentials.** Treat exported account files and your
  app-data folder as sensitive and never share them.
- **Signing note.** Prebuilt installers are unsigned / ad-hoc signed. For
  public distribution without OS warnings, configure Apple Developer ID +
  notarization and a Windows Authenticode certificate — see
  [PACKAGING.md](PACKAGING.md).

Found a security issue? Please report it privately following
[SECURITY.md](SECURITY.md).

## Run from source

Requirements: [Node.js](https://nodejs.org) 18+ and npm.

```bash
git clone https://github.com/SAZZAD-404/atomic-mail-manager.git
cd atomic-mail-manager
npm install
npm start
```

On macOS, `npm start` launches the branded development app bundle so the Dock
name, menu and icon match the packaged app.

## Build installers

```bash
CSC_IDENTITY_AUTO_DISCOVERY=false npm run dist:mac    # DMG + PKG (universal)
CSC_IDENTITY_AUTO_DISCOVERY=false npm run dist:win    # Windows NSIS x64
CSC_IDENTITY_AUTO_DISCOVERY=false npm run dist:linux  # AppImage + deb x64
```

Artifacts are written to `dist/`. Builder resources (icons, installer artwork,
license page, DMG background) live in `build/` and `assets/`.

## Project structure

```text
atomic-mail-manager/
├── main.js                 Electron main process, sessions, IPC, encryption, app lock
├── preload.js              Context-isolated renderer bridge
├── index.html              Application shell and views
├── styles.css              Graphite design tokens and UI styles
├── app.js                  Sidebar, webviews, auto-login queue, settings logic
├── assets/                 Atomic Mail app icons
├── build/                  Installer icons, sidebar/header art, wizard HTML, license
├── docs/screenshots/       README screenshots
├── docs/superpowers/       Original design notes
├── tests/ui-check.mjs      Legacy UI acceptance checks
├── SKILL.md                Example Muse AI account-creation skill
└── PACKAGING.md            Packaging and installation guide
```

## FAQ

**Is Atomic Mail Manager free?**
Yes. It is open source under the [MIT License](LICENSE) — free to use, modify
and distribute.

**Does it work on Apple Silicon and Intel Macs?**
Yes. The DMG and PKG are universal binaries containing both `x86_64` and
`arm64` slices, and support macOS 10.15 or later.

**How many accounts can I add?**
There is no fixed limit. Each account gets its own persistent Electron
session, and background auto-login runs two accounts at a time so the app
stays responsive with many accounts.

**Where are my passwords stored?**
They are encrypted with your operating system's credential store via Electron
`safeStorage` and saved locally in `custom-accounts.json`. Nothing is sent to
any external server operated by this project.

**Why does macOS or Windows show a security warning on first launch?**
The builds are not signed with paid Apple Developer ID or Windows Authenticode
certificates yet. See the installation notes above and
[PACKAGING.md](PACKAGING.md) for the one-time bypass and signing instructions.

**Can I build it for my own platform?**
Yes — `npm run dist:mac`, `npm run dist:win` and `npm run dist:linux` build
the installers from source with electron-builder.

## Keywords &amp; tags

**Atomic Mail Manager** is a free, open-source **multi-account Atomic Mail
desktop client**, **Electron email manager** and **productivity app** for
**macOS** (Intel &amp; Apple Silicon), **Windows 10/11** and **Ubuntu/Linux**.
It is an alternative to logging in and out of multiple inboxes in a browser,
with persistent inbox sessions, automatic background sign-in, private notes,
App Lock and encrypted credentials. Download the **DMG**, **PKG** installer
wizard, **NSIS EXE** setup, **Debian `.deb`** package or portable **AppImage**
from the [latest release](https://github.com/SAZZAD-404/atomic-mail-manager/releases/latest).

`#AtomicMail` `#AtomicMailManager` `#EmailClient` `#EmailManager` `#InboxManager`
`#MultiAccount` `#AccountManager` `#Electron` `#DesktopApp` `#JavaScript`
`#CrossPlatform` `#macOS` `#AppleSilicon` `#Intel` `#Windows` `#Linux` `#Ubuntu`
`#Debian` `#AppImage` `#DMG` `#PKG` `#NSIS` `#OpenSource` `#MITLicense`
`#Security` `#AppLock` `#Privacy` `#LocalFirst` `#Productivity` `#ProductivityApp`
`#EmailAutomation` `#MultiInbox` `#DesktopEmailClient`

## Contributing

Contributions, bug reports and feature ideas are welcome. Please read
[CONTRIBUTING.md](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md)
before opening an issue or pull request.

- 🐛 [Report a bug](https://github.com/SAZZAD-404/atomic-mail-manager/issues/new?template=bug_report.yml)
- 💡 [Request a feature](https://github.com/SAZZAD-404/atomic-mail-manager/issues/new?template=feature_request.yml)
- ⭐ Star the repo if you find it useful

## License

[MIT](LICENSE) © Atomic Mail Manager contributors.

## Disclaimer

Atomic Mail Manager is an independent, community-built desktop client and is
not affiliated with, endorsed by or sponsored by Atomic Mail. "Atomic Mail"
and its logo are trademarks of their respective owner.
