// UI acceptance check for Atomic Mail Manager (Graphite UI).
// Static checks always run. Live checks run when an Electron debug instance
// is reachable at http://127.0.0.1:9223/json.
//
// Usage: node tests/ui-check.mjs

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');
const js = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const mainJs = fs.readFileSync(path.join(root, 'main.js'), 'utf8');
const skillMd = fs.readFileSync(path.join(root, 'SKILL.md'), 'utf8');

let failed = 0;
let passed = 0;

function check(name, ok, detail) {
  if (ok) {
    passed++;
    console.log('PASS', name);
  } else {
    failed++;
    console.log('FAIL', name + (detail ? ' — ' + detail : ''));
  }
}

// ---------------- Static checks ----------------
check('index.html: no inline style attributes', !/\sstyle\s*=/.test(html));
check('index.html: no inline <style> tag', !/<style[\s>]/i.test(html));
check('index.html: links styles.css', /href="styles\.css"/.test(html));
check('index.html: loads app.js', /src="app\.js"/.test(html));

const requiredIds = [
  'search', 'account-list', 'open-guide', 'toolbar', 'back', 'forward', 'reload',
  'current-email', 'views', 'empty-state', 'guide-page', 'guide-body', 'toast',
  'muse-guide', 'download-skill', 'muse-steps',
];
for (const id of requiredIds) {
  const count = (html.match(new RegExp(`id="${id}"`, 'g')) || []).length;
  check(`index.html: #${id} exists once`, count === 1, `count=${count}`);
}

for (const gone of ['copy-email', 'toggle-aliases', 'open-external', 'alias-panel', 'load-all', 'sidebar-hint', 'hint-keys']) {
  check(`index.html: removed #${gone} stays gone`, !html.includes(gone));
}

// Sidebar footer: "📖 User Guide" nav item -> full User Guide page.
check('index.html: sidebar footer holds the 📖 User Guide nav button',
  /<div class="sidebar-footer">[\s\S]*?<button id="open-guide"[\s\S]*?📖[\s\S]*?<span class="guide-label">User Guide<\/span>[\s\S]*?<\/button>[\s\S]*?<\/div>/.test(html));

const guideStart = html.indexOf('<section id="guide-page"');
const guideEnd = html.indexOf('<div id="toast"');
const guideSection = guideStart !== -1 && guideEnd > guideStart ? html.slice(guideStart, guideEnd) : '';
check('index.html: User Guide page is hidden by default and has header + body',
  /<section id="guide-page"[^>]*\bhidden\b/.test(html) && /<h1 class="guide-title">User Guide<\/h1>/.test(html) &&
  /<div id="guide-body" class="guide-body">[\s\S]*?<section class="guide-section"/.test(html));

// Muse AI skill section: download SKILL.md -> give to Muse AI -> full step by step.
const museMatch = guideSection.match(/<section class="guide-section" id="muse-guide">[\s\S]*?<\/section>/);
const museSection = museMatch ? museMatch[0] : '';
check('index.html: User Guide has "Create accounts with Muse AI" section',
  museSection.includes('<h2>Create accounts with Muse AI</h2>') &&
  /<button id="download-skill"[^>]*>Download SKILL\.md<\/button>/.test(museSection));
check('index.html: Muse AI section has 4 steps',
  (museSection.match(/<li>/g) || []).length === 4 && /<ol id="muse-steps" class="guide-steps">/.test(museSection));
for (const [label, needle] of [
  ['step 1 download skill file', 'Download the skill file.'],
  ['step 1 saves to Downloads', 'The file is saved in your Downloads folder.'],
  ['step 2 give file to Muse AI', 'Give the file to Muse AI.'],
  ['step 2 upload SKILL.md to Muse AI', 'upload the downloaded <code>SKILL.md</code> file to the chat. This gives Muse all the Atomic Mail rules and the complete workflow.'],
  ['step 3 tell Muse what to create', 'Tell Muse what to create.'],
  ['step 3 count/pattern/name/aliases/captcha', 'how many accounts, the username pattern (or say "all details random"), the name on the accounts, whether you want 10 aliases, and your captcha choice'],
  ['step 4 save result + test with 1', 'Test with 1 account first — a full run can take about 10–30 minutes, and 10 aliases add more time.'],
]) {
  check(`index.html: Muse AI guide — ${label}`, museSection.includes(needle));
}
for (const removed of [
  'Confirm Muse\'s plan.',
  'Enter the password only in the Secure Vault card.',
  'Choose the seed-phrase option.',
  'Handle the captcha.',
  'Wait for the verified report.',
  'If something blocks it.',
]) {
  check(`index.html: removed Muse step stays gone — ${removed}`, !museSection.includes(removed));
}
check('SKILL.md: bundled skill file exists with the full Muse skill content',
  skillMd.length > 5000 &&
  skillMd.includes('Atomic Mail account creation — auto') &&
  skillMd.includes('Private example — not use this. this is only for example.') &&
  skillMd.includes('## Hard rules (never break)') &&
  skillMd.includes('## A to Z: creating one account') &&
  skillMd.includes('## The Manager app (all accounts logged in together)'));
check('index.html: User Guide lead explains the AI automation + captcha-only job',
  /guide-lead">Create as many Atomic Mail accounts as you want with AI automation\./.test(html) &&
  /your only job is to solve the captcha\./.test(html));
