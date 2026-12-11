// 把擴充套件原始碼打包成單一油猴腳本：node scripts/build-userscript.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ext = join(root, 'threads-outlook-extension');
const read = (p) => readFileSync(join(ext, p), 'utf8');
const { version } = JSON.parse(read('manifest.json'));

const header = `// ==UserScript==
// @name         Threads Gmail Mode
// @namespace    https://github.com/letaidowaht/threads-themes
// @version      ${version}
// @description  把 Threads 換成 Gmail / Outlook 郵件外觀（圖片模糊、Esc 老闆鍵、分頁偽裝）。Fork 自 letaidowaht/threads-themes
// @author       letaidowaht（原作者）
// @homepageURL  https://github.com/letaidowaht/threads-themes
// @license      MIT
// @updateURL    https://update.greasyfork.org/scripts/610263/Threads%20Gmail%20Mode.meta.js
// @downloadURL  https://update.greasyfork.org/scripts/610263/Threads%20Gmail%20Mode.user.js
// @match        https://www.threads.com/*
// @match        https://threads.com/*
// @match        https://www.threads.net/*
// @match        https://threads.net/*
// @run-at       document-start
// @inject-into  content
// @noframes
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_addStyle
// @grant        GM_registerMenuCommand
// @grant        GM.getValue
// @grant        GM.setValue
// @grant        GM.registerMenuCommand
// ==/UserScript==
//
// 本腳本 fork 自 https://github.com/letaidowaht/threads-themes（原作者：letaidowaht），
// 改為油猴腳本版本。
`;

// 取代 chrome.storage / popup / background，讓原始碼不用修改就能執行
const shim = `
  const SETTINGS_KEY = 'to-settings';
  const DEFAULTS = {
    enabled: true, blurMedia: true, hoverPeek: true, externalPrefix: true,
    disguiseTab: true, accountEmail: 'work@company.com.tw',
    recipientName: '目前使用者', tabTitle: '郵件 - Outlook', theme: 'gmail'
  };

  async function readStored() {
    const raw = typeof GM_getValue === 'function'
      ? GM_getValue(SETTINGS_KEY, '{}')
      : await GM.getValue(SETTINGS_KEY, '{}');
    try { return { ...DEFAULTS, ...JSON.parse(raw) }; } catch (_) { return { ...DEFAULTS }; }
  }

  let writeQueue = Promise.resolve();
  function writeStored(patch) {
    writeQueue = writeQueue.then(async () => {
      const raw = JSON.stringify({ ...(await readStored()), ...patch });
      if (typeof GM_setValue === 'function') GM_setValue(SETTINGS_KEY, raw);
      else await GM.setValue(SETTINGS_KEY, raw);
    });
    return writeQueue;
  }

  let onMessage = null;
  const chrome = {
    storage: {
      sync: {
        get: (_keys, cb) => { readStored().then(cb); },
        set: (patch) => writeStored(patch)
      }
    },
    runtime: { onMessage: { addListener: (fn) => { onMessage = fn; } } }
  };

  const send = (msg) => onMessage?.(msg, null, () => {});

  async function update(patch) {
    await writeStored(patch);
    send({ type: 'SETTINGS_UPDATED', settings: patch });
  }

  const flip = async (key) => update({ [key]: !(await readStored())[key] });

  async function ask(key, label) {
    const next = prompt(label, (await readStored())[key]);
    if (next !== null) update({ [key]: next.trim() || DEFAULTS[key] });
  }

  const menu = typeof GM_registerMenuCommand === 'function'
    ? GM_registerMenuCommand
    : (typeof GM !== 'undefined' && GM.registerMenuCommand?.bind(GM));
  if (menu) {
    menu('開啟 / 關閉郵件模式 (Alt+Shift+O)', () => flip('enabled'));
    menu('切換 Gmail / Outlook 主題', async () =>
      update({ theme: (await readStored()).theme === 'gmail' ? 'outlook' : 'gmail' }));
    menu('老闆鍵 (Esc)', () => send({ type: 'TOGGLE_BOSS_MODE' }));
    menu('開關：模糊圖片與影片', () => flip('blurMedia'));
    menu('開關：滑鼠懸停預覽', () => flip('hoverPeek'));
    menu('開關：[外部郵件] 前綴', () => flip('externalPrefix'));
    menu('開關：分頁偽裝', () => flip('disguiseTab'));
    menu('設定信箱帳號', () => ask('accountEmail', '左側顯示的信箱帳號'));
    menu('設定收件者名稱', () => ask('recipientName', '收件者名稱'));
    menu('設定分頁標題', () => ask('tabTitle', '瀏覽器分頁標題'));
  }

  document.addEventListener('keydown', (e) => {
    if (e.altKey && e.shiftKey && e.code === 'KeyO') {
      e.preventDefault();
      flip('enabled');
    }
  }, true);

  const css = ${JSON.stringify(read('src/outlook.css') + '\n' + read('src/theme-gmail.css'))};
  if (typeof GM_addStyle === 'function') {
    GM_addStyle(css);
  } else {
    const style = document.createElement('style');
    style.textContent = css;
    document.documentElement.appendChild(style);
  }

  // 第一次安裝時先寫入快取，避免開頭閃一下深色畫面
  try {
    if (!localStorage.getItem('to-outlook-boot')) {
      localStorage.setItem('to-outlook-boot', JSON.stringify({
        enabled: true, disguiseTab: true, theme: 'gmail',
        tabTitle: 'Inbox - ' + DEFAULTS.accountEmail + ' - Gmail'
      }));
    }
  } catch (_) {}
`;

const late = ['fake-emails', 'threads-parser', 'outlook-ui', 'content']
  .map((n) => read(`src/${n}.js`)).join('\n;\n');

const out = `${header}
(() => {
  'use strict';

  const main = () => {
${shim}
${read('src/boot.js')}
;
  const start = () => {
${late}
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else {
    start();
  }
  };

  // document-start 時 <html> 可能還沒建立
  if (document.documentElement) {
    main();
  } else {
    new MutationObserver((_, mo) => {
      if (!document.documentElement) return;
      mo.disconnect();
      main();
    }).observe(document, { childList: true });
  }
})();
`;

mkdirSync(join(root, 'dist'), { recursive: true });
writeFileSync(join(root, 'dist', 'threads-gmail.user.js'), out);
console.log('dist/threads-gmail.user.js', version);
