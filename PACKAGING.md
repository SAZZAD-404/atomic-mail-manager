# Packaging & Installation

Atomic Mail Manager is packaged with **electron-builder** (v26) for macOS
(Intel + Apple Silicon), Windows (x64) and Ubuntu/Linux (x64).

## Ready-made installers

Prebuilt installers are attached to the [latest GitHub release](../../releases/latest)
and can also be produced locally in `dist/` with the commands below.

| Platform | File | Type / Size |
| --- | --- | --- |
| macOS (Intel + Apple Silicon) | `Atomic-Mail-Manager-1.0.0-mac-universal.dmg` | Drag-to-Applications DMG, universal, 176 MB |
| macOS (Intel + Apple Silicon) | `Atomic-Mail-Manager-1.0.0-mac-universal.pkg` | Step-by-step PKG installer, universal, 175 MB |
| Windows 10/11 (x64) | `Atomic-Mail-Manager-Setup-1.0.0-x64.exe` | NSIS assisted installer wizard, 85 MB |
| Ubuntu / Debian (x64) | `Atomic-Mail-Manager-1.0.0-linux-amd64.deb` | Debian package, 103 MB |
| Ubuntu / Linux (x64) | `Atomic-Mail-Manager-1.0.0-linux-x86_64.AppImage` | Portable AppImage, 105 MB |

Checksums are in `dist/SHA256SUMS.txt`.

## Installation experience

### macOS — PKG installer
Open `Atomic-Mail-Manager-1.0.0-mac-universal.pkg` and follow the normal
macOS Installer wizard:

1. **Introduction** — branded Atomic Mail welcome screen
2. **License** — MIT license (`build/license.txt`)
3. **Installation Type** — installs for all users into `/Applications`
   (the running app is closed automatically before installing)
4. **Installation** — copies **Atomic Mail Manager.app**
5. **Summary** — branded completion screen

The app is installed to `/Applications/Atomic Mail Manager.app` with
`CFBundleName` / `CFBundleDisplayName` = **Atomic Mail Manager** and the
Atomic Mail icon, so the Dock name, app menu, About panel and icon stay
permanent after installation.

### macOS — DMG
Open `Atomic-Mail-Manager-1.0.0-mac-universal.dmg` and drag **Atomic Mail
Manager** onto the **Applications** shortcut in the folder window.

### Windows — Setup EXE
Run `Atomic-Mail-Manager-Setup-1.0.0-x64.exe`:

- Assisted NSIS wizard (not a silent one-click installer)
- License agreement page (MIT license, `build/license.txt`)
- Folder selection page (default per-user install, no admin required, can
  change folder)
- Creates **Desktop** and **Start Menu** shortcuts
- Branded installer sidebar and header (Atomic Mail artwork)
- **Finish** page with **Run Atomic Mail Manager** checked
- Uninstaller is added to Windows "Apps & features"; app data is kept on
  uninstall by default

### Ubuntu / Debian
```bash
sudo apt install ./Atomic-Mail-Manager-1.0.0-linux-amd64.deb
```
or install with the graphical package installer. It adds an application
menu entry, icon and `atomic-mail-manager` launcher under
`/opt/Atomic Mail Manager/`.

### Linux AppImage
```bash
chmod +x Atomic-Mail-Manager-1.0.0-linux-x86_64.AppImage
./Atomic-Mail-Manager-1.0.0-linux-x86_64.AppImage
```

## Build from source

Requires Node.js + npm on macOS (cross-builds Windows and Linux targets on
macOS; Linux `deb` uses `gz` compression because the macOS host has no `xz`
binary).

```bash
npm install
CSC_IDENTITY_AUTO_DISCOVERY=false npm run dist:mac    # DMG + PKG (universal)
CSC_IDENTITY_AUTO_DISCOVERY=false npm run dist:win    # NSIS x64
CSC_IDENTITY_AUTO_DISCOVERY=false npm run dist:linux  # AppImage + deb x64
```

All output goes to `dist/`. Branding assets live in `build/`:

- `icon.icns`, `icon.ico`, `icons/` — platform icons using the Atomic Mail logo
- `dmg-background.png` — branded DMG background (540×380)
- `installerSidebar.png/.bmp`, `installerHeader.png/.bmp` — Windows NSIS art
- `welcome.html`, `conclusion.html` — macOS PKG Introduction and Summary
- `license.txt` — MIT license text shown in PKG and Windows installers

## Code signing / Gatekeeper / SmartScreen

These builds use **ad-hoc signing** on macOS (`identity: "-"`) and are
**not code-signed** on Windows (no Developer ID / Authenticode certificate
is configured in this project).

- On the build Mac, the app in `/Applications` opens normally.
- If a Mac build is downloaded or copied to another Mac, Gatekeeper may block
  it on first launch: right-click the app → **Open**, or allow it in
  **System Settings → Privacy & Security → Open Anyway**.
- On Windows, SmartScreen may show "Windows protected your PC" on first run;
  choose **More info → Run anyway**.
- For public distribution without warnings, configure an Apple Developer ID
  certificate + notarization and a Windows Authenticode certificate in the
  electron-builder configuration.

## App data locations

The installed app keeps the same user-data folder as the development app so
existing accounts, sessions, notes and App Lock settings carry over:

- macOS: `~/Library/Application Support/atomic-mail-manager/`
- Windows: `%APPDATA%\atomic-mail-manager\`
- Linux: `~/.config/atomic-mail-manager/`

Account passwords are encrypted with Electron `safeStorage` (macOS Keychain,
Windows DPAPI, Linux Secret Service where available). On macOS ad-hoc
signed builds, the Keychain item is tied to the app's code hash, so a rebuilt
ad-hoc binary may need to be re-signed with the same identity (or use a
Developer ID) to keep reading credentials created by an older build.

## License

This project and its installers are released under the [MIT License](LICENSE).
The bundled "Atomic Mail" name and logo are trademarks of their respective
owner and are included for product identification only.
