const { app, BrowserWindow, shell, ipcMain, Menu, clipboard, session, nativeImage, safeStorage } = require('electron');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
// accounts.json is optional: if the file is missing (removed by the user) the
// app still starts and shows only the accounts added from the Add Account page.
const seedAccounts = (() => {
  try {
    const list = require('./accounts.json');
    return Array.isArray(list) ? list : [];
  } catch (_) {
    return [];
  }
})();
const isMac = process.platform === 'darwin';

// Display name shown in the app menu, About panel and dialogs. The userData
// folder path is pinned to the original 'atomic-mail-manager' folder first so
// existing custom accounts/sessions keep loading after the rename.
const APP_DISPLAY_NAME = 'Atomic Mail Manager';
const LEGACY_USER_DATA_DIR = path.join(app.getPath('appData'), 'atomic-mail-manager');
try {
  app.setPath('userData', LEGACY_USER_DATA_DIR);
} catch (_) {}
app.setName(APP_DISPLAY_NAME);

// Atomic Mail app icon (deliver a 512x512 PNG; macOS dock wants it after ready
// and Windows/Linux want the icon option on the BrowserWindow).
function appIconPath() {
  const png = path.join(__dirname, 'assets', 'icon.png');
  if (fs.existsSync(png)) return png;
  const icns = path.join(__dirname, 'assets', 'icon.icns');
  return fs.existsSync(icns) ? icns : null;
}

// Accounts added from the in-app "Add Account" page (manual form or file
// import) are stored in userData/custom-accounts.json on this computer only.
// Credentials (email + password) are persisted so auto-login keeps working
// across restarts, just like the seed accounts in accounts.json.
let customAccounts = [];
// Seed accounts removed from the sidebar are remembered here so they stay
// deleted across restarts without touching the bundled accounts.json.
let removedSeedEmails = [];

function customAccountsPath() {
  return path.join(app.getPath('userData'), 'custom-accounts.json');
}

function removedSeedPath() {
  return path.join(app.getPath('userData'), 'removed-seed-accounts.json');
}

function loadRemovedSeedEmails() {
  try {
    const raw = JSON.parse(fs.readFileSync(removedSeedPath(), 'utf8'));
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((e) => typeof e === 'string' && e.trim())
      .map((e) => e.trim().toLowerCase());
  } catch (_) {
    return [];
  }
}

function persistRemovedSeedEmails() {
  const file = removedSeedPath();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(removedSeedEmails, null, 2) + '\n', 'utf8');
  fs.renameSync(tmp, file);
}

function defaultPartitionFor(email) {
  const hash = require('crypto').createHash('sha1').update(email).digest('hex').slice(0, 16);
  return 'persist:atomic-custom-' + hash;
}

// Passwords saved to custom-accounts.json are encrypted with the operating
// system keychain (Electron safeStorage) before being written to disk. If the
// system keychain is unavailable they fall back to plain text so the app keeps
// working on every machine. In-memory accounts always hold plain credentials
// for auto-login and export.
const ENC_PREFIX = 'enc:v1:';

function encryptionAvailable() {
  try {
    return safeStorage.isEncryptionAvailable();
  } catch (_) {
    return false;
  }
}

function encryptPassword(plain) {
  const value = typeof plain === 'string' ? plain : '';
  if (!value) return '';
  if (value.startsWith(ENC_PREFIX)) return value;
  try {
    if (encryptionAvailable()) {
      return ENC_PREFIX + safeStorage.encryptString(value).toString('base64');
    }
  } catch (_) {}
  return value;
}

function decryptPassword(stored) {
  const value = typeof stored === 'string' ? stored : '';
  if (!value.startsWith(ENC_PREFIX)) return value;
  try {
    if (encryptionAvailable()) {
      return safeStorage.decryptString(Buffer.from(value.slice(ENC_PREFIX.length), 'base64'));
    }
  } catch (_) {}
  return value;
}

function sanitizeCustomAccount(acc) {
  if (!acc || typeof acc !== 'object') return null;
  const email = typeof acc.email === 'string' ? acc.email.trim().toLowerCase() : '';
  const password = typeof acc.password === 'string' ? acc.password : '';
  if (!email || !email.includes('@') || !password) return null;
  const rawPartition = typeof acc.partition === 'string' ? acc.partition.trim() : '';
  const partition = rawPartition.startsWith('persist:') ? rawPartition : defaultPartitionFor(email);
  const aliases = Array.isArray(acc.aliases)
    ? acc.aliases
        .filter((a) => typeof a === 'string' && a.trim())
        .map((a) => a.trim().toLowerCase())
    : [];
  const note = typeof acc.note === 'string' ? acc.note.trim().slice(0, 300) : '';
  return { email, password, aliases, partition, note };
}

