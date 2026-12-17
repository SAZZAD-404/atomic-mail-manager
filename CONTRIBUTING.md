# Contributing to Atomic Mail Manager

Thanks for taking the time to improve Atomic Mail Manager! 🎉

## Ways to contribute

- Report bugs with steps to reproduce and your OS version.
- Suggest features or UI improvements through a feature request issue.
- Improve documentation, screenshots or installer resources.
- Submit focused pull requests that fix a bug or add a well-scoped feature.

## Development setup

Requirements: Node.js 18+ and npm.

```bash
git clone https://github.com/SAZZAD-404/atomic-mail-manager.git
cd atomic-mail-manager
npm install
npm start
```

To test the packaged macOS app behaviour:

```bash
npm run dist:mac
```

## Pull request checklist

- [ ] The change is focused and has a clear description.
- [ ] `for f in main.js preload.js app.js launch.js; do node --check "$f"; done` passes.
- [ ] `package.json` remains valid JSON and the MIT license metadata is untouched.
- [ ] UI changes include before/after screenshots or a short screen recording.
- [ ] No personal account data, credentials, tokens or machine-specific paths are committed.
- [ ] Documentation (`README.md`, `PACKAGING.md`) is updated when behaviour changes.

## Code style

- Keep the existing vanilla JS / HTML / CSS style; no build step is required for the renderer.
- Respect context isolation: renderer code talks to the main process only through `preload.js`.
- Never log passwords, master passwords or decrypted credentials.
- Follow the existing naming conventions and keep user-facing English consistent.

## Reporting security issues

Do **not** open a public issue for credential-handling or App Lock vulnerabilities.
Follow [SECURITY.md](SECURITY.md) instead.

By contributing, you agree that your contributions are licensed under the
project's [MIT License](LICENSE) and that you will follow the
[Code of Conduct](CODE_OF_CONDUCT.md).
