const accounts = (window.atomicAccounts || []).map((acc) => ({
  ...acc,
  aliases: Array.isArray(acc.aliases) ? acc.aliases.slice() : [],
  note: typeof acc.note === 'string' ? acc.note : ''
}));
const SIGN_IN_URL = 'https://atomicmail.io/app/auth/sign-in';

const isMac = /Mac/i.test(navigator.platform || navigator.userAgent || '');
if (isMac) document.documentElement.classList.add('mac');
const MOD = isMac ? '⌘' : 'Ctrl';

// In macOS fullscreen the traffic lights hide, so the sidebar drops its 80px
// left inset and the brand aligns with the rest of the sidebar.
function applyFullscreenClass(isFullscreen) {
  document.documentElement.classList.toggle('fullscreen', !!isFullscreen);
}
if (window.atomicAPI) {
  try {
    if (typeof window.atomicAPI.isFullscreen === 'function') {
      applyFullscreenClass(window.atomicAPI.isFullscreen());
    }
    if (typeof window.atomicAPI.onFullscreenChange === 'function') {
      window.atomicAPI.onFullscreenChange(applyFullscreenClass);
    }
  } catch (_) {}
}

const listEl = document.getElementById('account-list');
const searchEl = document.getElementById('search');
const viewsEl = document.getElementById('views');
const emptyEl = document.getElementById('empty-state');
const currentEmailEl = document.getElementById('current-email');
const toastEl = document.getElementById('toast');
const guidePageEl = document.getElementById('guide-page');
const guideNavEl = document.getElementById('open-guide');
const downloadSkillBtnEl = document.getElementById('download-skill');
const settingsPageEl = document.getElementById('settings-page');
const settingsNavEl = document.getElementById('open-settings');
const settingsTabAddEl = document.getElementById('settings-tab-add');
const settingsTabExportEl = document.getElementById('settings-tab-export');
const settingsTabSecurityEl = document.getElementById('settings-tab-security');
const settingsAddPanelEl = document.getElementById('settings-add-panel');
const settingsExportPanelEl = document.getElementById('settings-export-panel');
const settingsSecurityPanelEl = document.getElementById('settings-security-panel');
const securityCurrentWrapEl = document.getElementById('security-current-wrap');
const securityCurrentPasswordEl = document.getElementById('security-current-password');
const securityNewPasswordEl = document.getElementById('security-new-password');
const securityConfirmPasswordEl = document.getElementById('security-confirm-password');
const securityErrorEl = document.getElementById('security-error');
const securitySuccessEl = document.getElementById('security-success');
const securitySetBtnEl = document.getElementById('security-set-password');
const securitySetLabelEl = document.getElementById('security-set-label');
const securityLockNowBtnEl = document.getElementById('security-lock-now');
const securityRemoveBtnEl = document.getElementById('security-remove-password');
const securityAutolockEl = document.getElementById('security-autolock');
const securityLockStatusEl = document.getElementById('security-lock-status');
const securityLockDotEl = document.getElementById('security-lock-dot');
const securityEncBadgeEl = document.getElementById('security-enc-badge');
const securityEncStatusEl = document.getElementById('security-encryption-status');
const securityOpenExportEl = document.getElementById('security-open-export');
const exportCountEl = document.getElementById('export-count');
const exportFormatEls = Array.from(document.querySelectorAll('.export-format'));
const exportIncludePasswordsEl = document.getElementById('export-include-passwords');
const exportErrorEl = document.getElementById('export-error');
const exportSuccessEl = document.getElementById('export-success');
const exportSubmitEl = document.getElementById('export-submit');
const exportPreviewEl = document.getElementById('export-preview');
const exportPreviewFileEl = document.getElementById('export-preview-file');
const addFormEl = document.getElementById('add-account-form');
const addEmailEl = document.getElementById('add-email');
const addPasswordEl = document.getElementById('add-password');
const addTogglePasswordEl = document.getElementById('toggle-add-password');
const addFormErrorEl = document.getElementById('add-form-error');
const addFormSuccessEl = document.getElementById('add-form-success');
const addSubmitEl = document.getElementById('add-account-submit');
const importDropEl = document.getElementById('import-drop');
const importChooseEl = document.getElementById('import-choose');
const importFileEl = document.getElementById('import-file');
const importErrorEl = document.getElementById('import-error');
const importPreviewEl = document.getElementById('import-preview');
const importSummaryEl = document.getElementById('import-summary');
const importClearEl = document.getElementById('import-clear');
const importListEl = document.getElementById('import-list');
const importSubmitEl = document.getElementById('import-submit');
const importSubmitLabelEl = document.getElementById('import-submit-label');
const confirmBackdropEl = document.getElementById('confirm-backdrop');
const confirmMessageEl = document.getElementById('confirm-message');
const confirmTargetEl = document.getElementById('confirm-target');
const confirmCancelEl = document.getElementById('confirm-cancel');
const confirmDeleteEl = document.getElementById('confirm-delete');
const editBackdropEl = document.getElementById('edit-backdrop');
const editEmailEl = document.getElementById('edit-email');
const editNoteEl = document.getElementById('edit-note');
const editPasswordEl = document.getElementById('edit-password');
const toggleEditPasswordEl = document.getElementById('toggle-edit-password');
const editCopyEmailEl = document.getElementById('edit-copy-email');
const editCopyPasswordEl = document.getElementById('edit-copy-password');
const editErrorEl = document.getElementById('edit-error');
const editSuccessEl = document.getElementById('edit-success');
const editCancelEl = document.getElementById('edit-cancel');
const editSaveEl = document.getElementById('edit-save');
const lockScreenEl = document.getElementById('lock-screen');
const unlockFormEl = document.getElementById('unlock-form');
const unlockPasswordEl = document.getElementById('unlock-password');
const unlockErrorEl = document.getElementById('unlock-error');
const unlockSubmitEl = document.getElementById('unlock-submit');
const toggleUnlockPasswordEl = document.getElementById('toggle-unlock-password');
const viewLoaderEl = document.getElementById('view-loader');

// Disable the download button when the bundled skill file is missing.
const skillText = typeof window.atomicSkill === 'string' ? window.atomicSkill : '';
if (downloadSkillBtnEl && !skillText.trim()) downloadSkillBtnEl.disabled = true;

let activeIndex = -1;
let exportFormat = 'json';
const views = new Array(accounts.length).fill(null);
// Sparse array keyed by the account's stable runtime index (deleted slots stay
// empty so the remaining accounts keep their partition, webview and listeners).
const buttons = [];
const statusInfo = new Array(accounts.length).fill(null);

// Auto-login state per account: 'idle' | 'running' | 'done' | 'failed'
const loginState = new Array(accounts.length).fill('idle');
const loginTokens = new Array(accounts.length).fill(0);
const loginWatchdogs = new Array(accounts.length).fill(null);

// One-by-one startup login queue state. An account is "settled" once its first
// auto-login attempt either succeeded (credentials submitted / mailbox reached)
// or failed, so the queue can move on to the next account.
const loginSettled = new Array(accounts.length).fill(false);
const settleWaiters = new Array(accounts.length).fill(null);
// Accounts that have not been created/loaded yet. They show a "Queued" row
// and only start loading when the user clicks them.
const queuedAccounts = new Set();

// Security state comes from the main process synchronously before the app
// renders, so a locked app never starts its account login queue or reveals
// account data behind the lock screen.
const initialSecurity = (() => {
  try {
    if (window.atomicAPI && typeof window.atomicAPI.securityStatus === 'function') {
      return window.atomicAPI.securityStatus() || {};
    }
  } catch (_) {}
  return {};
})();
const securityState = {
  passwordSet: !!initialSecurity.passwordSet,
  autoLockMinutes: Number(initialSecurity.autoLockMinutes) || 0,
  encryptionAvailable: !!initialSecurity.encryptionAvailable
};
let appLocked = !!initialSecurity.locked;
let appStarted = false;

// App opening animation: a single, short branded splash on real app start
// (not on renderer reloads), then the main shell eases in.
(function runAppIntro() {
  const introEl = document.getElementById('app-intro');
  if (!introEl) return;
  if (appLocked) {
    introEl.remove();
    return;
  }
  let freshStart = true;
  try {
    freshStart = !sessionStorage.getItem('amm-intro-shown');
    if (freshStart) sessionStorage.setItem('amm-intro-shown', '1');
  } catch (_) {}
  if (!freshStart) {
    introEl.remove();
    return;
  }
  document.body.classList.add('intro-active');
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hold = reduced ? 0 : 1150;
  setTimeout(() => {
    introEl.classList.add('done');
    document.body.classList.remove('intro-active');
    setTimeout(() => introEl.remove(), reduced ? 0 : 560);
  }, hold);
})();

function activeIndices() {
  const list = [];
  accounts.forEach((acc, i) => { if (acc) list.push(i); });
  return list;
}
function activeAccountCount() {
  return activeIndices().length;
}

function toast(msg, ms = 2200) {
  toastEl.textContent = msg;
  toastEl.classList.remove('hidden');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => toastEl.classList.add('hidden'), ms);
}

function setStatus(i, state, label) {
  statusInfo[i] = { state, label };
  const btn = buttons[i];
  if (!btn) return;
  const dot = btn.querySelector('.dot');
  if (dot) dot.className = 'dot ' + state;
  const statusText = btn.querySelector('.status-text');
  if (statusText) statusText.textContent = label;
  const item = btn.closest('.account-item');
  if (item) {
    item.classList.toggle('queued', state === 'queued');
    item.classList.toggle('loading', state === 'loading');
  }
}

