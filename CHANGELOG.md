# Changelog

All notable changes to Atomic Mail Manager are documented here.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/)
and this project adheres to [Semantic Versioning](https://semver.org/).

## [1.0.0] — 2026-12-17

First public open-source release.

### Added

- Multi-account Atomic Mail desktop manager with one persistent session per account
- Background auto-login queue (two accounts at a time; click a queued account to jump the queue)
- Search by email, alias and private notes; keyboard navigation and `Cmd/Ctrl+K` search focus
- Account add/import/export, edit password & notes, delete with confirmation
- App Lock with scrypt-hashed master password, lock on startup and inactivity auto-lock
- Credential encryption at rest using Electron `safeStorage`
- Branded installers: macOS universal DMG + PKG wizard, Windows NSIS setup wizard, Ubuntu `.deb` + AppImage
- MIT License, README with screenshots, packaging guide and security policy

### Fixed

- Startup queue navigation now waits for each placeholder webview to be ready, so the first two accounts no longer stay stuck on "Loading…"
- Existing accounts, sessions, notes and App Lock settings are preserved across installation

[1.0.0]: https://github.com/SAZZAD-404/atomic-mail-manager/releases/tag/v1.0.0
