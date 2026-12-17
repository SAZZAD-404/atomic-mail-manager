# Security Policy

## Supported versions

| Version | Supported |
| --- | --- |
| 1.0.x | ✅ |
| < 1.0 | ❌ |

## Reporting a vulnerability

Please **do not** open a public issue for security vulnerabilities, especially
anything involving credential encryption, App Lock, exported backups or local
session storage.

Report security issues privately using GitHub's
[private vulnerability reporting](https://github.com/SAZZAD-404/atomic-mail-manager/security/advisories/new)
(Security tab → Advisories → Report a vulnerability).

Include as much as possible:

- affected version and operating system;
- a clear description of the issue and impact;
- steps to reproduce (use dummy accounts only);
- any suggested fix or mitigation.

Please never include real passwords, master passwords, seeds or exported
account backups in a report. You will receive an acknowledgement as soon as
possible, and a fix will be coordinated before public disclosure.

## Security model (summary)

- Account passwords are encrypted at rest with Electron `safeStorage` when the
  operating system credential store is available.
- App Lock hashes the master password with scrypt and a random salt; the
  password itself is never written to disk.
- No backend server or telemetry is included in the app.
- Exported account files contain credentials in readable form; treat them as
  sensitive.

## Out of scope

- Issues requiring an already-compromised OS user account or unlocked keychain.
- Signature/Gatekeeper/SmartScreen warnings from the intentionally unsigned
  community builds.