function clearLoginWatchdog(i) {
  if (loginWatchdogs[i]) {
    clearTimeout(loginWatchdogs[i]);
    loginWatchdogs[i] = null;
  }
}

function markLoginSettled(i) {
  if (loginSettled[i]) return;
  loginSettled[i] = true;
  const waiter = settleWaiters[i];
  settleWaiters[i] = null;
  if (waiter) waiter();
}

function waitForLoginSettled(i, timeoutMs) {
  if (loginSettled[i] || !views[i]) return Promise.resolve();
  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      if (settleWaiters[i] === finish) settleWaiters[i] = null;
      resolve();
    };
    const timer = setTimeout(finish, timeoutMs);
    settleWaiters[i] = finish;
  });
}

function statusFromUrl(i, url) {
  if (!url || !accounts[i]) return;
  if (url.includes('/app/mailbox') || url.includes('/app/settings')) {
    clearLoginWatchdog(i);
    loginState[i] = 'idle';
    markLoginSettled(i);
    setStatus(i, 'online', 'Signed in · inbox ready');
    if (activeIndex === i) hideViewLoader();
  } else if (url.includes('/auth/')) {
    if (url.includes('/auth/sign-in')) {
      if (loginState[i] === 'done') loginState[i] = 'idle';
      if (loginState[i] === 'idle') {
        attemptAutoLogin(i);
        return; // attemptAutoLogin sets its own status
      }
    }
    if (loginState[i] === 'running') setStatus(i, 'loading', 'Signing in automatically…');
    else if (loginState[i] === 'done') setStatus(i, 'loading', 'Signing in…');
    else if (loginState[i] !== 'failed') setStatus(i, 'login', 'Sign in required');
  }
}

// Runs inside the Atomic Mail page (webview guest). Handles every sign-in
// screen: the "Choose an account to sign in" picker, the email/username form
// and the password form. Returns { ok: true } when it has submitted the
// credentials or the page has left /app/auth, otherwise { ok: false, reason }.
function buildAutoLoginScript(email, username, password) {
  return `(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const waitFor = async (find, ms) => {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      const el = find();
      if (el) return el;
      await sleep(20);
    }
    return null;
  };
  const setValue = (el, value) => {
    const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
    setter.call(el, value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  };
  const visible = (el) => !!(el && (el.offsetWidth || el.offsetHeight || el.getClientRects().length));
  const onApp = () => location.pathname.startsWith('/app/') && !location.pathname.startsWith('/app/auth');
  const usernameSel = 'input[name="username"], input[autocomplete="username"], input[type="email"]';
  const passwordSel = 'input[type="password"]';
  const targetEmail = ${JSON.stringify(email.toLowerCase())};

  // Step 0: wait for whichever sign-in screen shows up:
  // account chooser (returning user), username/email form, or password form.
  let firstName = null;
  const first = await waitFor(() => {
    if (onApp()) return 'done';
    const chooser = [...document.querySelectorAll('[role="button"], button')].find((el) =>
      visible(el) && (el.innerText || '').toLowerCase().includes(targetEmail) &&
      !(el.innerText || '').toLowerCase().includes('another account') && (el.innerText || '').length < 200);
    if (chooser) return 'chooser';
    if (document.querySelector(passwordSel)) return 'password';
    if (document.querySelector(usernameSel)) return 'username';
    return null;
  }, 20000);
  if (first === 'done') return { ok: true };
  if (!first) return { ok: false, reason: 'Sign-in form not found' };

  if (first === 'chooser') {
    const chooser = [...document.querySelectorAll('[role="button"], button')].find((el) =>
      visible(el) && (el.innerText || '').toLowerCase().includes(targetEmail) &&
      !(el.innerText || '').toLowerCase().includes('another account') && (el.innerText || '').length < 200);
    if (!chooser) return { ok: false, reason: 'Account row not found' };
    chooser.click();
    const next = await waitFor(() => {
      if (onApp()) return 'done';
      if (document.querySelector(passwordSel)) return 'password';
      if (document.querySelector(usernameSel)) return 'username';
      return null;
    }, 20000);
    if (next === 'done') return { ok: true };
    if (!next) return { ok: false, reason: 'Sign-in form did not appear after selecting the account' };
  }

  // Step 1: email/username form (skipped if we are already on the password step).
  if (!onApp() && document.querySelector(usernameSel)) {
    setValue(document.querySelector(usernameSel), ${JSON.stringify(username)});
    await sleep(15);
    const submit = await waitFor(() => document.querySelector('[data-testid="login-submit"]') ||
      [...document.querySelectorAll('button[type="submit"]')].find((b) => !b.disabled), 8000);
    if (!submit) return { ok: false, reason: 'Submit button not found' };
    submit.click();
    const next = await waitFor(() => {
      if (onApp()) return 'done';
      return document.querySelector(passwordSel);
    }, 20000);
    if (next === 'done' || onApp()) return { ok: true };
    if (!next) return { ok: false, reason: 'Password step did not appear' };
  }

  // Step 2: password form.
  const pw = await waitFor(() => document.querySelector(passwordSel), 15000);
  if (!pw) return { ok: false, reason: 'Password form not found' };
  setValue(pw, ${JSON.stringify(password)});
  await sleep(15);
  const signIn = await waitFor(() => document.querySelector('[data-testid="login-signin-button"]') ||
    [...document.querySelectorAll('button[type="submit"]')].find((b) => /sign\\s*in/i.test(b.innerText || '')), 8000);
  if (!signIn) return { ok: false, reason: 'Sign in button not found' };
  signIn.click();

  // Wait for either the app to load, an error message, or a timeout.
  for (let k = 0; k < 160; k++) {
    await sleep(50);
    if (onApp()) return { ok: true };
    const errEl = [...document.querySelectorAll('[role="alert"], [class*="error" i], [class*="Error"]')]
      .find((el) => visible(el) && (el.innerText || '').trim());
    if (errEl) return { ok: false, reason: (errEl.innerText || '').trim().replace(/\\s+/g, ' ').slice(0, 100) };
  }
  return { ok: true };
})()`;
}

async function attemptAutoLogin(i) {
  const wv = views[i];
  const acc = accounts[i];
  if (!wv || !acc || !acc.password || loginState[i] !== 'idle') return;
  let url = '';
  try { url = wv.getURL(); } catch (_) { return; }
  if (!url.includes('/auth/sign-in')) return;

  loginState[i] = 'running';
  const token = ++loginTokens[i];
  setStatus(i, 'loading', 'Signing in automatically…');

  const username = acc.email.split('@')[0];
  let result = null;
  try {
    result = await wv.executeJavaScript(buildAutoLoginScript(acc.email, username, acc.password), true);
  } catch (_) {
    // Page navigated while the script was running; the next page event retries.
    if (loginTokens[i] === token) loginState[i] = 'idle';
    return;
  }
  if (loginTokens[i] !== token) return; // superseded by a newer navigation

  // The page may already be inside the mailbox (e.g. the account chooser
  // logged us straight in). Never report a failure/loading state in that case.
  let cur = '';
  try { cur = wv.getURL(); } catch (_) {}
  if (cur.includes('/app/mailbox') || cur.includes('/app/settings')) {
    clearLoginWatchdog(i);
    loginState[i] = 'idle';
    markLoginSettled(i);
    setStatus(i, 'online', 'Signed in · inbox ready');
    if (activeIndex === i) hideViewLoader();
    return;
  }

  if (result && result.ok) {
    loginState[i] = 'done';
    setStatus(i, 'loading', 'Signing in…');
    clearLoginWatchdog(i);
    // Credentials are in and the page is redirecting: let the startup queue
    // move on to the next account while this mailbox finishes loading.
    markLoginSettled(i);
    loginWatchdogs[i] = setTimeout(() => {
      if (loginTokens[i] !== token || loginState[i] !== 'done') return;
      let now = '';
      try { now = wv.getURL(); } catch (_) {}
      if (now.includes('/auth/')) {
        loginState[i] = 'failed';
        setStatus(i, 'login', 'Login failed · Reload to retry');
      }
    }, 30000);
  } else {
    loginState[i] = 'failed';
    markLoginSettled(i);
    setStatus(i, 'login', 'Login failed: ' + ((result && result.reason) || 'unknown'));
    if (activeIndex === i) hideViewLoader();
  }
}