function loadCustomAccounts() {
  try {
    const raw = JSON.parse(fs.readFileSync(customAccountsPath(), 'utf8'));
    if (!Array.isArray(raw)) return [];
    const seedEmails = new Set(seedAccounts.map((a) => a.email.toLowerCase()));
    const seen = new Set();
    const list = [];
    for (const item of raw) {
      if (!item || typeof item !== 'object') continue;
      const decrypted = { ...item, password: decryptPassword(item.password) };
      const clean = sanitizeCustomAccount(decrypted);
      if (!clean || seedEmails.has(clean.email) || seen.has(clean.email)) continue;
      seen.add(clean.email);
      list.push(clean);
    }
    return list;
  } catch (_) {
    return [];
  }
}

function persistCustomAccounts() {
  const file = customAccountsPath();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = file + '.tmp';
  const onDisk = customAccounts.map((acc) => ({
    ...acc,
    password: encryptPassword(acc.password)
  }));
  fs.writeFileSync(tmp, JSON.stringify(onDisk, null, 2) + '\n', 'utf8');
  fs.renameSync(tmp, file);
}

// Encrypt any legacy plain-text passwords in custom-accounts.json right away
// (first launch after updating, or when the system keychain becomes available).
function migrateCustomAccountsEncryption() {
  try {
    if (!encryptionAvailable() || !customAccounts.length) return;
    const raw = JSON.parse(fs.readFileSync(customAccountsPath(), 'utf8'));
    if (!Array.isArray(raw)) return;
    const hasPlain = raw.some(
      (a) => a && typeof a.password === 'string' && a.password && !a.password.startsWith(ENC_PREFIX)
    );
    if (hasPlain) persistCustomAccounts();
  } catch (_) {}
}

// The renderer is sandboxed, so preload.js cannot require local JSON files.
// Serve the merged account list (seed + saved custom) over IPC instead.
// Each seed account carries a stable partition derived from its original
// accounts.json position, so deleting an account never shifts another
// account onto the wrong login session.
function currentAccountsList() {
  const removed = new Set(removedSeedEmails);
  const seeds = [];
  seedAccounts.forEach((acc, index) => {
    if (removed.has(acc.email.toLowerCase())) return;
    seeds.push({
      ...acc,
      partition: acc.partition || 'persist:atomic-' + String(index + 1).padStart(2, '0')
    });
  });
  return [...seeds, ...customAccounts];
}

ipcMain.on('accounts:get', (event) => {
  event.returnValue = currentAccountsList();
});

ipcMain.handle('accounts:save-custom', (_event, account) => {
  const clean = sanitizeCustomAccount(account);
  if (!clean) return { ok: false, error: 'Invalid account data' };
  const exists = [...seedAccounts, ...customAccounts]
    .some((a) => a.email.toLowerCase() === clean.email);
  if (exists) return { ok: false, error: 'Account already exists' };
  customAccounts.push(clean);
  try {
    persistCustomAccounts();
  } catch (err) {
    customAccounts.pop();
    return { ok: false, error: (err && err.message) || 'Could not write custom-accounts.json' };
  }
  return { ok: true, account: clean };
});

ipcMain.handle('accounts:update', (_event, patch) => {
  const data = patch && typeof patch === 'object' ? patch : {};
  const email = typeof data.email === 'string' ? data.email.trim().toLowerCase() : '';
  if (!email) return { ok: false, error: 'Invalid account' };
  const idx = customAccounts.findIndex((a) => a.email === email);
  if (idx === -1) return { ok: false, error: 'Account not found' };
  const current = customAccounts[idx];
  const nextPassword = typeof data.password === 'string' ? data.password : current.password;
  if (!nextPassword) return { ok: false, error: 'Password cannot be empty' };
  const nextNote = typeof data.note === 'string'
    ? data.note.trim().slice(0, 300)
    : (current.note || '');
  const updated = { ...current, password: nextPassword, note: nextNote };
  customAccounts[idx] = updated;
  try {
    persistCustomAccounts();
  } catch (err) {
    customAccounts[idx] = current;
    return { ok: false, error: (err && err.message) || 'Could not update custom-accounts.json' };
  }
  return {
    ok: true,
    account: { ...updated, aliases: Array.isArray(updated.aliases) ? updated.aliases.slice() : [] }
  };
});

