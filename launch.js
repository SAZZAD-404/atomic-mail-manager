// Launch the app through the branded "Atomic Mail Manager.app" bundle so the
// macOS Dock, app menu and About panel show the proper app name (instead of
// the default "Electron"). Falls back to the stock Electron binary on other
// platforms or if the branded bundle is missing.
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const root = __dirname;
const args = process.argv.slice(2);
let electronBin;

if (process.platform === 'darwin') {
  const branded = path.join(
    root,
    'node_modules',
    'electron',
    'dist',
    'Atomic Mail Manager.app',
    'Contents',
    'MacOS',
    'Electron'
  );
  electronBin = fs.existsSync(branded)
    ? branded
    : require('electron'); // resolves to the stock Electron binary
} else if (process.platform === 'win32') {
  const branded = path.join(root, 'node_modules', 'electron', 'dist', 'Atomic Mail Manager.exe');
  electronBin = fs.existsSync(branded) ? branded : require('electron');
} else {
  const branded = path.join(root, 'node_modules', 'electron', 'dist', 'atomic-mail-manager');
  electronBin = fs.existsSync(branded) ? branded : require('electron');
}

const env = { ...process.env };
delete env.ELECTRON_RUN_AS_NODE;

const child = spawn(electronBin, [root, ...args], {
  stdio: 'inherit',
  env
});
child.on('exit', (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  else process.exit(code == null ? 0 : code);
});