// Injected into the Atomic Mail page (webview guest) once per page load.
// Automatically closes promo/notification popups that open on their own and
// dismissible promo banners (e.g. "Stand out with a short address",
// "Atomic GPT" / "Atomic Drive" sidebar banners). Dialogs the user opens
// themselves are left alone.
function buildAutoDismissScript() {
  return `(() => {
  if (window.__ammAutoDismiss) return 'already';
  window.__ammAutoDismiss = true;

  // Hide the Atomic Mail hub rail (Mail / AI Chat / VPN / Drive) so the
  // mailbox gets the full width of the app.
  if (!document.getElementById('amm-custom-style')) {
    const style = document.createElement('style');
    style.id = 'amm-custom-style';
    style.textContent = 'nav.atomic-hub-rail { display: none !important; }';
    (document.head || document.documentElement).appendChild(style);
  }

  let lastUserAction = 0;
  const markUserAction = () => { lastUserAction = Date.now(); };
  ['pointerdown', 'mousedown', 'touchstart', 'keydown'].forEach((name) =>
    window.addEventListener(name, markUserAction, true));

  const visible = (el) => !!(el && (el.offsetWidth || el.offsetHeight || el.getClientRects().length));
  const classOf = (el) => (el && el.className && typeof el.className === 'string' ? el.className : '');
  const labelOf = (el) => ((el.getAttribute('aria-label') || '') + ' ' + (el.getAttribute('title') || '')).trim().toLowerCase();
  const isCloseButton = (el) => {
    if (!visible(el) || el.disabled) return false;
    const label = labelOf(el);
    return /close|dismiss/.test(label) || /(^|[\\s_-])close([\\s_-]|$)|_close_/i.test(classOf(el));
  };
  const findCloseButton = (modal) =>
    [...modal.querySelectorAll('button, [role="button"]')].find(isCloseButton) || null;

  // Promo / notification popups that appear without the user clicking anything.
  const modalState = new WeakMap();
  const modalSelector = '[data-testid="modal-backdrop"], [role="dialog"], [aria-modal="true"], dialog[open]';
  const closeSpontaneousModals = () => {
    for (const modal of document.querySelectorAll(modalSelector)) {
      if (!visible(modal)) continue;
      let rec = modalState.get(modal);
      if (!rec) {
        rec = { user: Date.now() - lastUserAction <= 1500, tries: 0, since: Date.now() };
        modalState.set(modal, rec);
      }
      if (rec.user || rec.tries >= 8) continue;
      const btn = findCloseButton(modal);
      if (btn) {
        rec.tries++;
        btn.click();
      } else if (Date.now() - rec.since > 6000) {
        rec.user = true; // dialog without a close button: leave it alone
      }
    }
  };

  // Persistent promo banners in the sidebar / top bar.
  const promoRe = /atomic gpt|atomic drive|claim your address|short address|free aliases|get now|upgrade|premium|promo|dismiss/i;
  const clickedBanners = new WeakSet();
  const closePromoBanners = () => {
    for (const btn of document.querySelectorAll('button, [role="button"]')) {
      if (clickedBanners.has(btn) || !isCloseButton(btn)) continue;
      const holder = btn.closest('[class*="_banner_"], li, [data-testid*="promo" i], [data-testid*="banner" i]');
      if (!holder || holder.querySelector('input, textarea, [contenteditable="true"]')) continue;
      const text = (holder.innerText || '').replace(/\\s+/g, ' ').trim();
      if (!text || text.length > 200) continue;
      const label = labelOf(btn);
      if (/dismiss/.test(label) || promoRe.test(text)) {
        clickedBanners.add(btn);
        btn.click();
      }
    }
  };

  const tick = () => {
    try {
      closeSpontaneousModals();
      closePromoBanners();
    } catch (_) {}
  };
  setInterval(tick, 700);
  tick();
  return 'installed';
})()`;
}

function installAutoDismiss(i) {
  const wv = views[i];
  if (!wv) return;
  let url = '';
  try { url = wv.getURL(); } catch (_) { return; }
  if (!url.startsWith('https://atomicmail.io/') || !url.includes('/app/')) return;
  wv.executeJavaScript(buildAutoDismissScript(), true).catch(() => {});
}

function ensureView(i, options) {
  if (views[i]) return views[i];
  const opts = options || {};
  const wv = document.createElement('webview');
  // Each account gets its own persistent session partition,
  // so all accounts stay logged in at the same time without interfering.
  const partition = (accounts[i] && accounts[i].partition) ||
    'persist:atomic-' + String(i + 1).padStart(2, '0');
  wv.setAttribute('partition', partition);
  wv.setAttribute('allowpopups', '');
  wv.dataset.accountIndex = String(i);
  // Create every webview with a blank document first so no network request
  // starts before the queue decides to load this account.
  wv.setAttribute('src', 'about:blank');
  if (opts.queued) {
    setStatus(i, 'queued', 'Queued · Click to load');
    queuedAccounts.add(i);
  } else {
    queuedAccounts.delete(i);
    setStatus(i, 'loading', 'Loading…');
  }

  // Note: did-start-loading also fires for subframes (about:blank, srcdoc)
  // while the SPA renders, so it must not disturb an in-flight auto-login.
  wv.addEventListener('did-start-loading', () => {
    if (queuedAccounts.has(i)) {
      // Initial about:blank load must not start a login; only a real
      // navigation (after startLogin) moves the row to Loading.
      let u = '';
      try { u = wv.getURL(); } catch (_) {}
      if (!u || u === 'about:blank') return;
      queuedAccounts.delete(i);
      setStatus(i, 'loading', 'Loading…');
      return;
    }
    if (loginState[i] === 'failed') {
      // Manual reload / clicking a failed account retries auto-login.
      loginTokens[i]++;
      clearLoginWatchdog(i);
      loginState[i] = 'idle';
      setStatus(i, 'loading', 'Loading…');
    } else if (loginState[i] === 'idle') {
      setStatus(i, 'loading', 'Loading…');
    }
  });
  wv.addEventListener('did-attach', () => {
    const visible = wv.classList.contains('visible');
    setGuestVisible(wv, visible);
  });
  wv.addEventListener('dom-ready', () => {
    wv.__ammReady = true;
    attemptAutoLogin(i);
    installAutoDismiss(i);
  });
  wv.addEventListener('did-navigate', (e) => statusFromUrl(i, e.url));
  wv.addEventListener('did-navigate-in-page', (e) => {
    statusFromUrl(i, e.url);
    installAutoDismiss(i);
  });
  wv.addEventListener('did-finish-load', () => {
    try {
      statusFromUrl(i, wv.getURL());
      attemptAutoLogin(i);
      installAutoDismiss(i);
      if (activeIndex === i) hideViewLoader();
    } catch (_) {}
  });
  wv.addEventListener('did-fail-load', (e) => {
    // -3 = ERR_ABORTED (navigation cancelled/redirected), not a real failure
    if (!e.isMainFrame || e.errorCode === -3) return;
    loginTokens[i]++;
    clearLoginWatchdog(i);
    loginState[i] = 'idle';
    markLoginSettled(i);
    setStatus(i, 'offline', 'Failed to load · Try again');
    if (activeIndex === i) hideViewLoader();
  });

  viewsEl.appendChild(wv);
  views[i] = wv;
  if (!opts.queued) {
    // Start the sign-in navigation once the guest has attached. A timer (not
    // rAF) still fires when the window is occluded/minimized.
    setTimeout(() => {
      if (!accounts[i] || !wv.isConnected) return;
      try {
        if (typeof wv.loadURL === 'function') wv.loadURL(SIGN_IN_URL);
        else wv.src = SIGN_IN_URL;
      } catch (_) {
        try { wv.src = SIGN_IN_URL; } catch (__) {}
      }
    }, 0);
  }
  return wv;
}

function hideAllViews() {
  if (viewLoaderEl) {
    clearTimeout(loaderHideT);
    viewLoaderEl.classList.remove('on');
  }
  views.forEach((wv) => {
    if (!wv) return;
    wv.classList.remove('visible');
    setGuestVisible(wv, false);
  });
}

function closeFullPages() {
  guidePageEl.hidden = true;
  guideNavEl.classList.remove('active');
  guideNavEl.removeAttribute('aria-current');
  settingsPageEl.hidden = true;
  settingsNavEl.classList.remove('active');
  settingsNavEl.removeAttribute('aria-current');
  document.body.classList.remove('settings-open');
}

// Tell main which guest webview is currently painted on screen. Hidden
// guests still load and auto-login in parallel, but they skip painting so the
// active mailbox and sidebar animations stay smooth.
function setGuestVisible(wv, visible) {
  if (!wv || !window.atomicAPI || typeof window.atomicAPI.setViewVisible !== 'function') return;
  try {
    const id = typeof wv.getWebContentsId === 'function' ? wv.getWebContentsId() : 0;
    if (id > 0) window.atomicAPI.setViewVisible(id, visible);
  } catch (_) {}
}


let loaderHideT = null;
function showViewLoader() {
  if (!viewLoaderEl) return;
  clearTimeout(loaderHideT);
  viewLoaderEl.classList.add('on');
}
function hideViewLoader() {
  if (!viewLoaderEl) return;
  // Fade out after the mailbox paints; quick fade so switching feels instant.
  clearTimeout(loaderHideT);
  loaderHideT = setTimeout(() => viewLoaderEl.classList.remove('on'), 120);
}

function selectAccount(i) {
  if (!accounts[i]) return;
  activeIndex = i;
  guidePageEl.hidden = true;
  closeFullPages();
  emptyEl.style.display = 'none';
  // Show a soft loader only when the user clicks an account that has to
  // start loading now (queued) — switching to already-loaded accounts is instant.
  const needsLoader = queuedAccounts.has(i) || !views[i];
  if (needsLoader) {
    showViewLoader();
  } else if (viewLoaderEl) {
    clearTimeout(loaderHideT);
    viewLoaderEl.classList.remove('on');
  }
  buttons.forEach((b, j) => { if (b) b.classList.toggle('active', j === i); });
  views.forEach((wv, j) => {
    if (!wv) return;
    const on = j === i;
    wv.classList.toggle('visible', on);
    setGuestVisible(wv, on);
  });
  const wv = ensureView(i);
  wv.classList.add('visible');
  setGuestVisible(wv, true);
  if (queuedAccounts.has(i)) {
    // First click on a queued account: jump the queue and start its login now.
    const k = queueList.indexOf(i);
    if (k !== -1) queueList.splice(k, 1);
    startLogin(i);
  } else if (loginState[i] === 'failed') {
    wv.reload(); // retry auto-login on click
  }
  currentEmailEl.textContent = accounts[i].email;
}