ipcMain.handle('accounts:delete', async (_event, rawEmail) => {
  const email = typeof rawEmail === 'string' ? rawEmail.trim().toLowerCase() : '';
  if (!email) return { ok: false, error: 'Invalid account' };
  let partition = '';

  const customIdx = customAccounts.findIndex((a) => a.email === email);
  if (customIdx !== -1) {
    const prev = customAccounts.slice();
    partition = customAccounts[customIdx].partition || '';
    customAccounts.splice(customIdx, 1);
    try {
      persistCustomAccounts();
    } catch (err) {
      customAccounts = prev;
      return { ok: false, error: (err && err.message) || 'Could not update custom-accounts.json' };
    }
  } else {
    const seedIndex = seedAccounts.findIndex((a) => a.email.toLowerCase() === email);
    if (seedIndex === -1) return { ok: false, error: 'Account not found' };
    partition = 'persist:atomic-' + String(seedIndex + 1).padStart(2, '0');
    if (!removedSeedEmails.includes(email)) {
      const prev = removedSeedEmails.slice();
      removedSeedEmails.push(email);
      try {
        persistRemovedSeedEmails();
      } catch (err) {
        removedSeedEmails = prev;
        return { ok: false, error: (err && err.message) || 'Could not save removed accounts' };
      }
    }
  }

  // Wipe the deleted account's saved login session/cookies.
  if (partition) {
    try {
      await session.fromPartition(partition).clearStorageData();
    } catch (_) {}
  }
  return { ok: true, email, partition };
});

// ---------- App lock (master password) + at-rest credential protection ----------
const DEFAULT_SECURITY = {
  passwordSet: false,
  salt: '',
  hash: '',
  autoLockMinutes: 0,
  lockOnStart: true
};
let securityConfig = { ...DEFAULT_SECURITY };
let appLocked = false;

function securityPath() {
  return path.join(app.getPath('userData'), 'security.json');
}

function loadSecurityConfig() {
  try {
    const raw = JSON.parse(fs.readFileSync(securityPath(), 'utf8'));
    if (!raw || typeof raw !== 'object') return { ...DEFAULT_SECURITY };
    const minutes = [0, 5, 15, 30].includes(Number(raw.autoLockMinutes))
      ? Number(raw.autoLockMinutes)
      : 0;
    return {
      passwordSet: !!raw.passwordSet && typeof raw.salt === 'string' && typeof raw.hash === 'string',
      salt: typeof raw.salt === 'string' ? raw.salt : '',
      hash: typeof raw.hash === 'string' ? raw.hash : '',
      autoLockMinutes: minutes,
      lockOnStart: raw.lockOnStart !== false
    };
  } catch (_) {
    return { ...DEFAULT_SECURITY };
  }
}

function persistSecurityConfig() {
  const file = securityPath();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(securityConfig, null, 2) + '\n', 'utf8');
  fs.renameSync(tmp, file);
}

function hashMasterPassword(password, salt) {
  return crypto.scryptSync(String(password), String(salt), 64).toString('hex');
}

function verifyMasterPassword(password) {
  if (!securityConfig.passwordSet) return true;
  if (typeof password !== 'string' || !password) return false;
  try {
    const expected = Buffer.from(securityConfig.hash, 'hex');
    const actual = crypto.scryptSync(password, securityConfig.salt, 64);
    return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
  } catch (_) {
    return false;
  }
}

ipcMain.on('security:status', (event) => {
  event.returnValue = {
    passwordSet: securityConfig.passwordSet,
    locked: appLocked,
    autoLockMinutes: securityConfig.autoLockMinutes,
    lockOnStart: securityConfig.lockOnStart,
    encryptionAvailable: encryptionAvailable()
  };
});

ipcMain.handle('security:unlock', (_event, password) => {
  if (!securityConfig.passwordSet) {
    appLocked = false;
    return { ok: true };
  }
  if (!verifyMasterPassword(password)) {
    return { ok: false, error: 'Incorrect master password' };
  }
  appLocked = false;
  return { ok: true };
});