// Removed per user request: SKILL.md preview + all legacy guide sections + user prompt.
check('index.html: User Guide has only the Muse AI section', (guideSection.match(/<section class="guide-section/g) || []).length === 1);
for (const gone of [
  ['SKILL.md preview head', 'Skill file content (SKILL.md)'],
  ['SKILL.md preview block', 'skill-file-text'],
  ['Step by step section', '<h2>Step by step</h2>'],
  ['AI button step', 'AI diye notun account banao'],
  ['Unlimited section', '<h2>Unlimited</h2>'],
  ['Password &amp; seed phrase section', '<h2>Password &amp; seed phrase</h2>'],
  ['If something goes wrong section', '<h2>If something goes wrong</h2>'],
  ['User prompt section', '<h2>User prompt</h2>'],
  ['Prompt text', 'Amar Electron app "Atomic Mail Manager"'],
  ['Prompt copy button', 'copy-prompt'],
  ['Prompt copy label', 'Prompt copy koro'],
]) {
  check(`index.html: removed guide content stays gone — ${gone[0]}`, !html.includes(gone[1]));
}
check('styles.css: full User Guide styles defined, old load-all/hint styles removed',
  /\.guide-nav\s*\{/.test(css) && /\.guide-page\s*\{/.test(css) && /\.guide-sheet\s*\{/.test(css) &&
  /\.guide-lead\s*\{/.test(css) && /\.guide-steps\s*\{/.test(css) && /\.guide-callout\s*\{/.test(css) &&
  /\.guide-copy-btn\s*\{/.test(css) && /\.guide-prompt\s*\{/.test(css) &&
  /\.guide-skill-actions\s*\{/.test(css) && /\.guide-skill-preview\s*\{/.test(css) &&
  !/\.load-all\b/.test(css) && !/^\.hint\s*\{/m.test(css));

const toolbarMatch = html.match(/<div id="toolbar">([\s\S]*?)<\/div>\s*<div id="content">/);
check('index.html: #toolbar block found', !!toolbarMatch);
if (toolbarMatch) {
  const btnIds = [...toolbarMatch[1].matchAll(/<button[^>]*id="([^"]+)"/g)].map((m) => m[1]);
  check(
    'index.html: toolbar has exactly back/forward/reload buttons',
    JSON.stringify(btnIds) === JSON.stringify(['back', 'forward', 'reload']),
    JSON.stringify(btnIds)
  );
  const svgCount = (toolbarMatch[1].match(/<svg\b/g) || []).length;
  check('index.html: toolbar buttons use inline SVG icons', svgCount === 3, `svg=${svgCount}`);
}

const tokenChecks = [
  ['--bg', '#08090A'],
  ['--panel', '#0F1011'],
  ['--accent', '#5E69D1'],
  ['--online', '#4CB782'],
];
for (const [name, value] of tokenChecks) {
  const re = new RegExp(`${name}\\s*:\\s*${value}\\b`, 'i');
  check(`styles.css: token ${name} = ${value}`, re.test(css));
}
check('styles.css: has :focus-visible rule', /:focus-visible/.test(css));
check('styles.css: has prefers-reduced-motion rule', /prefers-reduced-motion/.test(css));
check('styles.css: sidebar width token is 316px', /--sidebar-w\s*:\s*316px/.test(css));

for (const needle of ['status-text', 'kbd', 'metaKey', 'Escape']) {
  check(`app.js: handles "${needle}"`, js.includes(needle));
}

// Sequential startup login queue + click-to-open priority.
check('app.js: startup does not create every account webview at once',
  !/accounts\.forEach\(\(_, i\) => setTimeout\(\(\) => ensureView\(i\), i \* 150\)\)/.test(js));
check('app.js: defines sequential boot queue (runBootQueue + bootQueue)',
  /const bootQueue = accounts\.map\(\(_, i\) => i\)/.test(js) && /async function runBootQueue\(\)/.test(js));
check('app.js: startup kicks runBootQueue once (not all parallel)',
  /setTimeout\(runBootQueue,\s*300\)/.test(js));
check('app.js: queue waits for each login to settle before the next',
  /await waitForLoginSettled\(i,\s*45000\)/.test(js) && /function markLoginSettled\(i\)/.test(js));
check('app.js: clicking an account starts/opens it immediately (leaves boot queue)',
  /function selectAccount\(i\)[\s\S]*?removeFromBootQueue\(i\)[\s\S]*?ensureView\(i\)/.test(js));
check('app.js: load-all handler removed (automatic one-by-one queue only)',
  !js.includes("getElementById('load-all')") && !js.includes('All accounts loaded') && !js.includes("setText('hint-keys'"));
check('app.js: User Guide page opens/closes with account selection',
  /function openGuide\(\)/.test(js) && /guideNavEl\.onclick = openGuide/.test(js) &&
  /function selectAccount\(i\)[\s\S]*?guidePageEl\.hidden = true/.test(js) &&
  /function openGuide\(\)[\s\S]*?guidePageEl\.hidden = false/.test(js) &&
  /currentEmailEl\.textContent = 'User Guide'/.test(js));
check('app.js: openGuide hides account views, active rows and empty state',
  /function openGuide\(\)[\s\S]*?emptyEl\.style\.display = 'none'[\s\S]*?classList\.remove\('visible'\)/.test(js));
check('app.js: prompt copy + skill preview code removed', !/copyPromptBtnEl|userPromptEl|userSkillEl|Prompt copy koro/.test(js));
check('main.js: clipboard:write-text IPC handler copies text via Electron clipboard',
  /ipcMain\.handle\('clipboard:write-text'/.test(mainJs) && /clipboard\.writeText\(text\)/.test(mainJs));
const preloadJs = fs.readFileSync(path.join(root, 'preload.js'), 'utf8');
check('preload.js: exposes atomicAPI.copyText',
  /copyText:\s*\(text\)\s*=>\s*ipcRenderer\.invoke\('clipboard:write-text',\s*text\)/.test(preloadJs));
check('app.js: Download SKILL.md button saves via IPC and shows feedback',
  /downloadSkillBtnEl\.addEventListener\('click'/.test(js) &&
  /window\.atomicAPI\.downloadSkill\(\)/.test(js) &&
  /downloadSkillBtnEl\.dataset\.savedPath = savedPath/.test(js) &&
  /toast\('Skill saved to Downloads \(' \+ savedName \+ '\)'\)/.test(js) &&
  /downloadSkillBtnEl\.textContent = 'Downloaded!'/.test(js));
check('main.js: skill:get + skill:download read SKILL.md and save a unique copy to Downloads',
  /ipcMain\.on\('skill:get'/.test(mainJs) &&
  /ipcMain\.handle\('skill:download'/.test(mainJs) &&
  /path\.join\(__dirname,\s*'SKILL\.md'\)/.test(mainJs) &&
  /readSkillFile\(\)/.test(mainJs) &&
  /app\.getPath\('downloads'\)/.test(mainJs) &&
  /SKILL \(\$\{n\}\)\.md/.test(mainJs) &&
  /fs\.writeFileSync\(target,\s*content,\s*'utf8'\)/.test(mainJs));
check('preload.js: exposes atomicSkill + atomicAPI.downloadSkill',
  /sendSync\('skill:get'\)/.test(preloadJs) &&
  /exposeInMainWorld\('atomicSkill',\s*skill\)/.test(preloadJs) &&
  /downloadSkill:\s*\(\)\s*=>\s*ipcRenderer\.invoke\('skill:download'\)/.test(preloadJs));

// Right-click context menu inside webviews (and app shell).
check('main.js: requires Menu + clipboard from electron',
  /const \{[^}]*\bMenu\b[^}]*\bclipboard\b[^}]*\}\s*=\s*require\('electron'\)/.test(mainJs) ||
  /const \{[^}]*\bclipboard\b[^}]*\bMenu\b[^}]*\}\s*=\s*require\('electron'\)/.test(mainJs));
check('main.js: listens for context-menu events and pops up a native Menu',
  /contents\.on\('context-menu'/.test(mainJs) && /Menu\.buildFromTemplate\(template\)/.test(mainJs) && /menu\.popup\(/.test(mainJs));
check('main.js: every webview gets the context menu handler',
  /if \(contents\.getType\(\) === 'webview'\) \{[\s\S]*?attachContextMenu\(contents, true\)/.test(mainJs));
check('main.js: app shell window also gets edit context menu',
  /attachContextMenu\(win\.webContents, false\)/.test(mainJs));
for (const label of ['Back', 'Forward', 'Reload', 'Open Link in Browser', 'Copy Link Address', 'Cut', 'Copy', 'Paste', 'Select All', 'Copy Image', 'Add to Dictionary']) {
  check(`main.js: context menu includes "${label}"`, mainJs.includes(`label: '${label}'`));
}

// All UI copy is English (no Banglish/Bengali strings in the interface).
for (const [label, needle] of [
  ['User Guide label', html.includes('>User Guide<')],
  ['User Guide sidebar emoji', html.includes('📖')],
  ['Muse AI guide heading', html.includes('<h2>Create accounts with Muse AI</h2>')],
  ['Download SKILL.md button', html.includes('>Download SKILL.md</button>')],
  ['Select an account', html.includes('>Select an account<')],
  ['English empty-state copy', html.includes('Select an account on the left. Each account keeps its own login session')],
  ['English search placeholder', html.includes('placeholder="Search account or alias…"')],
  ['status: Signed in', js.includes("'Signed in · inbox ready'")],
  ['status: Signing in automatically', js.includes("'Signing in automatically…'")],
  ['status: Signing in', js.includes("'Signing in…'")],
  ['status: Sign in required', js.includes("'Sign in required'")],
  ['status: Login failed', js.includes("'Login failed · Reload to retry'")],
  ['status: Failed to load', js.includes("'Failed to load · Try again'")],
  ['status: Not loaded', js.includes("'Not loaded'")],
  ['status: Loading', js.includes("'Loading…'")],
]) {
  check(`UI copy is English: ${label}`, needle);
}
const banglishWords = /\b(?:hocche|hoyeche|koro|korbe|korte|ache|hobe|ekta|sob|baki|pawa|jayni|nei|asheni|theke|diye|kholo|korlei|prottek|abar|kotha|hoyni)\b/i;
const bengaliScript = /[\u0980-\u09FF]/;
const uiSources = { 'index.html': html, 'app.js': js, 'main.js': mainJs };
for (const [file, text] of Object.entries(uiSources)) {
  const hit = text.split('\n').find((line) => banglishWords.test(line) || bengaliScript.test(line));
  check(`${file}: no Banglish/Bengali text left`, !hit, hit ? hit.trim().slice(0, 100) : '');
}

// Hidden native title bar (macOS): hidden + custom traffic-light position; the
// traffic lights share the 52px top band with the sidebar brand (Chrome-style).
check("main.js: macOS uses titleBarStyle 'hidden'", /titleBarStyle:\s*isMac\s*\?\s*'hidden'\s*:\s*'default'/.test(mainJs));
check('main.js: custom trafficLightPosition on macOS', /trafficLightPosition:\s*isMac\s*\?\s*\{\s*x:\s*16,\s*y:\s*18\s*\}/.test(mainJs));
check('index.html: sidebar wraps brand in .sidebar-top', /<div class="sidebar-top">\s*<div class="brand">/.test(html));
check('index.html: old #sidebar-drag strip removed', !/sidebar-drag/.test(html));
check('styles.css: defines drag regions', /-webkit-app-region:\s*drag/.test(css) && /-webkit-app-region:\s*no-drag/.test(css));
check('styles.css: top band is 52px (toolbar token)', /--toolbar-h\s*:\s*52px/.test(css));
check('app.js: sets mac class on html', /classList\.add\('mac'\)/.test(js));

// Sidebar branding: logo, professional name block, stats, section heading.
const brandMatch = html.match(/<div class="brand">([\s\S]*?)<\/div>\s*<div class="brand-stats"/);
check('index.html: .brand block precedes .brand-stats', !!brandMatch);
if (brandMatch) {
  check('index.html: brand has inline SVG logo', /<svg\b[^>]*class="brand-logo"/.test(brandMatch[1]));
  check('index.html: brand logo is the official Atomic Mail mark (viewBox 926x919, #0DF189)',
    /class="brand-logo"[^>]*viewBox="0 0 926 919"/.test(brandMatch[1]) && brandMatch[1].includes('#0DF189'));
  check('index.html: brand title is Atomic Mail Manager',
    /class="brand-name">Atomic Mail <span class="brand-name-accent">Manager<\/span>/.test(brandMatch[1]));
  check('index.html: Command Center eyebrow removed', !/brand-eyebrow|Command Center/.test(brandMatch[1]));
}
check('index.html: #stat-accounts exists once', (html.match(/id="stat-accounts"/g) || []).length === 1);
check('index.html: aliases stat removed', !/stat-aliases/.test(html) && !/<span class="brand-stat-label">Aliases</.test(html));
check('index.html: brand-stats has exactly 2 cells', (html.match(/class="brand-stat"/g) || []).length === 2);
check('app.js: no stat-aliases reference', !js.includes('stat-aliases'));
check('index.html: accounts heading uses section-title + section-line + count pill',
  /class="section-title">Accounts</.test(html) && /class="section-line"/.test(html));
check('index.html: empty state reuses the official logo', /class="empty-logo"/.test(html) && /class="empty-logo"[^>]*viewBox="0 0 926 919"/.test(html));

// Toolbar: nav buttons + email grouped in a centered cluster.
if (toolbarMatch) {
  const centerMatch = toolbarMatch[1].match(/<div class="toolbar-center">([\s\S]*?)<\/div>\s*<\/div>\s*$/);
  check('index.html: toolbar wraps items in .toolbar-center', !!centerMatch);
  if (centerMatch) {
    const inner = centerMatch[1];
    const insideButtons = ['back', 'forward', 'reload'].every((id) => inner.includes(`id="${id}"`));
    check('index.html: .toolbar-center contains back/forward/reload + #current-email',
      insideButtons && inner.includes('id="current-email"'));
  }
  check('styles.css: #toolbar centers its content', /#toolbar\s*\{[^}]*justify-content:\s*center/s.test(css));
}

// ---------------- Live checks (optional CDP) ----------------
async function getTargets() {
  try {
    const res = await fetch('http://127.0.0.1:9223/json', { signal: AbortSignal.timeout(1500) });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

const targets = await getTargets();
if (!targets) {
  console.log('SKIP live checks: no Electron debug instance on 127.0.0.1:9223');
} else {
  const mainTarget = targets.find((t) => t.url.includes('index.html'));
  if (!mainTarget) {
    check('live: main window target found', false, 'no index.html target');
  } else {
    const ws = new WebSocket(mainTarget.webSocketDebuggerUrl);
    let seq = 0;
    const pending = new Map();
    const exceptions = [];
    ws.onmessage = (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && pending.has(msg.id)) {
        pending.get(msg.id)(msg);
        pending.delete(msg.id);
      } else if (msg.method === 'Runtime.exceptionThrown') {
        const d = msg.params.exceptionDetails;
        exceptions.push(d.exception?.description || d.text);
      }
    };
    await new Promise((resolve, reject) => {
      ws.onopen = resolve;
      ws.onerror = reject;
    });
    const send = (method, params = {}) =>
      new Promise((resolve) => {
        const id = ++seq;
        pending.set(id, resolve);
        ws.send(JSON.stringify({ id, method, params }));
      });
    const evaluate = async (expression) => {
      const res = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      if (res.result?.exceptionDetails) {
        throw new Error(res.result.exceptionDetails.exception?.description || 'evaluate error');
      }
      return res.result?.result?.value;
    };
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

    await send('Runtime.enable');
    await sleep(200);

    const bg = await evaluate('getComputedStyle(document.body).backgroundColor');
    check('live: body background is #08090A', bg === 'rgb(8, 9, 10)', bg);

    const sidebarW = await evaluate("document.getElementById('sidebar').getBoundingClientRect().width");
    check('live: sidebar width is 316px', Math.round(sidebarW) === 316, String(sidebarW));

    const brandInfo = JSON.parse(await evaluate(`JSON.stringify((() => {
      const logo = document.querySelector('#sidebar .brand svg.brand-logo');
      const lr = logo ? logo.getBoundingClientRect() : null;
      const mark = document.querySelector('#sidebar .brand-mark');
      const mr = mark ? mark.getBoundingClientRect() : null;
      return {
        logo: !!logo && lr.width >= 16 && lr.height >= 16,
        logoSize: lr ? Math.round(lr.width) : 0,
        markSize: mr ? Math.round(mr.width) : 0,
        nameSize: parseFloat(getComputedStyle(document.querySelector('.brand-name')).fontSize),
        name: (document.querySelector('.brand-name') || {}).textContent || '',
        eyebrow: !!document.querySelector('.brand-eyebrow'),
        statCells: document.querySelectorAll('.brand-stats .brand-stat').length,
        statAccounts: (document.getElementById('stat-accounts') || {}).textContent || '',
        statLabels: [...document.querySelectorAll('.brand-stats .brand-stat-label')].map((el) => el.textContent).join(','),
        count: (document.getElementById('accounts-count') || {}).textContent || '',
        sectionTitle: (document.querySelector('#accounts-label .section-title') || {}).textContent || '',
        titleUpper: getComputedStyle(document.querySelector('#accounts-label .section-title')).textTransform,
      };
    })())`));
    const titlebarInfo = JSON.parse(await evaluate(`JSON.stringify((() => {
      const top = document.querySelector('.sidebar-top');
      const tr = top.getBoundingClientRect();
      const tcs = getComputedStyle(top);
      const brand = document.querySelector('#sidebar .brand');
      const br = brand.getBoundingClientRect();
      const sb = document.getElementById('sidebar').getBoundingClientRect();
      const tbEl = document.getElementById('toolbar');
      const tbr = tbEl.getBoundingClientRect();
      const tb = getComputedStyle(tbEl);
      const tc = getComputedStyle(document.querySelector('.toolbar-center'));
      const region = (cs) => cs.webkitAppRegion || cs.appRegion || '';
      return {
        macClass: document.documentElement.classList.contains('mac'),
        topH: Math.round(tr.height),
        topRegion: region(tcs),
        brandLeft: Math.round(br.left),
        brandRight: Math.round(br.right),
        brandCenterY: Math.round((br.top + br.bottom) / 2),
        topCenterY: Math.round(tr.top + tr.height / 2),
        sidebarRight: Math.round(sb.right),
        toolbarH: Math.round(tbr.height),
        toolbarBottom: Math.round(tbr.bottom),
        topBottom: Math.round(tr.bottom),
        toolbarRegion: region(tb),
        centerRegion: region(tc),
        innerH: window.innerHeight,
        outerH: window.outerHeight,
      };
    })())`));
    check('live: html has mac class', titlebarInfo.macClass, JSON.stringify(titlebarInfo));
    check('live: sidebar top band is 52px tall and draggable',
      titlebarInfo.topH === 52 && titlebarInfo.topRegion === 'drag', JSON.stringify(titlebarInfo));
    check('live: brand shares the top band with the traffic lights (same row, clears ~68px cluster)',
      titlebarInfo.brandLeft >= 78 && Math.abs(titlebarInfo.brandCenterY - titlebarInfo.topCenterY) <= 1,
      JSON.stringify(titlebarInfo));
    check('live: brand fits beside traffic lights without overflow',
      titlebarInfo.brandRight <= titlebarInfo.sidebarRight - 6, JSON.stringify(titlebarInfo));
    check('live: sidebar top band and toolbar share the same height + bottom edge',
      titlebarInfo.topH === titlebarInfo.toolbarH && titlebarInfo.topBottom === titlebarInfo.toolbarBottom,
      JSON.stringify(titlebarInfo));
    check('live: toolbar is draggable while the centered pill stays clickable',
      titlebarInfo.toolbarRegion === 'drag' && titlebarInfo.centerRegion === 'no-drag',
      JSON.stringify(titlebarInfo));
    check('live: content fills the full 900px window height (no title bar offset)',
      titlebarInfo.innerH >= 885, JSON.stringify({ innerH: titlebarInfo.innerH, outerH: titlebarInfo.outerH }));

    check('live: sidebar official logo is 24px in a 38px tile',
      brandInfo.logo && brandInfo.markSize === 38 && brandInfo.logoSize === 24, JSON.stringify(brandInfo));
    check('live: brand name is larger (>=16px)', brandInfo.nameSize >= 16, String(brandInfo.nameSize));
    check('live: brand name is Atomic Mail Manager', brandInfo.name === 'Atomic Mail Manager', brandInfo.name);
    check('live: Command Center eyebrow is gone', brandInfo.eyebrow === false, JSON.stringify(brandInfo));
    check('live: stats show 15 Accounts + Ready Auto-login only (count pill 15)',
      brandInfo.statCells === 2 && brandInfo.statAccounts === '15' && brandInfo.count === '15' &&
      brandInfo.statLabels === 'Accounts,Auto-login',
      JSON.stringify(brandInfo));
    check('live: accounts heading uppercase', brandInfo.sectionTitle === 'Accounts' && brandInfo.titleUpper === 'uppercase', JSON.stringify(brandInfo));

    const toolbarInfo = await evaluate(`JSON.stringify((() => {
      const buttons = [...document.querySelectorAll('#toolbar button')].map((b) => {
        const r = b.getBoundingClientRect();
        return { id: b.id, label: b.getAttribute('aria-label') || '', w: Math.round(r.width), h: Math.round(r.height), svg: !!b.querySelector('svg') };
      });
      const tb = document.getElementById('toolbar').getBoundingClientRect();
      const content = document.getElementById('content').getBoundingClientRect();
      const sidebar = document.getElementById('sidebar').getBoundingClientRect();
      return { buttons, toolbarH: Math.round(tb.height), contentW: content.width, sidebarW: sidebar.width, innerW: window.innerWidth };
    })())`);
    const ti = JSON.parse(toolbarInfo);
    check('live: toolbar has 3 nav buttons with aria-labels',
      ti.buttons.length === 3 && ti.buttons.every((b) => b.label.length > 0 && b.svg),
      JSON.stringify(ti.buttons));
    check('live: toolbar height is 52px (50-54)',
      ti.toolbarH >= 50 && ti.toolbarH <= 54, String(ti.toolbarH));
    check('live: nav buttons are 28px squares',
      ti.buttons.every((b) => Math.abs(b.w - 28) <= 2 && Math.abs(b.h - 28) <= 2),
      JSON.stringify(ti.buttons.map((b) => [b.w, b.h])));
    check('live: sidebar + content fills window width',
      Math.abs(ti.sidebarW + ti.contentW - ti.innerW) <= 1,
      JSON.stringify([ti.sidebarW, ti.contentW, ti.innerW]));

    const centerInfo = JSON.parse(await evaluate(`JSON.stringify((() => {
      const tb = document.getElementById('toolbar').getBoundingClientRect();
      const c = document.querySelector('#toolbar .toolbar-center');
      const cr = c.getBoundingClientRect();
      const email = document.getElementById('current-email').getBoundingClientRect();
      const btnIds = [...c.querySelectorAll('button')].map((b) => b.id);
      return {
        dx: Math.round((cr.left + cr.width / 2) - (tb.left + tb.width / 2)),
        dy: Math.round((cr.top + cr.height / 2) - (tb.top + tb.height / 2)),
        btnIds,
        emailInside: email.left >= cr.left - 1 && email.right <= cr.right + 1,
        emailCenterOffset: Math.round((email.left + email.width / 2) - (cr.left + cr.width / 2)),
      };
    })())`));
    check('live: toolbar cluster is horizontally centered', Math.abs(centerInfo.dx) <= 2, JSON.stringify(centerInfo));
    check('live: toolbar cluster is vertically centered', Math.abs(centerInfo.dy) <= 2, JSON.stringify(centerInfo));
    check('live: toolbar cluster holds back/forward/reload + email',
      JSON.stringify(centerInfo.btnIds) === JSON.stringify(['back', 'forward', 'reload']) && centerInfo.emailInside,
      JSON.stringify(centerInfo));

    const rowsInfo = JSON.parse(await evaluate(`JSON.stringify([...document.querySelectorAll('#account-list .account')].map((b) => ({
      num: !!b.querySelector('.num'),
      local: !!b.querySelector('.email .local'),
      domain: !!b.querySelector('.email .domain'),
      dot: !!b.querySelector('.status .dot'),
      statusText: !!b.querySelector('.status .status-text'),
      kbd: !!b.querySelector('kbd.kbd'),
      kbdLabel: (b.querySelector('kbd.kbd') || {}).textContent || '',
    })))`));
    check('live: 15 account rows rendered', rowsInfo.length === 15, String(rowsInfo.length));
    check('live: every row has num/local/domain/dot/status-text/kbd',
      rowsInfo.every((r) => r.num && r.local && r.domain && r.dot && r.statusText && r.kbd && r.kbdLabel.length > 0),
      JSON.stringify(rowsInfo[0]));

    // Click account 2 and verify active state + status integrity.
    await evaluate("document.querySelectorAll('#account-list .account')[1].click()");
    await sleep(600);
    const row2 = JSON.parse(await evaluate(`JSON.stringify((() => {
      const rows = [...document.querySelectorAll('#account-list .account')];
      const b = rows[1];
      const dot = b.querySelector('.status .dot');
      return {
        activeIndex: rows.findIndex((r) => r.classList.contains('active')),
        currentEmail: document.getElementById('current-email').textContent,
        statusText: (b.querySelector('.status .status-text') || {}).textContent || '',
        dotClass: dot ? dot.className : '',
        dotCount: b.querySelectorAll('.status .dot').length,
      };
    })())`));
    check('live: clicking account 2 marks it active', row2.activeIndex === 1, JSON.stringify(row2));
    check('live: current email shows account 2', row2.currentEmail === 'account02@example.com', row2.currentEmail);
    check('live: status text is non-empty after click', row2.statusText.trim().length > 0, row2.statusText);
    check('live: status dot survives status update with a state class',
      row2.dotCount === 1 && /\b(online|loading|login|offline)\b/.test(row2.dotClass),
      row2.dotClass);

    // Search shortcut, filtering, and Escape reset.
    await evaluate("document.activeElement && document.activeElement.blur(); 1");
    await evaluate("document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', code: 'KeyK', metaKey: true, bubbles: true, cancelable: true })); 1");
    const focusedId = await evaluate('document.activeElement && document.activeElement.id');
    check('live: Cmd/Ctrl+K focuses search', focusedId === 'search', String(focusedId));

    await evaluate(`(() => {
      const input = document.getElementById('search');
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      setter.call(input, 'account15');
      input.dispatchEvent(new Event('input', { bubbles: true }));
      return 1;
    })()`);
    const visibleFiltered = await evaluate("[...document.querySelectorAll('#account-list .account')].filter((b) => b.offsetParent !== null).length");
    check('live: search filters to 1 account', visibleFiltered === 1, String(visibleFiltered));

    await evaluate("document.getElementById('search').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); 1");
    const searchValue = await evaluate("document.getElementById('search').value");
    const visibleAfterEscape = await evaluate("[...document.querySelectorAll('#account-list .account')].filter((b) => b.offsetParent !== null).length");
    check('live: Escape clears search and restores 15 rows',
      searchValue === '' && visibleAfterEscape === 15,
      JSON.stringify({ searchValue, visibleAfterEscape }));

    // Sidebar "📖 User Guide" nav item -> full guide page -> copy prompt -> back to an account.
    const guideInfo = JSON.parse(await evaluate(`JSON.stringify((() => {
      const nav = document.getElementById('open-guide');
      const nr = nav.getBoundingClientRect();
      const sb = document.getElementById('sidebar').getBoundingClientRect();
      const page = document.getElementById('guide-page');
      return {
        exists: !!nav,
        icon: (nav.querySelector('.guide-icon') || {}).textContent || '',
        label: (nav.querySelector('.guide-label') || {}).textContent || '',
        inSidebar: nr.left >= sb.left && nr.right <= sb.right && nr.bottom <= sb.bottom,
        nearBottom: Math.round(sb.bottom - nr.bottom),
        pageHiddenInitially: page.hidden,
      };
    })())`));
    check('live: sidebar has 📖 User Guide nav item near the bottom',
      guideInfo.exists && guideInfo.icon.includes('📖') && guideInfo.label === 'User Guide' &&
      guideInfo.inSidebar && guideInfo.nearBottom <= 24,
      JSON.stringify(guideInfo));
    check('live: User Guide page is hidden initially', guideInfo.pageHiddenInitially === true, JSON.stringify(guideInfo));

    await evaluate("document.getElementById('open-guide').click(); 1");
    await sleep(150);
    const guideOpen = JSON.parse(await evaluate(`JSON.stringify((() => {
      const page = document.getElementById('guide-page');
      const pr = page.getBoundingClientRect();
      const sheet = document.querySelector('.guide-sheet').getBoundingClientRect();
      const leadCS = getComputedStyle(document.querySelector('.guide-lead'));
      const dlBtn = document.getElementById('download-skill');
      const dr = dlBtn.getBoundingClientRect();
      return {
        pageVisible: !page.hidden && pr.width > 400 && pr.height > 400,
        sheetVisible: sheet.width > 400 && sheet.height > 200,
        title: (document.querySelector('.guide-title') || {}).textContent || '',
        lead: (document.querySelector('.guide-lead') || {}).textContent || '',
        sections: [...page.querySelectorAll('.guide-section h2')].map((h) => h.textContent),
        sectionCount: page.querySelectorAll('.guide-section').length,
        museSteps: page.querySelectorAll('#muse-steps li').length,
        museStepText: (document.getElementById('muse-steps') || {}).textContent || '',
        museText: (document.getElementById('muse-guide') || {}).textContent || '',
        pageText: page.textContent || '',
        legacyListItems: page.querySelectorAll('.guide-list li').length,
        callout: page.querySelectorAll('.guide-callout p').length,
        hasPreview: !!document.getElementById('skill-file-text'),
        hasPromptText: !!document.getElementById('user-prompt-text'),
        hasCopyPrompt: !!document.getElementById('copy-prompt'),
        downloadLabel: dlBtn.textContent,
        downloadVisible: dr.width > 40 && dr.height > 20,
        leadColor: leadCS.color,
        scrollTop: page.scrollTop,
        current: document.getElementById('current-email').textContent,
        activeAccounts: document.querySelectorAll('#account-list .account.active').length,
        visibleWebviews: document.querySelectorAll('#views webview.visible').length,
        emptyShown: getComputedStyle(document.getElementById('empty-state')).display !== 'none',
        navActive: document.getElementById('open-guide').classList.contains('active'),
        navAria: document.getElementById('open-guide').getAttribute('aria-current') || '',
      };
    })())`));
    check('live: clicking User Guide opens the full guide page with header + lead',
      guideOpen.pageVisible && guideOpen.sheetVisible && guideOpen.title === 'User Guide' &&
      guideOpen.lead.includes('your only job is to solve the captcha') && guideOpen.scrollTop === 0,
      JSON.stringify(guideOpen));
    check('live: guide has only the Muse AI section (legacy sections + prompt removed)',
      JSON.stringify(guideOpen.sections) === JSON.stringify(['Create accounts with Muse AI']) &&
      guideOpen.sectionCount === 1 && guideOpen.museSteps === 4 &&
      guideOpen.legacyListItems === 0 && guideOpen.callout === 0 &&
      !guideOpen.hasPreview && !guideOpen.hasPromptText && !guideOpen.hasCopyPrompt &&
      !guideOpen.pageText.includes('Skill file content') &&
      !guideOpen.pageText.includes('Step by step') &&
      !guideOpen.pageText.includes('Unlimited') &&
      !guideOpen.pageText.includes('Password & seed phrase') &&
      !guideOpen.pageText.includes('If something goes wrong') &&
      !guideOpen.pageText.includes('User prompt') &&
      !guideOpen.pageText.includes('Amar Electron app'),
      JSON.stringify({ ...guideOpen, pageText: undefined }));
    check('live: Muse AI section shows 4 steps + Download SKILL.md',
      guideOpen.museStepText.includes('Give the file to Muse AI') &&
      guideOpen.museStepText.includes('Save the result') &&
      !guideOpen.museStepText.includes('paste its full text from the preview') &&
      !guideOpen.museStepText.includes('Confirm Muse\'s plan') &&
      !guideOpen.museStepText.includes('Enter the password only in the Secure Vault card') &&
      !guideOpen.museStepText.includes('Choose the seed-phrase option') &&
      !guideOpen.museStepText.includes('Handle the captcha') &&
      !guideOpen.museStepText.includes('Wait for the verified report') &&
      !guideOpen.museStepText.includes('If something blocks it') &&
      guideOpen.downloadVisible && guideOpen.downloadLabel === 'Download SKILL.md',
      JSON.stringify({ ...guideOpen, pageText: undefined }));
    check('live: guide uses the dark theme (readable text, not default black)',
      guideOpen.leadColor === 'rgb(208, 214, 224)', guideOpen.leadColor);
    check('live: User Guide replaces mailbox views + shows label in toolbar',
      guideOpen.current === 'User Guide' && guideOpen.visibleWebviews === 0 && guideOpen.activeAccounts === 0 &&
      guideOpen.emptyShown === false && guideOpen.navActive && guideOpen.navAria === 'page',
      JSON.stringify(guideOpen));

    // Download SKILL.md -> saved into Downloads with exact file content.
    await evaluate("document.getElementById('download-skill').click(); 1");
    await sleep(400);
    const dlState = JSON.parse(await evaluate(`JSON.stringify({
      buttonText: document.getElementById('download-skill').textContent,
      copiedClass: document.getElementById('download-skill').classList.contains('copied'),
      savedPath: document.getElementById('download-skill').dataset.savedPath || '',
      toast: document.getElementById('toast').textContent,
      toastShown: !document.getElementById('toast').classList.contains('hidden'),
      hasDownloadApi: !!(window.atomicAPI && typeof window.atomicAPI.downloadSkill === 'function'),
    })`));
    let savedContent = null;
    try {
      if (dlState.savedPath) savedContent = fs.readFileSync(dlState.savedPath, 'utf8');
    } catch (_) {}
    check('live: Download SKILL.md saves the exact skill file to Downloads',
      dlState.hasDownloadApi && dlState.buttonText === 'Downloaded!' && dlState.copiedClass &&
      /^Skill saved to Downloads \(SKILL( \(\d+\))?\.md\)$/.test(dlState.toast) && dlState.toastShown &&
      savedContent === skillMd,
      JSON.stringify({ ...dlState, contentOk: savedContent === skillMd, contentLen: savedContent ? savedContent.length : -1 }));
    // Remove only the test-created copy in Downloads (never touch a pre-existing file).
    if (dlState.savedPath) {
      const downloadsDir = path.join(os.homedir(), 'Downloads');
      const base = path.basename(dlState.savedPath);
      if (path.dirname(dlState.savedPath) === downloadsDir && /^SKILL( \(\d+\))?\.md$/.test(base)) {
        try { fs.unlinkSync(dlState.savedPath); } catch (_) {}
      }
    }

    await evaluate("document.querySelectorAll('#account-list .account')[1].click(); 1");
    await sleep(200);
    const backToAccount = JSON.parse(await evaluate(`JSON.stringify({
      guideHidden: document.getElementById('guide-page').hidden,
      navActive: document.getElementById('open-guide').classList.contains('active'),
      activeAccount: document.querySelectorAll('#account-list .account.active').length,
      current: document.getElementById('current-email').textContent,
    })`));
    check('live: clicking an account closes User Guide and reopens the mailbox',
      backToAccount.guideHidden && !backToAccount.navActive && backToAccount.activeAccount === 1 &&
      backToAccount.current === 'account02@example.com',
      JSON.stringify(backToAccount));

    check('live: no runtime exceptions', exceptions.length === 0, JSON.stringify(exceptions));
    ws.close();
  }
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