// Open the full User Guide page: hides the account views and empty state.
function openGuide() {
  activeIndex = -1;
  emptyEl.style.display = 'none';
  buttons.forEach((b) => { if (b) b.classList.remove('active'); });
  hideAllViews();
  closeFullPages();
  guidePageEl.hidden = false;
  guidePageEl.scrollTop = 0;
  guideNavEl.classList.add('active');
  guideNavEl.setAttribute('aria-current', 'page');
  currentEmailEl.textContent = 'User Guide';
  document.body.classList.remove('settings-open');
}
guideNavEl.onclick = openGuide;

// Open the Settings page (Add Account, Export Accounts, Security tabs).
const SETTINGS_TABS = ['add', 'export', 'security'];

function openSettings(tab) {
  activeIndex = -1;
  emptyEl.style.display = 'none';
  buttons.forEach((b) => { if (b) b.classList.remove('active'); });
  hideAllViews();
  closeFullPages();
  settingsPageEl.hidden = false;
  settingsPageEl.scrollTop = 0;
  settingsNavEl.classList.add('active');
  settingsNavEl.setAttribute('aria-current', 'page');
  document.body.classList.add('settings-open');
  currentEmailEl.textContent = 'Settings';
  addFormErrorEl.hidden = true;
  addFormSuccessEl.hidden = true;
  importErrorEl.hidden = true;
  exportErrorEl.hidden = true;
  exportSuccessEl.hidden = true;
  if (securityErrorEl) securityErrorEl.hidden = true;
  if (securitySuccessEl) securitySuccessEl.hidden = true;
  activateSettingsTab(SETTINGS_TABS.includes(tab) ? tab : 'add');
}

function activateSettingsTab(tab) {
  const target = SETTINGS_TABS.includes(tab) ? tab : 'add';
  const tabs = [
    { name: 'add', tab: settingsTabAddEl, panel: settingsAddPanelEl },
    { name: 'export', tab: settingsTabExportEl, panel: settingsExportPanelEl },
    { name: 'security', tab: settingsTabSecurityEl, panel: settingsSecurityPanelEl }
  ];
  tabs.forEach((entry) => {
    const selected = entry.name === target;
    if (entry.tab) {
      entry.tab.classList.toggle('active', selected);
      entry.tab.setAttribute('aria-selected', selected ? 'true' : 'false');
      entry.tab.tabIndex = selected ? 0 : -1;
    }
    if (entry.panel) entry.panel.hidden = !selected;
  });
  if (target === 'export') refreshExportView();
  if (target === 'security') refreshSecurityPanel();
}

if (settingsTabAddEl) settingsTabAddEl.addEventListener('click', () => activateSettingsTab('add'));
if (settingsTabExportEl) settingsTabExportEl.addEventListener('click', () => activateSettingsTab('export'));
if (settingsTabSecurityEl) settingsTabSecurityEl.addEventListener('click', () => activateSettingsTab('security'));
if (securityOpenExportEl) securityOpenExportEl.addEventListener('click', () => activateSettingsTab('export'));
if (settingsNavEl) settingsNavEl.onclick = () => openSettings('add');

// ---------- Security: app lock + credential protection ----------
let idleTimer = null;
let idleLast = 0;

function clearIdleTimer() {
  if (idleTimer) {
    clearTimeout(idleTimer);
    idleTimer = null;
  }
}

function resetIdleTimer() {
  clearIdleTimer();
  if (appLocked || !securityState.passwordSet || !securityState.autoLockMinutes) return;
  idleTimer = setTimeout(() => {
    idleTimer = null;
    lockNow();
  }, securityState.autoLockMinutes * 60 * 1000);
}

function onUserActivity() {
  if (appLocked) return;
  const now = Date.now();
  if (now - idleLast < 1200) return;
  idleLast = now;
  resetIdleTimer();
}

['pointerdown', 'keydown', 'mousemove', 'wheel', 'touchstart'].forEach((evt) => {
  document.addEventListener(evt, onUserActivity, { passive: true });
});

function setSecurityMessage(kind, text) {
  if (!securityErrorEl || !securitySuccessEl) return;
  securityErrorEl.hidden = kind !== 'error';
  securitySuccessEl.hidden = kind !== 'success';
  if (kind === 'error') securityErrorEl.textContent = text;
  if (kind === 'success') securitySuccessEl.textContent = text;
}

function refreshSecurityPanel() {
  if (!settingsSecurityPanelEl) return;
  const on = securityState.passwordSet;
  if (securityLockStatusEl) {
    securityLockStatusEl.textContent = on
      ? 'App lock is on · Master password required to unlock'
      : 'App lock is off · Anyone with this computer can open the app';
  }
  if (securityLockDotEl) {
    securityLockDotEl.className = 'dot' + (on ? ' online' : '');
  }
  if (securityCurrentWrapEl) securityCurrentWrapEl.hidden = !on;
  if (securitySetLabelEl) {
    securitySetLabelEl.textContent = on ? 'Change master password' : 'Enable app lock';
  }
  if (securityRemoveBtnEl) securityRemoveBtnEl.hidden = !on;
  if (securityLockNowBtnEl) securityLockNowBtnEl.hidden = !on;
  if (securityAutolockEl) {
    securityAutolockEl.value = String(securityState.autoLockMinutes || 0);
    securityAutolockEl.disabled = !on;
  }
  if (securityEncBadgeEl) {
    securityEncBadgeEl.textContent = securityState.encryptionAvailable ? 'Keychain on' : 'Fallback';
  }
  if (securityEncStatusEl) {
    securityEncStatusEl.textContent = securityState.encryptionAvailable
      ? 'Account passwords are encrypted with your system keychain (Electron safeStorage) before custom-accounts.json is written to disk.'
      : 'System keychain encryption is unavailable on this device. Passwords fall back to plain text in custom-accounts.json until a keychain becomes available.';
  }
}

function setUnlockError(text) {
  if (!unlockErrorEl) return;
  unlockErrorEl.hidden = !text;
  unlockErrorEl.textContent = text || '';
}

function showLockScreen(isStartup) {
  appLocked = true;
  document.body.classList.add('locked');
  clearIdleTimer();
  if (!lockScreenEl) return;
  lockScreenEl.hidden = false;
  setUnlockError('');
  if (unlockPasswordEl) {
    unlockPasswordEl.value = '';
    unlockPasswordEl.type = 'password';
  }
  if (toggleUnlockPasswordEl) {
    toggleUnlockPasswordEl.textContent = 'Show';
    toggleUnlockPasswordEl.setAttribute('aria-label', 'Show password');
  }
  if (unlockSubmitEl) unlockSubmitEl.disabled = false;
  if (!isStartup) hideAllViews();
  setTimeout(() => {
    try { unlockPasswordEl.focus(); } catch (_) {}
  }, 40);
}

function hideLockScreen() {
  appLocked = false;
  document.body.classList.remove('locked');
  if (lockScreenEl) lockScreenEl.hidden = true;
  setUnlockError('');
  if (unlockPasswordEl) unlockPasswordEl.value = '';
  resetIdleTimer();
}

async function lockNow() {
  if (!securityState.passwordSet || appLocked) return;
  let res = null;
  try {
    if (window.atomicAPI && typeof window.atomicAPI.lockApp === 'function') {
      res = await window.atomicAPI.lockApp();
    }
  } catch (_) {}
  if (res && res.ok) {
    showLockScreen(false);
  } else {
    toast('Could not lock the app');
  }
}

function startAppAccountsOnce() {
  if (appStarted) return;
  appStarted = true;
  setupQueuedStartup();
  reattachAdoptedViews();
}

if (unlockFormEl) {
  unlockFormEl.addEventListener('submit', async (e) => {
    e.preventDefault();
    const password = unlockPasswordEl ? unlockPasswordEl.value : '';
    if (!password) {
      setUnlockError('Enter your master password');
      return;
    }
    if (unlockSubmitEl) unlockSubmitEl.disabled = true;
    let res = null;
    try {
      if (window.atomicAPI && typeof window.atomicAPI.unlockApp === 'function') {
        res = await window.atomicAPI.unlockApp(password);
      }
    } catch (_) {}
    if (res && res.ok) {
      hideLockScreen();
      startAppAccountsOnce();
      resetIdleTimer();
      toast('App unlocked');
    } else {
      if (unlockSubmitEl) unlockSubmitEl.disabled = false;
      setUnlockError((res && res.error) || 'Incorrect master password');
      if (unlockPasswordEl) {
        unlockPasswordEl.select();
        unlockPasswordEl.focus();
      }
    }
  });
}

if (toggleUnlockPasswordEl) {
  toggleUnlockPasswordEl.addEventListener('click', () => {
    if (!unlockPasswordEl) return;
    const show = unlockPasswordEl.type === 'password';
    unlockPasswordEl.type = show ? 'text' : 'password';
    toggleUnlockPasswordEl.textContent = show ? 'Hide' : 'Show';
    toggleUnlockPasswordEl.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    unlockPasswordEl.focus();
  });
}