ipcMain.handle('security:lock', () => {
  if (!securityConfig.passwordSet) return { ok: false, error: 'App lock is not enabled' };
  appLocked = true;
  return { ok: true, locked: true };
});

ipcMain.handle('security:set-password', (_event, payload) => {
  const data = payload && typeof payload === 'object' ? payload : {};
  if (securityConfig.passwordSet && !verifyMasterPassword(data.currentPassword)) {
    return { ok: false, error: 'Current password is incorrect' };
  }
  const next = typeof data.newPassword === 'string' ? data.newPassword : '';
  if (next.length < 6) {
    return { ok: false, error: 'New password must be at least 6 characters' };
  }
  const salt = crypto.randomBytes(16).toString('hex');
  securityConfig = {
    ...securityConfig,
    passwordSet: true,
    salt,
    hash: hashMasterPassword(next, salt)
  };
  try {
    persistSecurityConfig();
  } catch (err) {
    return { ok: false, error: (err && err.message) || 'Could not save security settings' };
  }
  appLocked = false;
  return { ok: true };
});

ipcMain.handle('security:remove-password', (_event, password) => {
  if (!securityConfig.passwordSet) return { ok: true };
  if (!verifyMasterPassword(password)) {
    return { ok: false, error: 'Current password is incorrect' };
  }
  securityConfig = { ...securityConfig, passwordSet: false, salt: '', hash: '', autoLockMinutes: 0 };
  try {
    persistSecurityConfig();
  } catch (err) {
    return { ok: false, error: (err && err.message) || 'Could not save security settings' };
  }
  appLocked = false;
  return { ok: true };
});

ipcMain.handle('security:set-autolock', (_event, minutes) => {
  const allowed = [0, 5, 15, 30];
  const mins = Number(minutes);
  if (!allowed.includes(mins)) return { ok: false, error: 'Invalid auto-lock value' };
  if (mins > 0 && !securityConfig.passwordSet) {
    return { ok: false, error: 'Enable app lock first' };
  }
  const prev = securityConfig;
  securityConfig = { ...securityConfig, autoLockMinutes: mins };
  try {
    persistSecurityConfig();
  } catch (err) {
    securityConfig = prev;
    return { ok: false, error: (err && err.message) || 'Could not save security settings' };
  }
  return { ok: true, autoLockMinutes: mins };
});

function csvEscape(value) {
  const text = String(value == null ? '' : value);
  return /[",\n\r]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
}

function exportTimestamp(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return (
    date.getFullYear() +
    pad(date.getMonth() + 1) +
    pad(date.getDate()) +
    '-' +
    pad(date.getHours()) +
    pad(date.getMinutes()) +
    pad(date.getSeconds())
  );
}

// Export the current account list to the user's Downloads folder. Returns
// { ok, path, count, format } so the renderer can show the saved file name.
ipcMain.handle('accounts:export', async (_event, options) => {
  const opts = options && typeof options === 'object' ? options : {};
  const format = ['json', 'csv', 'txt'].includes(opts.format) ? opts.format : 'json';
  const includePasswords = opts.includePasswords !== false;
  const list = currentAccountsList();
  if (!list.length) return { ok: false, error: 'No accounts to export' };

  let content = '';
  if (format === 'json') {
    const rows = list.map((acc) => {
      const row = { email: acc.email };
      if (includePasswords) row.password = acc.password || '';
      if (Array.isArray(acc.aliases) && acc.aliases.length) row.aliases = acc.aliases;
      return row;
    });
    content = JSON.stringify(rows, null, 2) + '\n';
  } else if (format === 'csv') {
    const lines = [includePasswords ? 'email,password' : 'email'];
    for (const acc of list) {
      lines.push(
        includePasswords
          ? csvEscape(acc.email) + ',' + csvEscape(acc.password || '')
          : csvEscape(acc.email)
      );
    }
    content = lines.join('\n') + '\n';
  } else {
    const lines = list.map((acc) =>
      includePasswords ? acc.email + ',' + (acc.password || '') : acc.email
    );
    content = lines.join('\n') + '\n';
  }

  try {
    const downloads = app.getPath('downloads');
    fs.mkdirSync(downloads, { recursive: true });
    const base = 'atomic-accounts-' + exportTimestamp();
    let target = path.join(downloads, base + '.' + format);
    for (let n = 1; fs.existsSync(target); n += 1) {
      target = path.join(downloads, base + '-' + n + '.' + format);
    }
    fs.writeFileSync(target, content, 'utf8');
    return { ok: true, path: target, count: list.length, format };
  } catch (err) {
    return { ok: false, error: (err && err.message) || 'Could not write export file' };
  }
});

ipcMain.on('window:is-fullscreen', (event) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  event.returnValue = !!(win && win.isFullScreen());
});

ipcMain.on('window:set-title', (event, title) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  if (!win) return;
  const text = typeof title === 'string' && title.trim() ? title.trim().slice(0, 140) : 'Atomic Mail Manager';
  win.setTitle(text);
});

// User Guide prompt copy button: the renderer is sandboxed, so copy through
// the main process clipboard instead of relying on file:// permissions.
ipcMain.handle('clipboard:write-text', (_event, text) => {
  if (typeof text !== 'string' || !text.trim() || text.length > 200000) return false;
  clipboard.writeText(text);
  return true;
});

// Bundled Muse AI skill file (SKILL.md): shown in the User Guide and saved to
// the user's Downloads folder on demand. The renderer is sandboxed, so both
// read and write go through the main process.
const SKILL_FILE = path.join(__dirname, 'SKILL.md');

function readSkillFile() {
  try {
    return fs.readFileSync(SKILL_FILE, 'utf8');
  } catch (_) {
    return '';
  }
}

ipcMain.on('skill:get', (event) => {
  event.returnValue = readSkillFile();
});

ipcMain.handle('skill:download', () => {
  const content = readSkillFile();
  if (!content.trim()) return { ok: false, error: 'Skill file not found' };
  try {
    const dir = app.getPath('downloads');
    fs.mkdirSync(dir, { recursive: true });
    let target = path.join(dir, 'SKILL.md');
    for (let n = 1; fs.existsSync(target); n++) {
      target = path.join(dir, `SKILL (${n}).md`);
    }
    fs.writeFileSync(target, content, 'utf8');
    return { ok: true, path: target };
  } catch (err) {
    return { ok: false, error: (err && err.message) || 'Could not save the skill file' };
  }
});

// Right-click context menu for the app's web contents. Works inside the
// embedded Atomic Mail pages (webview guests) as well as the app shell.
// `isWebview` adds browser navigation items (Back / Forward / Reload) to the
// menu; link, image, spellcheck and edit actions are shared.
function contextMenuTemplate(contents, params, isWebview) {
  const template = [];
  const flags = params.editFlags || {};
  const hasSelection = !!(params.selectionText && params.selectionText.trim());
  const separator = () => {
    if (!template.length || template[template.length - 1].type === 'separator') return;
    template.push({ type: 'separator' });
  };

  if (isWebview) {
    const nav = contents.navigationHistory;
    const canGoBack = nav && typeof nav.canGoBack === 'function' ? nav.canGoBack() : contents.canGoBack();
    const canGoForward = nav && typeof nav.canGoForward === 'function' ? nav.canGoForward() : contents.canGoForward();
    template.push(
      {
        label: 'Back',
        enabled: !!canGoBack,
        click: () => (nav && typeof nav.goBack === 'function' ? nav.goBack() : contents.goBack())
      },
      {
        label: 'Forward',
        enabled: !!canGoForward,
        click: () => (nav && typeof nav.goForward === 'function' ? nav.goForward() : contents.goForward())
      },
      { label: 'Reload', click: () => contents.reload() }
    );
    separator();
  }

  if (params.linkURL) {
    const link = params.linkURL;
    if (/^https?:\/\//i.test(link)) {
      template.push({ label: 'Open Link in Browser', click: () => shell.openExternal(link) });
      if (isWebview && link.startsWith('https://atomicmail.io/')) {
        template.push({ label: 'Open Link in App', click: () => contents.loadURL(link) });
      }
    } else if (/^mailto:/i.test(link)) {
      template.push({
        label: 'Send Email',
        click: () => shell.openExternal(link)
      });
    }
    template.push({
      label: 'Copy Link Address',
      click: () => clipboard.writeText(link.replace(/^mailto:/i, ''))
    });
    separator();
  }

  if (params.misspelledWord && Array.isArray(params.dictionarySuggestions) && params.dictionarySuggestions.length) {
    for (const suggestion of params.dictionarySuggestions.slice(0, 5)) {
      template.push({
        label: suggestion,
        click: () => contents.replaceMisspelling(suggestion)
      });
    }
    template.push({
      label: 'Add to Dictionary',
      click: () => {
        try { contents.session.addWordToSpellCheckerDictionary(params.misspelledWord); } catch (_) {}
      }
    });
    separator();
  }

  if (params.isEditable) {
    template.push(
      { label: 'Undo', enabled: flags.canUndo !== false, click: () => contents.undo() },
      { label: 'Redo', enabled: flags.canRedo !== false, click: () => contents.redo() },
      { type: 'separator' },
      { label: 'Cut', enabled: flags.canCut !== false && hasSelection, click: () => contents.cut() },
      { label: 'Copy', enabled: flags.canCopy !== false && hasSelection, click: () => contents.copy() },
      { label: 'Paste', enabled: flags.canPaste !== false, click: () => contents.paste() },
      { type: 'separator' },
      { label: 'Select All', enabled: flags.canSelectAll !== false, click: () => contents.selectAll() }
    );
  } else if (params.mediaType === 'image' && params.srcURL) {
    template.push(
      { label: 'Copy Image', click: () => contents.copyImageAt(params.x, params.y) },
      { label: 'Copy Image Address', click: () => clipboard.writeText(params.srcURL) }
    );
    separator();
    template.push(
      { label: 'Copy', enabled: flags.canCopy !== false && hasSelection, click: () => contents.copy() },
      { label: 'Select All', enabled: flags.canSelectAll !== false, click: () => contents.selectAll() }
    );
  } else {
    template.push(
      { label: 'Copy', enabled: flags.canCopy !== false && hasSelection, click: () => contents.copy() },
      { label: 'Select All', enabled: flags.canSelectAll !== false, click: () => contents.selectAll() }
    );
  }

  while (template.length && template[template.length - 1].type === 'separator') template.pop();
  return template;
}