if (securitySetBtnEl) {
  securitySetBtnEl.addEventListener('click', async () => {
    const wasSet = securityState.passwordSet;
    const current = securityCurrentPasswordEl ? securityCurrentPasswordEl.value : '';
    const next = securityNewPasswordEl ? securityNewPasswordEl.value : '';
    const confirm = securityConfirmPasswordEl ? securityConfirmPasswordEl.value : '';
    if (wasSet && !current) {
      setSecurityMessage('error', 'Enter your current master password.');
      return;
    }
    if (next.length < 6) {
      setSecurityMessage('error', 'New password must be at least 6 characters.');
      return;
    }
    if (next !== confirm) {
      setSecurityMessage('error', 'The new passwords do not match.');
      return;
    }
    securitySetBtnEl.disabled = true;
    let res = null;
    try {
      if (window.atomicAPI && typeof window.atomicAPI.setAppPassword === 'function') {
        res = await window.atomicAPI.setAppPassword({ currentPassword: current, newPassword: next });
      }
    } catch (_) {}
    securitySetBtnEl.disabled = false;
    if (!res || !res.ok) {
      setSecurityMessage('error', (res && res.error) || 'Could not update app lock.');
      return;
    }
    securityState.passwordSet = true;
    if (securityCurrentPasswordEl) securityCurrentPasswordEl.value = '';
    if (securityNewPasswordEl) securityNewPasswordEl.value = '';
    if (securityConfirmPasswordEl) securityConfirmPasswordEl.value = '';
    setSecurityMessage('success', wasSet ? 'Master password updated.' : 'App lock enabled. You can now lock the app.');
    refreshSecurityPanel();
    resetIdleTimer();
    toast(wasSet ? 'Master password updated' : 'App lock enabled');
  });
}

if (securityRemoveBtnEl) {
  securityRemoveBtnEl.addEventListener('click', async () => {
    const current = securityCurrentPasswordEl ? securityCurrentPasswordEl.value : '';
    if (!current) {
      setSecurityMessage('error', 'Enter your current master password to turn off app lock.');
      return;
    }
    securityRemoveBtnEl.disabled = true;
    let res = null;
    try {
      if (window.atomicAPI && typeof window.atomicAPI.removeAppPassword === 'function') {
        res = await window.atomicAPI.removeAppPassword(current);
      }
    } catch (_) {}
    securityRemoveBtnEl.disabled = false;
    if (!res || !res.ok) {
      setSecurityMessage('error', (res && res.error) || 'Could not turn off app lock.');
      return;
    }
    securityState.passwordSet = false;
    securityState.autoLockMinutes = 0;
    if (securityCurrentPasswordEl) securityCurrentPasswordEl.value = '';
    if (securityNewPasswordEl) securityNewPasswordEl.value = '';
    if (securityConfirmPasswordEl) securityConfirmPasswordEl.value = '';
    clearIdleTimer();
    setSecurityMessage('success', 'App lock turned off.');
    refreshSecurityPanel();
    toast('App lock turned off');
  });
}

if (securityLockNowBtnEl) {
  securityLockNowBtnEl.addEventListener('click', lockNow);
}

if (securityAutolockEl) {
  securityAutolockEl.addEventListener('change', async () => {
    const mins = parseInt(securityAutolockEl.value, 10) || 0;
    let res = null;
    try {
      if (window.atomicAPI && typeof window.atomicAPI.setAutoLock === 'function') {
        res = await window.atomicAPI.setAutoLock(mins);
      }
    } catch (_) {}
    if (!res || !res.ok) {
      securityAutolockEl.value = String(securityState.autoLockMinutes || 0);
      setSecurityMessage('error', (res && res.error) || 'Could not save auto-lock setting.');
      return;
    }
    securityState.autoLockMinutes = mins;
    setSecurityMessage(
      'success',
      mins ? 'Auto-lock will engage after ' + mins + ' minute' + (mins === 1 ? '' : 's') + ' of inactivity.' : 'Auto-lock is off.'
    );
    resetIdleTimer();
    toast(mins ? 'Auto-lock: ' + mins + ' min' : 'Auto-lock off');
  });
}

// Save the bundled SKILL.md to the user's Downloads folder (main process).
if (downloadSkillBtnEl) {
  downloadSkillBtnEl.addEventListener('click', async () => {
    if (downloadSkillBtnEl.disabled) return;
    downloadSkillBtnEl.disabled = true;
    delete downloadSkillBtnEl.dataset.savedPath;
    let res = null;
    try {
      if (window.atomicAPI && typeof window.atomicAPI.downloadSkill === 'function') {
        res = await window.atomicAPI.downloadSkill();
      }
    } catch (_) {}
    if (res && res.ok) {
      const savedPath = res.path || '';
      const savedName = savedPath.split(/[\\/]/).pop() || 'SKILL.md';
      downloadSkillBtnEl.dataset.savedPath = savedPath;
      downloadSkillBtnEl.textContent = 'Downloaded!';
      downloadSkillBtnEl.classList.add('copied');
      toast('Skill saved to Downloads (' + savedName + ')');
    } else {
      downloadSkillBtnEl.textContent = 'Download failed';
      toast('Could not save the skill file');
    }
    clearTimeout(downloadSkillBtnEl._t);
    downloadSkillBtnEl._t = setTimeout(() => {
      downloadSkillBtnEl.textContent = 'Download SKILL.md';
      downloadSkillBtnEl.classList.remove('copied');
    }, 1800);
    downloadSkillBtnEl.disabled = false;
  });
}

// ---------- Add Account page: manual form + file import ----------

function showAddFormMessage(kind, text) {
  addFormErrorEl.hidden = kind !== 'error';
  addFormSuccessEl.hidden = kind !== 'success';
  if (kind === 'error') addFormErrorEl.textContent = text;
  if (kind === 'success') addFormSuccessEl.textContent = text;
}

async function saveAccountToMain(account) {
  if (window.atomicAPI && typeof window.atomicAPI.saveCustomAccount === 'function') {
    return window.atomicAPI.saveCustomAccount(account);
  }
  return { ok: false, error: 'Account storage is unavailable' };
}

// Show / hide the manual password field.
if (addTogglePasswordEl) {
  addTogglePasswordEl.addEventListener('click', () => {
    const showing = addPasswordEl.type === 'text';
    addPasswordEl.type = showing ? 'password' : 'text';
    addTogglePasswordEl.textContent = showing ? 'Show' : 'Hide';
    addTogglePasswordEl.setAttribute('aria-label', showing ? 'Show password' : 'Hide password');
  });
}

// Manual add: email + password.
if (addFormEl) {
  addFormEl.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = addEmailEl.value.trim().toLowerCase();
    const password = addPasswordEl.value;
    if (!email) return showAddFormMessage('error', 'Enter the account email address.');
    if (!EMAIL_RE.test(email)) return showAddFormMessage('error', 'Enter a valid email address (e.g. name@atomicmail.io).');
    if (!password) return showAddFormMessage('error', 'Enter the account password.');
    if (accounts.some((a) => a && a.email.toLowerCase() === email)) {
      return showAddFormMessage('error', 'This account is already in the list.');
    }
    addSubmitEl.disabled = true;
    showAddFormMessage('none', '');
    const res = await saveAccountToMain({ email, password, aliases: [] });
    addSubmitEl.disabled = false;
    if (!res || !res.ok) {
      return showAddFormMessage('error', (res && res.error) || 'Could not add the account.');
    }
    const saved = res.account || { email, password, aliases: [] };
    if (!Array.isArray(saved.aliases)) saved.aliases = [];
    saved.password = password;
    addLocalAccount(saved);
    addFormEl.reset();
    addPasswordEl.type = 'password';
    addTogglePasswordEl.textContent = 'Show';
    addTogglePasswordEl.setAttribute('aria-label', 'Show password');
    showAddFormMessage('success', 'Account added — signing in in the background.');
    toast('Account added: ' + email);
  });
}

// ---- File import ----
let importEntries = [];

function resetImport() {
  importEntries = [];
  importPreviewEl.hidden = true;
  importListEl.textContent = '';
  importSummaryEl.textContent = '';
  importErrorEl.hidden = true;
  importSubmitEl.disabled = true;
  importFileEl.value = '';
  if (importSubmitLabelEl) importSubmitLabelEl.textContent = 'Import accounts';
}

function showImportError(msg) {
  importErrorEl.hidden = false;
  importErrorEl.textContent = msg;
  importPreviewEl.hidden = true;
}

// Accepts .txt/.csv lines (`email,password`, `email:password`, tab-separated)
// and .json arrays of { email, password }.
function parseImportText(text, filename) {
  const raw = String(text || '').replace(/^\uFEFF/, '');
  const isJson = /\.json$/i.test(filename || '') || /^\s*\[/.test(raw);
  const rows = [];
  if (isJson) {
    let data;
    try { data = JSON.parse(raw); } catch (_) { throw new Error('Invalid JSON file.'); }
    if (!Array.isArray(data)) throw new Error('JSON file must contain an array of accounts.');
    for (const item of data) {
      if (!item || typeof item !== 'object') { rows.push({ email: '', password: '' }); continue; }
      const email = typeof item.email === 'string' ? item.email : (typeof item.mail === 'string' ? item.mail : '');
      const password = typeof item.password === 'string' ? item.password : (typeof item.pass === 'string' ? item.pass : '');
      rows.push({ email: email.trim().toLowerCase(), password });
    }
    return rows;
  }
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    if (/^email\s*[,;:\t]\s*password$/i.test(trimmed)) continue; // CSV header
    let email = '';
    let password = '';
    const tab = line.indexOf('\t');
    if (tab !== -1) {
      email = line.slice(0, tab);
      password = line.slice(tab + 1);
    } else {
      const m = /^\s*([^\s,;:]+)\s*[,;:]\s*(.*)$/.exec(line);
      if (m) {
        email = m[1];
        password = m[2];
      } else {
        const ws = /^\s*([^\s]+)\s+(.*)$/.exec(line);
        if (ws) {
          email = ws[1];
          password = ws[2];
        }
      }
    }
    rows.push({ email: email.trim().toLowerCase(), password: password.replace(/\r$/, '') });
  }
  return rows;
}

function buildImportEntries(rows) {
  const existing = new Set(accounts.filter(Boolean).map((a) => a.email.toLowerCase()));
  const seenInFile = new Set();
  return rows.map((row) => {
    const email = (row.email || '').trim().toLowerCase();
    const password = row.password || '';
    let status = 'new';
    let tag = 'New';
    if (!EMAIL_RE.test(email) || !password) {
      status = 'invalid';
      tag = !EMAIL_RE.test(email) ? 'Invalid' : 'No password';
    } else if (existing.has(email)) {
      status = 'existing';
      tag = 'Exists';
    } else if (seenInFile.has(email)) {
      status = 'invalid';
      tag = 'Duplicate';
    } else {
      seenInFile.add(email);
    }
    return { email: email || '(empty)', rawEmail: email, password, status, tag };
  });
}

function renderImportPreview() {
  importListEl.textContent = '';
  const counts = { new: 0, existing: 0, invalid: 0 };
  for (const entry of importEntries) counts[entry.status]++;
  importSummaryEl.textContent = counts.new + ' new · ' + counts.existing + ' existing · ' + counts.invalid + ' invalid';
  for (const entry of importEntries.slice(0, 200)) {
    const li = document.createElement('li');
    li.className = entry.status === 'new' ? 'is-new' : entry.status === 'existing' ? 'is-existing' : 'is-invalid';
    const emailEl = document.createElement('span');
    emailEl.className = 'add-import-email';
    emailEl.textContent = entry.email;
    const tagEl = document.createElement('span');
    tagEl.className = 'add-import-tag';
    tagEl.textContent = entry.tag;
    li.append(emailEl, tagEl);
    importListEl.appendChild(li);
  }
  importPreviewEl.hidden = false;
  importSubmitEl.disabled = counts.new === 0;
  if (importSubmitLabelEl) {
    importSubmitLabelEl.textContent = counts.new
      ? 'Import ' + counts.new + (counts.new === 1 ? ' account' : ' accounts')
      : 'Import accounts';
  }
}

function handleImportFile(file) {
  if (!file) return;
  showAddFormMessage('none', '');
  importErrorEl.hidden = true;
  const reader = new FileReader();
  reader.onerror = () => showImportError('Could not read the file.');
  reader.onload = () => {
    let rows;
    try {
      rows = parseImportText(reader.result, file.name);
    } catch (err) {
      importEntries = [];
      importPreviewEl.hidden = true;
      showImportError((err && err.message) || 'Could not parse the file.');
      return;
    }
    if (!rows.length) {
      importEntries = [];
      importPreviewEl.hidden = true;
      showImportError('No accounts found in the file.');
      return;
    }
    importEntries = buildImportEntries(rows);
    renderImportPreview();
  };
  reader.readAsText(file);
}

if (importChooseEl) importChooseEl.addEventListener('click', () => importFileEl.click());
if (importFileEl) {
  importFileEl.addEventListener('change', () => {
    const file = importFileEl.files && importFileEl.files[0];
    if (file) handleImportFile(file);
  });
}
if (importDropEl) {
  ['dragenter', 'dragover'].forEach((name) => {
    importDropEl.addEventListener(name, (e) => {
      e.preventDefault();
      e.stopPropagation();
      importDropEl.classList.add('over');
    });
  });
  ['dragleave', 'dragend'].forEach((name) => {
    importDropEl.addEventListener(name, (e) => {
      e.preventDefault();
      e.stopPropagation();
      importDropEl.classList.remove('over');
    });
  });
  importDropEl.addEventListener('drop', (e) => {
    e.preventDefault();
    e.stopPropagation();
    importDropEl.classList.remove('over');
    const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (file) handleImportFile(file);
  });
}
if (importClearEl) importClearEl.addEventListener('click', resetImport);

if (importSubmitEl) {
  importSubmitEl.addEventListener('click', async () => {
    const fresh = importEntries.filter((entry) => entry.status === 'new');
    if (!fresh.length) return;
    importSubmitEl.disabled = true;
    importErrorEl.hidden = true;
    let added = 0;
    let firstError = '';
    for (const entry of fresh) {
      if (accounts.some((a) => a && a.email.toLowerCase() === entry.rawEmail)) continue;
      const res = await saveAccountToMain({ email: entry.rawEmail, password: entry.password, aliases: [] });
      if (res && res.ok) {
        const saved = res.account || { email: entry.rawEmail, password: entry.password, aliases: [] };
        if (!Array.isArray(saved.aliases)) saved.aliases = [];
        saved.password = entry.password;
        addLocalAccount(saved);
        added++;
      } else if (!firstError) {
        firstError = (res && res.error) || 'Could not save an account';
      }
    }
    if (added) {
      toast(added === 1 ? 'Account added' : added + ' accounts added');
      resetImport();
    }
    if (firstError) {
      if (added) {
        importErrorEl.hidden = false;
        importErrorEl.textContent = added + ' added, but one failed: ' + firstError;
      } else {
        showImportError('Could not add account: ' + firstError);
      }
    }
  });
}

const setText = (id, text) => {
  const el = document.getElementById(id);
  if (el) el.textContent = text;
};
function updateAccountCounts() {
  const count = String(activeAccountCount());
  setText('accounts-count', count);
  setText('stat-accounts', count);
  refreshExportView();
}
updateAccountCounts();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// ---------- Export accounts (Settings → Export Accounts) ----------
function currentExportAccounts() {
  return accounts.filter(Boolean);
}