function attachContextMenu(contents, isWebview) {
  contents.on('context-menu', (_event, params) => {
    const template = contextMenuTemplate(contents, params, isWebview);
    if (!template.length) return;
    const host = isWebview && contents.hostWebContents ? contents.hostWebContents : contents;
    const win = BrowserWindow.fromWebContents(host) || BrowserWindow.getFocusedWindow() || BrowserWindow.getAllWindows()[0];
    const menu = Menu.buildFromTemplate(template);
    menu.popup(win ? { window: win } : undefined);
  });
}

// Pause rendering of hidden account webviews so the visible mailbox and the
// sidebar stay responsive even when many accounts are loaded at once.
// Hidden webviews keep running their auto-login timers because background
// throttling is disabled; only their compositing/painting is skipped.
const { webContents } = require('electron');
let activeGuestId = 0;
function setGuestVisibleById(id, visible) {
  try {
    const guest = webContents.fromId(id);
    if (!guest || guest.isDestroyed()) return;
    if (typeof guest.setPaintingWhenHidden === 'function') {
      guest.setPaintingWhenHidden(!!visible);
    }
  } catch (_) {}
}

ipcMain.on('view:visibility', (_event, guestId, visible) => {
  const id = Number(guestId);
  if (!Number.isFinite(id) || id <= 0) return;
  if (visible) {
    const prev = activeGuestId;
    activeGuestId = id;
    if (prev && prev !== id) setGuestVisibleById(prev, false);
    setGuestVisibleById(id, true);
  } else {
    if (activeGuestId === id) activeGuestId = 0;
    setGuestVisibleById(id, false);
  }
});

function createWindow() {
  const win = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1000,
    minHeight: 650,
    autoHideMenuBar: true,
    backgroundColor: '#08090A',
    title: 'Atomic Mail Manager',
    icon: appIconPath() || undefined,
    // macOS: hide the native title bar and place the traffic lights centred in the
    // 52px top band, on the same row as the sidebar brand (Chrome tab-strip style).
    // Dragging is handled by the sidebar top row + toolbar in CSS.
    titleBarStyle: isMac ? 'hidden' : 'default',
    trafficLightPosition: isMac ? { x: 16, y: 18 } : undefined,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      webviewTag: true
    }
  });

  attachContextMenu(win.webContents, false);

  // Tell the renderer when the window enters/leaves macOS fullscreen so the
  // sidebar can drop the 80px traffic-light inset (fullscreen hides them).
  const sendFullscreen = (on) => {
    if (!win.isDestroyed()) win.webContents.send('window:fullscreen', !!on);
  };
  win.on('enter-full-screen', () => sendFullscreen(true));
  win.on('leave-full-screen', () => sendFullscreen(false));

  win.loadFile('index.html');

  // "Open in browser" in the toolbar calls window.open() from this window.
  // Open http(s) URLs in the system browser instead of a new Electron window.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
}