function csvCell(value) {
  const text = String(value == null ? '' : value);
  return /[",\n\r]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
}

function buildExportContent(format, includePasswords, list) {
  if (format === 'csv') {
    const lines = [includePasswords ? 'email,password' : 'email'];
    list.forEach((acc) => {
      lines.push(includePasswords
        ? csvCell(acc.email) + ',' + csvCell(acc.password || '')
        : csvCell(acc.email));
    });
    return lines.join('\n') + '\n';
  }
  if (format === 'txt') {
    return list.map((acc) => includePasswords
      ? acc.email + ',' + (acc.password || '')
      : acc.email).join('\n') + '\n';
  }
  const rows = list.map((acc) => {
    const row = { email: acc.email };
    if (includePasswords) row.password = acc.password || '';
    if (Array.isArray(acc.aliases) && acc.aliases.length) row.aliases = acc.aliases;
    return row;
  });
  return JSON.stringify(rows, null, 2) + '\n';
}

function refreshExportView() {
  if (!exportCountEl || !exportPreviewEl) return;
  const list = currentExportAccounts();
  exportCountEl.textContent = String(list.length);
  const includePasswords = !!(exportIncludePasswordsEl && exportIncludePasswordsEl.checked);
  exportFormatEls.forEach((btn) => {
    const on = btn.dataset.format === exportFormat;
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  if (exportPreviewFileEl) exportPreviewFileEl.textContent = 'accounts.' + exportFormat;
  const previewList = list.slice(0, 3);
  let text = previewList.length
    ? buildExportContent(exportFormat, includePasswords, previewList)
    : '';
  if (exportFormat === 'txt' && !text.trim()) text = '';
  if (list.length > previewList.length) {
    text = text.replace(/\n+$/, '') + '\n' + (exportFormat === 'json' ? '… ' : '# ') + '+ ' + (list.length - previewList.length) + ' more accounts';
  }
  exportPreviewEl.textContent = text;
  if (exportSubmitEl) exportSubmitEl.disabled = list.length === 0;
}

exportFormatEls.forEach((btn) => {
  btn.addEventListener('click', () => {
    exportFormat = btn.dataset.format || 'json';
    exportErrorEl.hidden = true;
    exportSuccessEl.hidden = true;
    refreshExportView();
  });
});
if (exportIncludePasswordsEl) {
  exportIncludePasswordsEl.addEventListener('change', () => {
    exportErrorEl.hidden = true;
    exportSuccessEl.hidden = true;
    refreshExportView();
  });
}
if (exportSubmitEl) {
  exportSubmitEl.addEventListener('click', async () => {
    const list = currentExportAccounts();
    exportErrorEl.hidden = true;
    exportSuccessEl.hidden = true;
    if (!list.length) {
      exportErrorEl.textContent = 'There are no accounts to export yet.';
      exportErrorEl.hidden = false;
      return;
    }
    const includePasswords = !!(exportIncludePasswordsEl && exportIncludePasswordsEl.checked);
    exportSubmitEl.disabled = true;
    let res = null;
    try {
      if (window.atomicAPI && typeof window.atomicAPI.exportAccounts === 'function') {
        res = await window.atomicAPI.exportAccounts({ format: exportFormat, includePasswords });
      }
    } catch (_) {}
    exportSubmitEl.disabled = false;
    if (!res || !res.ok) {
      exportSubmitEl.disabled = list.length === 0;
      exportErrorEl.textContent = 'Could not export accounts: ' + ((res && res.error) || 'unknown error');
      exportErrorEl.hidden = false;
      return;
    }
    exportSuccessEl.textContent = 'Exported ' + res.count + ' accounts to ' + res.path + ' in ' + (res.format || exportFormat).toUpperCase() + '.';
    exportSuccessEl.hidden = false;
    toast('Exported ' + res.count + ' accounts to Downloads (' + (res.format || exportFormat).toUpperCase() + ')');
  });
}

function accountButtonTitle(acc) {
  const note = typeof acc.note === 'string' ? acc.note.trim() : '';
  return note ? acc.email + ' — ' + note : acc.email;
}

// Build one sidebar row for an account. `runtimeIndex` is the stable internal
// index (used for views/login state); `displayPos` is the visible order number
// (used for the row number).
function appendAccountRow(acc, runtimeIndex, displayPos) {
  const num = String(displayPos + 1).padStart(2, '0');
  const at = acc.email.indexOf('@');
  const local = at >= 0 ? acc.email.slice(0, at) : acc.email;
  const domain = at >= 0 ? acc.email.slice(at) : '';

  const item = document.createElement('div');
  item.className = 'account-item';
  item.style.setProperty('--row-delay', String(Math.min(displayPos * 18, 180)));

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'account';
  btn.title = accountButtonTitle(acc);

  const numEl = document.createElement('span');
  numEl.className = 'num';
  numEl.textContent = num;

  const metaEl = document.createElement('span');
  metaEl.className = 'meta';

  const emailEl = document.createElement('span');
  emailEl.className = 'email';
  const localEl = document.createElement('span');
  localEl.className = 'local';
  localEl.textContent = local;
  const domainEl = document.createElement('span');
  domainEl.className = 'domain';
  domainEl.textContent = domain;
  emailEl.append(localEl, domainEl);

  const statusEl = document.createElement('span');
  statusEl.className = 'status';
  const dotEl = document.createElement('span');
  const prevStatus = statusInfo[runtimeIndex];
  dotEl.className = prevStatus && prevStatus.state ? 'dot ' + prevStatus.state : 'dot';
  const statusTextEl = document.createElement('span');
  statusTextEl.className = 'status-text';
  statusTextEl.textContent = prevStatus ? prevStatus.label : 'Not loaded';
  statusEl.append(dotEl, statusTextEl);
  metaEl.append(emailEl, statusEl);

  btn.append(numEl, metaEl);
  btn.onclick = () => selectAccount(runtimeIndex);

  const delBtn = document.createElement('button');
  delBtn.type = 'button';
  delBtn.className = 'account-delete';
  delBtn.title = 'Delete account';
  delBtn.setAttribute('aria-label', 'Delete ' + acc.email);
  delBtn.dataset.email = acc.email;
  delBtn.innerHTML =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M3 6h18"></path><path d="M8 6V4h8v2"></path>' +
    '<path d="M19 6l-1 14H6L5 6"></path><path d="M10 11v6M14 11v6"></path></svg>';
  delBtn.onclick = (e) => {
    e.stopPropagation();
    openDeleteDialog(runtimeIndex);
  };

  const editBtn = document.createElement('button');
  editBtn.type = 'button';
  editBtn.className = 'account-edit';
  editBtn.title = 'Edit account';
  editBtn.setAttribute('aria-label', 'Edit ' + acc.email);
  editBtn.dataset.email = acc.email;
  editBtn.innerHTML =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M12 20h9"></path>' +
    '<path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"></path></svg>';
  editBtn.onclick = (e) => {
    e.stopPropagation();
    openEditDialog(runtimeIndex);
  };

  item.append(btn, editBtn, delBtn);
  listEl.appendChild(item);
  buttons[runtimeIndex] = btn;
}

// Rebuild all sidebar rows in current order (row numbers follow the visible
// order, while each row keeps its stable runtime index).
function renderSidebar() {
  buttons.length = 0;
  listEl.textContent = '';
  let pos = 0;
  accounts.forEach((acc, i) => {
    if (!acc) return;
    appendAccountRow(acc, i, pos);
    pos++;
  });
  if (activeIndex >= 0 && buttons[activeIndex]) {
    buttons[activeIndex].classList.add('active');
  }
}
renderSidebar();

// Register a newly added account in memory (state arrays + sidebar row) and
// start its background auto-login through the boot queue.
function addLocalAccount(acc) {
  const i = accounts.length;
  accounts.push(acc);
  views.push(null);
  statusInfo.push(null);
  loginState.push('idle');
  loginTokens.push(0);
  loginWatchdogs.push(null);
  loginSettled.push(false);
  settleWaiters.push(null);
  renderSidebar();
  updateAccountCounts();
  applySearchFilter();
  ensureView(i, { queued: true });
  queuedAccounts.add(i);
  queueList.push(i);
  runLoginQueue();
  return i;
}

// Search across emails + aliases + private notes
function applySearchFilter() {
  const q = searchEl.value.trim().toLowerCase();
  let visible = 0;
  activeIndices().forEach((i) => {
    const acc = accounts[i];
    const aliases = Array.isArray(acc.aliases) ? acc.aliases : [];
    const note = typeof acc.note === 'string' ? acc.note.toLowerCase() : '';
    const hit = !q || acc.email.includes(q) || aliases.some((a) => a.includes(q)) || note.includes(q);
    if (buttons[i]) {
      const item = buttons[i].closest('.account-item') || buttons[i];
      item.style.display = hit ? '' : 'none';
      if (hit) visible++;
    }
  });
  listEl.dataset.empty = q && visible === 0 ? 'true' : 'false';
}
searchEl.addEventListener('input', applySearchFilter);
searchEl.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (searchEl.value) {
    searchEl.value = '';
    searchEl.dispatchEvent(new Event('input', { bubbles: true }));
  } else {
    searchEl.blur();
  }
});

// Toolbar
function activeView() { return activeIndex >= 0 ? views[activeIndex] : null; }
document.getElementById('back').onclick = () => { const wv = activeView(); if (wv && wv.canGoBack()) wv.goBack(); };
document.getElementById('forward').onclick = () => { const wv = activeView(); if (wv && wv.canGoForward()) wv.goForward(); };
document.getElementById('reload').onclick = () => { const wv = activeView(); if (wv) wv.reload(); };

// ---------- Delete account (confirm dialog) ----------
let pendingDeleteIndex = -1;

function openDeleteDialog(i) {
  const acc = accounts[i];
  if (!acc) return;
  pendingDeleteIndex = i;
  confirmMessageEl.textContent = 'Delete this account?';
  if (confirmTargetEl) confirmTargetEl.textContent = acc.email;
  confirmBackdropEl.hidden = false;
  confirmDeleteEl.disabled = false;
  if (confirmCancelEl) confirmCancelEl.focus();
}

function closeDeleteDialog() {
  confirmBackdropEl.hidden = true;
  pendingDeleteIndex = -1;
}

if (confirmCancelEl) confirmCancelEl.addEventListener('click', closeDeleteDialog);
if (confirmBackdropEl) {
  confirmBackdropEl.addEventListener('click', (e) => {
    if (e.target === confirmBackdropEl) closeDeleteDialog();
  });
}
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (editBackdropEl && !editBackdropEl.hidden) {
    e.preventDefault();
    closeEditDialog();
    return;
  }
  if (!confirmBackdropEl.hidden) {
    e.preventDefault();
    closeDeleteDialog();
  }
});

if (confirmDeleteEl) {
  confirmDeleteEl.addEventListener('click', async () => {
    const i = pendingDeleteIndex;
    if (i < 0 || !accounts[i]) { closeDeleteDialog(); return; }
    const acc = accounts[i];
    confirmDeleteEl.disabled = true;

    // Tear down the account's webview first so the session partition is free.
    const wv = views[i];
    if (wv) {
      try { wv.remove(); } catch (_) {}
    }
    views[i] = null;
    queuedAccounts.delete(i);
    const qk = queueList.indexOf(i);
    if (qk !== -1) queueList.splice(qk, 1);
    clearLoginWatchdog(i);
    loginTokens[i]++;
    loginState[i] = 'idle';
    markLoginSettled(i);

    let res = null;
    try {
      if (window.atomicAPI && typeof window.atomicAPI.deleteAccount === 'function') {
        res = await window.atomicAPI.deleteAccount(acc.email);
      }
    } catch (_) {}
    closeDeleteDialog();
    confirmDeleteEl.disabled = false;

    if (!res || !res.ok) {
      loginSettled[i] = false;
      statusInfo[i] = null;
      if (buttons[i]) setStatus(i, 'login', 'Delete failed · Try again');
      toast('Could not delete account: ' + ((res && res.error) || 'unknown error'));
      return;
    }

    accounts[i] = null;
    statusInfo[i] = null;
    const wasActive = activeIndex === i;
    if (wasActive) {
      activeIndex = -1;
      hideAllViews();
      if (guidePageEl.hidden && settingsPageEl.hidden) {
        emptyEl.style.display = '';
        currentEmailEl.textContent = 'Select an account';
      }
    }
    renderSidebar();
    updateAccountCounts();
    applySearchFilter();
    toast('Account deleted: ' + acc.email);
  });
}

// ---------- Edit account (note + password) modal ----------
let pendingEditIndex = -1;

function setEditMessage(kind, text) {
  if (!editErrorEl || !editSuccessEl) return;
  editErrorEl.hidden = kind !== 'error';
  editSuccessEl.hidden = kind !== 'success';
  if (kind === 'error') editErrorEl.textContent = text;
  if (kind === 'success') editSuccessEl.textContent = text;
}

function openEditDialog(i) {
  const acc = accounts[i];
  if (!acc || !editBackdropEl) return;
  pendingEditIndex = i;
  if (editEmailEl) editEmailEl.textContent = acc.email;
  if (editNoteEl) editNoteEl.value = acc.note || '';
  if (editPasswordEl) {
    editPasswordEl.value = acc.password || '';
    editPasswordEl.type = 'password';
  }
  if (toggleEditPasswordEl) {
    toggleEditPasswordEl.textContent = 'Show';
    toggleEditPasswordEl.setAttribute('aria-label', 'Show password');
  }
  setEditMessage('none', '');
  if (editSaveEl) editSaveEl.disabled = false;
  editBackdropEl.hidden = false;
  setTimeout(() => {
    try { editNoteEl.focus(); } catch (_) {}
  }, 30);
}

function closeEditDialog() {
  if (editBackdropEl) editBackdropEl.hidden = true;
  pendingEditIndex = -1;
  if (editPasswordEl) editPasswordEl.value = '';
}

if (toggleEditPasswordEl && editPasswordEl) {
  toggleEditPasswordEl.addEventListener('click', () => {
    const show = editPasswordEl.type === 'password';
    editPasswordEl.type = show ? 'text' : 'password';
    toggleEditPasswordEl.textContent = show ? 'Hide' : 'Show';
    toggleEditPasswordEl.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    editPasswordEl.focus();
  });
}

if (editCancelEl) editCancelEl.addEventListener('click', closeEditDialog);
if (editBackdropEl) {
  editBackdropEl.addEventListener('click', (e) => {
    if (e.target === editBackdropEl) closeEditDialog();
  });
}

if (editCopyEmailEl) {
  editCopyEmailEl.addEventListener('click', async () => {
    const acc = accounts[pendingEditIndex];
    if (!acc) return;
    try {
      if (window.atomicAPI && typeof window.atomicAPI.copyText === 'function') {
        await window.atomicAPI.copyText(acc.email);
      }
    } catch (_) {}
    toast('Email copied');
  });
}

if (editCopyPasswordEl) {
  editCopyPasswordEl.addEventListener('click', async () => {
    const acc = accounts[pendingEditIndex];
    if (!acc) return;
    const value = (editPasswordEl && editPasswordEl.value) || acc.password || '';
    if (!value) return;
    try {
      if (window.atomicAPI && typeof window.atomicAPI.copyText === 'function') {
        await window.atomicAPI.copyText(value);
      }
    } catch (_) {}
    toast('Password copied');
  });
}

if (editSaveEl) {
  editSaveEl.addEventListener('click', async () => {
    const i = pendingEditIndex;
    const acc = i >= 0 ? accounts[i] : null;
    if (!acc) {
      closeEditDialog();
      return;
    }
    const password = editPasswordEl ? editPasswordEl.value : '';
    const note = editNoteEl ? editNoteEl.value.trim() : '';
    if (!password) {
      setEditMessage('error', 'Password cannot be empty.');
      return;
    }
    editSaveEl.disabled = true;
    editErrorEl.hidden = true;
    let res = null;
    try {
      if (window.atomicAPI && typeof window.atomicAPI.updateAccount === 'function') {
        res = await window.atomicAPI.updateAccount({ email: acc.email, password, note });
      }
    } catch (_) {}
    editSaveEl.disabled = false;
    if (!res || !res.ok) {
      setEditMessage('error', (res && res.error) || 'Could not save changes.');
      return;
    }
    const saved = res.account || {};
    acc.password = typeof saved.password === 'string' ? saved.password : password;
    acc.note = typeof saved.note === 'string' ? saved.note : note;
    if (buttons[i]) {
      buttons[i].title = accountButtonTitle(acc);
    }
    closeEditDialog();
    applySearchFilter();
    toast('Account updated');
  });
}

// Startup: create lightweight placeholder views for every account (no
// network, no login yet). They stay "Queued · Click to load" until their turn
// in the background queue — or until the user clicks one, which jumps it to
// the front and starts its login immediately. Two accounts log in at a time
// in the background (smooth + fast), and clicking a queued account starts it
// right away.
const LOGIN_CONCURRENCY = 2;
let queueRunning = false;
let queueActive = 0;
const queueList = []; // runtime indices waiting for their login turn

function pendingLoginAccounts() {
  return activeIndices().filter((i) => views[i] && (loginState[i] === 'idle' || loginState[i] === 'running'));
}

// Start the first navigation for a placeholder <webview>. Electron requires
// the guest to be attached and ready before loadURL() is called; navigating
// on a fixed timer can fail for the very first webviews created at startup
// and leave those accounts stuck on "Loading…". Wait for dom-ready/did-attach
// (with a short failsafe) and then load the sign-in page.
function navigatePlaceholder(i, wv, token) {
  let started = false;
  const go = () => {
    if (started) return;
    if (!accounts[i] || !wv.isConnected || loginTokens[i] !== token) return;
    let cur = '';
    try { cur = wv.getURL(); } catch (_) {}
    if (cur && cur !== 'about:blank') { started = true; return; }
    started = true;
    try {
      if (typeof wv.loadURL === 'function') {
        const p = wv.loadURL(SIGN_IN_URL);
        if (p && typeof p.catch === 'function') {
          p.catch(() => {
            started = false;
            try {
              if (wv.getAttribute('src') === 'about:blank') wv.setAttribute('src', SIGN_IN_URL);
            } catch (_) {}
          });
        }
      } else {
        wv.setAttribute('src', SIGN_IN_URL);
      }
    } catch (_) {
      started = false;
      try { wv.setAttribute('src', SIGN_IN_URL); } catch (__) {}
    }
  };
  if (wv.__ammReady || (typeof wv.getWebContentsId === 'function' && (() => { try { return wv.getWebContentsId() > 0; } catch (_) { return false; } })())) {
    setTimeout(go, 0);
    return;
  }
  wv.addEventListener('dom-ready', go, { once: true });
  wv.addEventListener('did-attach', () => setTimeout(go, 50), { once: true });
  setTimeout(go, 600);
}

function startLogin(i) {
  const wv = views[i];
  if (!wv || !accounts[i]) return false;
  const wasQueued = queuedAccounts.has(i);
  queuedAccounts.delete(i);
  loginState[i] = 'idle';
  loginTokens[i]++;
  clearLoginWatchdog(i);
  loginSettled[i] = false;
  setStatus(i, 'loading', 'Loading…');
  if (wv.getAttribute('src') === 'about:blank') {
    navigatePlaceholder(i, wv, loginTokens[i]);
  } else if (!wasQueued) {
    try { wv.reload(); } catch (_) {}
  }
  return true;
}

async function loginWorker(index) {
  while (queueList.length) {
    const i = queueList.shift();
    if (!accounts[i] || !views[i] || !queuedAccounts.has(i)) continue;
    startLogin(i);
    // Wait for this account's login to settle (signed in, failed, or timeout)
    // before this worker takes the next waiting account.
    await waitForLoginSettled(i, 45000);
    await new Promise((r) => setTimeout(r, 100));
  }
}

function runLoginQueue() {
  if (queueRunning && queueActive >= LOGIN_CONCURRENCY) return;
  queueRunning = true;
  // Start workers up to the concurrency limit; each worker exits when the
  // queue is empty, freeing its slot for later accounts (e.g. newly added).
  while (queueActive < LOGIN_CONCURRENCY && queueList.length) {
    queueActive++;
    loginWorker().finally(() => {
      queueActive--;
      if (queueList.length) {
        runLoginQueue();
      } else if (queueActive === 0) {
        queueRunning = false;
      }
    });
  }
  if (queueActive === 0) queueRunning = false;
}

// Re-attach lightweight listeners to webviews that survived a renderer reload.
function reattachAdoptedViews() {
  views.forEach((wv, i) => {
    if (!wv) return;
    let url = '';
    try { url = wv.getURL(); } catch (_) {}
    if (!url || url === 'about:blank') return; // placeholder handled by queued startup
    queuedAccounts.delete(i);
    statusFromUrl(i, url);
    attemptAutoLogin(i);
    installAutoDismiss(i);
  });
}

function setupQueuedStartup() {
  // Adopt webviews that survived a renderer reload (Cmd+R / dev reload).
  const existing = Array.from(viewsEl.querySelectorAll('webview'));
  existing.forEach((wv) => {
    const idxAttr = wv.dataset ? wv.dataset.accountIndex : '';
    const i = idxAttr !== '' ? parseInt(idxAttr, 10) : -1;
    if (Number.isInteger(i) && i >= 0 && i < accounts.length && accounts[i] && !views[i]) {
      views[i] = wv;
    } else if (!Number.isInteger(i) || i < 0 || i >= accounts.length || !accounts[i]) {
      try { wv.remove(); } catch (_) {}
    }
  });
  // Create placeholder views for each account (blank, no network yet).
  activeIndices().forEach((i) => {
    if (!views[i]) ensureView(i, { queued: true });
    let url = '';
    try { url = views[i].getURL(); } catch (_) {}
    if (!url || url === 'about:blank') {
      queuedAccounts.add(i);
      setStatus(i, 'queued', 'Queued · Click to load');
    } else {
      queuedAccounts.delete(i);
    }
    views[i].classList.remove('visible');
    setGuestVisible(views[i], false);
  });
  refreshQueue();
  runLoginQueue();
}

// Rebuild the waiting queue: every queued account in sidebar order.
function refreshQueue() {
  queueList.length = 0;
  activeIndices().forEach((i) => {
    if (accounts[i] && queuesForLogin(i)) queueList.push(i);
  });
  const alreadyLoading = activeIndices().filter((i) =>
    views[i] && !queuedAccounts.has(i) && (loginState[i] === 'running' || loginState[i] === 'done')
  ).length;
  queueActive = alreadyLoading;
  queueRunning = queueActive > 0;
}
function queuesForLogin(i) {
  return !!(views[i] && queuedAccounts.has(i));
}

if (appLocked) {
  showLockScreen(true);
} else {
  startAppAccountsOnce();
  resetIdleTimer();
}