// Links opened from inside an account view:
// Atomic Mail pages stay inside the app, everything else opens in the normal browser.
app.on('web-contents-created', (_event, contents) => {
  if (contents.getType() === 'webview') {
    // Right-click menu inside the embedded email pages (copy/paste on inputs,
    // copy selected text, links, images, navigation).
    attachContextMenu(contents, true);
    // Hidden (not-yet-selected) accounts must keep running their login scripts
    // at full speed instead of being timer-throttled in the background.
    // While an account is not the visible one, its renderer is also put into
    // a low-priority state and its timers are slowed down heavily so the
    // visible mailbox + sidebar stay smooth even with many accounts loaded.
    contents.setBackgroundThrottling(false);
    // Hidden until the renderer marks it visible (saves paint work).
    try {
      if (typeof contents.setPaintingWhenHidden === 'function') {
        contents.setPaintingWhenHidden(false);
      } else if (typeof webContents.prototype.setPaintingWhenHidden !== 'function') {
        // Older Electron: keep rendering but still avoid throttling.
      }
    } catch (_) {}
    contents.setWindowOpenHandler(({ url }) => {
      if (url.startsWith('https://atomicmail.io/')) {
        contents.loadURL(url);
      } else if (/^https?:\/\//i.test(url)) {
        shell.openExternal(url);
      }
      return { action: 'deny' };
    });
  }
});

function buildAppMenu() {
  if (!isMac) {
    Menu.setApplicationMenu(null);
    return;
  }
  const template = [
    {
      label: APP_DISPLAY_NAME,
      submenu: [
        { label: 'About ' + APP_DISPLAY_NAME, role: 'about' },
        { type: 'separator' },
        { label: 'Services', role: 'services' },
        { type: 'separator' },
        { label: 'Hide ' + APP_DISPLAY_NAME, role: 'hide' },
        { label: 'Hide Others', role: 'hideOthers' },
        { label: 'Show All', role: 'unhide' },
        { type: 'separator' },
        { label: 'Quit ' + APP_DISPLAY_NAME, role: 'quit' }
      ]
    },
    {
      label: 'Edit',
      submenu: [
        { label: 'Undo', role: 'undo' },
        { label: 'Redo', role: 'redo' },
        { type: 'separator' },
        { label: 'Cut', role: 'cut' },
        { label: 'Copy', role: 'copy' },
        { label: 'Paste', role: 'paste' },
        { label: 'Select All', role: 'selectAll' }
      ]
    },
    {
      label: 'Window',
      submenu: [
        { label: 'Minimize', role: 'minimize' },
        { label: 'Zoom', role: 'zoom' },
        { label: 'Close', role: 'close' },
        { type: 'separator' },
        { label: 'Front', role: 'front' }
      ]
    }
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

app.whenReady().then(() => {
  securityConfig = loadSecurityConfig();
  appLocked = !!(securityConfig.passwordSet && securityConfig.lockOnStart);
  customAccounts = loadCustomAccounts();
  removedSeedEmails = loadRemovedSeedEmails();
  migrateCustomAccountsEncryption();
  // macOS dock icon: use the Atomic Mail app icon (assets/icon.png).
  if (isMac && app.dock) {
    try {
      const iconPath = appIconPath();
      if (iconPath) {
        const img = nativeImage.createFromPath(iconPath);
        if (!img.isEmpty()) app.dock.setIcon(img);
      }
    } catch (_) {}
  }
  if (isMac && typeof app.setAboutPanelOptions === 'function') {
    app.setAboutPanelOptions({
      applicationName: APP_DISPLAY_NAME,
      applicationVersion: app.getVersion(),
      copyright: 'Multi-account inbox for Atomic Mail',
      iconPath: appIconPath() || undefined
    });
  }
  buildAppMenu();
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
