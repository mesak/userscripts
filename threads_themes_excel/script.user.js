// ==UserScript==
// @name         Threads Excel Mode
// @namespace    https://github.com/mesak/userscripts
// @version      1.2.0
// @description  把 Threads 換成 Excel 試算表外觀（深淺色、鍵盤操作、Esc 老闆鍵切成假預算表、分頁偽裝）
// @author       letaidowaht（原作者）, mesak
// @homepageURL  https://github.com/mesak/userscripts/tree/main/threads_themes_excel
// @license      MIT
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
// 經 threads_themes_gmail、threads_themes_github 改為 Excel 外觀。

(() => {
  'use strict';

  const main = () => {

  const THEME_ID = 'excel';
  const THEME_LABEL = 'Excel';
  // 多個 Threads 版型同時安裝時只讓先載入的那支作用，避免畫面與快速鍵互相打架
  const OWNER_ATTR = 'data-to-theme-owner';
  const otherOwner = document.documentElement.getAttribute(OWNER_ATTR);
  if (otherOwner && otherOwner !== THEME_ID) {
    console.info('[Threads ' + THEME_LABEL + '] 已有「' + otherOwner + '」版型在執行，本腳本略過。請只啟用一支版型腳本。');
    return;
  }
  document.documentElement.setAttribute(OWNER_ATTR, THEME_ID);

  const SETTINGS_KEY = 'to-settings';
  const DEFAULTS = {
    enabled: true, blurMedia: true, hoverPeek: true, externalPrefix: true, autoLoad: true,
    disguiseTab: true, accountEmail: '2026年度預算彙整',
    recipientName: '目前使用者', tabTitle: 'Excel', theme: 'gmail'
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

  // 深淺色：auto 跟隨系統，light / dark 強制指定
  const applyScheme = (scheme) => {
    document.documentElement.classList.toggle('to-xl-light', scheme === 'light');
    document.documentElement.classList.toggle('to-xl-dark', scheme === 'dark');
  };
  const setScheme = async (scheme) => {
    await writeStored({ colorScheme: scheme });
    applyScheme(scheme);
  };
  readStored().then((s) => applyScheme(s.colorScheme));

  async function ask(key, label) {
    const next = prompt(label, (await readStored())[key]);
    if (next !== null) update({ [key]: next.trim() || DEFAULTS[key] });
  }

  const menu = typeof GM_registerMenuCommand === 'function'
    ? GM_registerMenuCommand
    : (typeof GM !== 'undefined' && GM.registerMenuCommand?.bind(GM));
  if (menu) {
    menu('開啟 / 關閉 Excel 模式 (Alt+Shift+O)', () => flip('enabled'));
    menu('深淺色：跟隨系統', () => setScheme('auto'));
    menu('深淺色：淺色', () => setScheme('light'));
    menu('深淺色：深色', () => setScheme('dark'));
    menu('老闆鍵 (Esc)', () => send({ type: 'TOGGLE_BOSS_MODE' }));
    menu('開關：模糊圖片與影片', () => flip('blurMedia'));
    menu('開關：滑鼠懸停預覽', () => flip('hoverPeek'));
    menu('開關：滾輪自動載入', () => flip('autoLoad'));
        menu('開關：分頁偽裝', () => flip('disguiseTab'));
    menu('設定檔案名稱', () => ask('accountEmail', '標題列顯示的檔案名稱'));
        menu('設定分頁標題', () => ask('tabTitle', '瀏覽器分頁標題'));
  }

  document.addEventListener('keydown', (e) => {
    if (e.altKey && e.shiftKey && e.code === 'KeyO') {
      e.preventDefault();
      flip('enabled');
    }
  }, true);

  const css = "/* Threads Outlook Mode - New Outlook Dark Theme */\n\n/*\n * html.to-outlook-boot   : set synchronously by boot.js at document_start\n * html.to-outlook-active : set by content.js once the UI is mounted\n * Both hide Threads and paint the Outlook backdrop, so there is no frame in\n * which the original Threads page shows (reload, SPA hydration, or React\n * temporarily dropping #to-outlook-root).\n */\nhtml.to-outlook-boot,\nhtml.to-outlook-active {\n  scrollbar-width: none !important;\n  background-color: #0c192b !important;\n  color-scheme: dark;\n}\n\nhtml.to-outlook-boot::-webkit-scrollbar,\nhtml.to-outlook-active::-webkit-scrollbar {\n  display: none !important;\n}\n\nhtml.to-outlook-boot body > :not(#to-outlook-root),\nhtml.to-outlook-active body > :not(#to-outlook-root) {\n  pointer-events: none !important;\n  opacity: 0.001 !important;\n  user-select: none !important;\n}\n\n/* Full-screen cover under #to-outlook-root (also hides Threads' body background). */\nhtml.to-outlook-boot::before,\nhtml.to-outlook-active::before {\n  content: '' !important;\n  position: fixed !important;\n  inset: 0 !important;\n  z-index: 2147483639 !important;\n  pointer-events: none !important;\n  display: block !important;\n}\n\n#to-outlook-root {\n  --to-bg-app: #0c192b;\n  --to-bg-pane: #1f1f1f;\n  --to-bg-pane-alt: #1a1c20;\n  --to-bg-ribbon: #26272b;\n  --to-bg-card: #27282c;\n  --to-bg-hover: #2d2f34;\n  --to-bg-selected: #1b314b;\n  --to-border: #33353a;\n  --to-border-light: #3f4249;\n  --to-accent: #479ef5;\n  --to-accent-btn: #0f6cbd;\n  --to-accent-btn-hover: #115ea3;\n  --to-text-primary: #f3f3f3;\n  --to-text-secondary: #c8c8c8;\n  --to-text-muted: #969696;\n  --to-text-unread: #4da3ff;\n  --to-green: #6ccb5f;\n  --to-red: #f1707b;\n  --to-pink: #d45b9d;\n  --to-font: 'Segoe UI', 'Microsoft JhengHei UI', 'Microsoft JhengHei', -apple-system, BlinkMacSystemFont, sans-serif;\n\n  position: fixed !important;\n  inset: 0 !important;\n  z-index: 2147483640 !important;\n  display: flex;\n  flex-direction: column;\n  font-family: var(--to-font);\n  font-size: 13px;\n  color: var(--to-text-primary);\n  overflow: hidden;\n  box-sizing: border-box;\n  line-height: 1.45;\n  -webkit-font-smoothing: antialiased;\n}\n\n/* Shared backdrop: app root and boot cover look identical, so the hand-off\n   from cover to UI is invisible. */\n#to-outlook-root,\nhtml.to-outlook-boot::before,\nhtml.to-outlook-active::before {\n  background-color: #0c192b;\n  background-image:\n    radial-gradient(ellipse at 72% 18%, rgba(40, 98, 168, 0.38) 0%, rgba(12, 25, 43, 0.85) 62%, #091321 100%),\n    url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1600 900' preserveAspectRatio='xMidYMid slice'%3E%3Cdefs%3E%3ClinearGradient id='sky' x1='0' y1='0' x2='0' y2='1'%3E%3Cstop offset='0%25' stop-color='%230c223c'/%3E%3Cstop offset='55%25' stop-color='%231b3d61'/%3E%3Cstop offset='72%25' stop-color='%2328537c'/%3E%3Cstop offset='100%25' stop-color='%23071524'/%3E%3C/linearGradient%3E%3ClinearGradient id='mtn' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0%25' stop-color='%237aa0bd'/%3E%3Cstop offset='45%25' stop-color='%233b5b78'/%3E%3Cstop offset='100%25' stop-color='%23162a3e'/%3E%3C/linearGradient%3E%3ClinearGradient id='mtnDark' x1='0' y1='0' x2='0' y2='1'%3E%3Cstop offset='0%25' stop-color='%23233b52'/%3E%3Cstop offset='100%25' stop-color='%230e1c2b'/%3E%3C/linearGradient%3E%3ClinearGradient id='lake' x1='0' y1='0' x2='0' y2='1'%3E%3Cstop offset='0%25' stop-color='%2325688f'/%3E%3Cstop offset='35%25' stop-color='%23164266'/%3E%3Cstop offset='100%25' stop-color='%23081a30'/%3E%3C/linearGradient%3E%3CradialGradient id='glow' cx='58%25' cy='73%25' r='34%25'%3E%3Cstop offset='0%25' stop-color='%235ad1ff' stop-opacity='0.42'/%3E%3Cstop offset='100%25' stop-color='%230b2038' stop-opacity='0'/%3E%3C/radialGradient%3E%3C/defs%3E%3Crect width='1600' height='900' fill='url(%23sky)'/%3E%3Cg fill='%23dceeff' opacity='0.55'%3E%3Ccircle cx='180' cy='90' r='1.2'/%3E%3Ccircle cx='320' cy='140' r='1'/%3E%3Ccircle cx='490' cy='70' r='1.4'/%3E%3Ccircle cx='650' cy='120' r='1'/%3E%3Ccircle cx='780' cy='85' r='1.3'/%3E%3Ccircle cx='920' cy='110' r='1.5'/%3E%3Ccircle cx='1060' cy='68' r='1.1'/%3E%3Ccircle cx='1190' cy='135' r='1.3'/%3E%3Ccircle cx='1340' cy='95' r='1.4'/%3E%3Ccircle cx='1480' cy='155' r='1.1'/%3E%3Ccircle cx='870' cy='180' r='1'/%3E%3Ccircle cx='1130' cy='210' r='1.2'/%3E%3Ccircle cx='1410' cy='220' r='1'/%3E%3Ccircle cx='560' cy='200' r='1.1'/%3E%3C/g%3E%3Cpolygon points='520,650 720,470 840,540 1010,275 1110,415 1170,385 1270,510 1440,565 1600,640 1600,680 520,680' fill='url(%23mtn)'/%3E%3Cpolygon points='1010,275 1045,355 985,430 1065,485 1110,415 1170,385 1200,455 1270,510 1440,565 1600,640 1600,680 940,680' fill='url(%23mtnDark)' opacity='0.78'/%3E%3Cpolygon points='520,650 675,550 770,595 890,540 960,575 1040,555 1165,585 1280,550 1420,590 1600,560 1600,695 520,695' fill='%230b1b26'/%3E%3Crect x='0' y='690' width='1600' height='210' fill='url(%23lake)'/%3E%3Crect x='0' y='690' width='1600' height='210' fill='url(%23glow)'/%3E%3Cpolygon points='840,692 1010,875 1170,810 1270,750 1440,720 1440,692' fill='%23193e5d' opacity='0.45'/%3E%3Cg stroke='%2379d2ff' stroke-opacity='0.22' stroke-width='1.5'%3E%3Cline x1='740' y1='712' x2='1160' y2='712'/%3E%3Cline x1='810' y1='732' x2='1240' y2='732'/%3E%3Cline x1='880' y1='758' x2='1310' y2='758'/%3E%3Cline x1='760' y1='790' x2='1180' y2='790'/%3E%3Cline x1='920' y1='828' x2='1390' y2='828'/%3E%3C/g%3E%3C/svg%3E\");\n  background-size: cover;\n  background-position: center;\n}\n\n:where(#to-outlook-root) *,\n:where(#to-outlook-root) *::before,\n:where(#to-outlook-root) *::after {\n  box-sizing: border-box;\n}\n\n:where(#to-outlook-root button) {\n  font-family: inherit;\n  color: inherit;\n  cursor: pointer;\n  border: none;\n  background: transparent;\n  padding: 0;\n}\n\n:where(#to-outlook-root svg) {\n  display: block;\n  flex-shrink: 0;\n}\n\n/* Custom sleek dark scrollbar */\n#to-outlook-root ::-webkit-scrollbar {\n  width: 7px;\n  height: 7px;\n}\n\n#to-outlook-root ::-webkit-scrollbar-track {\n  background: transparent;\n}\n\n#to-outlook-root ::-webkit-scrollbar-thumb {\n  background: rgba(255, 255, 255, 0.22);\n  border-radius: 4px;\n}\n\n#to-outlook-root ::-webkit-scrollbar-thumb:hover {\n  background: rgba(255, 255, 255, 0.36);\n}\n\n/* ================= TOP MENU BAR ================= */\n.to-menubar {\n  height: 36px;\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  padding: 0 12px 0 8px;\n  background: rgba(11, 22, 38, 0.88);\n  backdrop-filter: blur(12px);\n  flex-shrink: 0;\n  user-select: none;\n}\n\n.to-menubar-left {\n  display: flex;\n  align-items: center;\n  gap: 2px;\n}\n\n.to-hamburger-btn {\n  width: 34px;\n  height: 28px;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  border-radius: 4px;\n  color: var(--to-text-secondary);\n  margin-right: 6px;\n}\n\n.to-hamburger-btn:hover {\n  background: rgba(255, 255, 255, 0.08);\n  color: #fff;\n}\n\n.to-menu-tab {\n  position: relative;\n  height: 32px;\n  padding: 0 12px;\n  font-size: 13px;\n  color: var(--to-text-secondary);\n  border-radius: 4px;\n  display: inline-flex;\n  align-items: center;\n}\n\n.to-menu-tab:hover {\n  background: rgba(255, 255, 255, 0.08);\n  color: #fff;\n}\n\n.to-menu-tab.active {\n  color: #fff;\n  font-weight: 600;\n}\n\n.to-menu-tab.active::after {\n  content: '';\n  position: absolute;\n  left: 10px;\n  right: 10px;\n  bottom: 2px;\n  height: 2.5px;\n  border-radius: 2px;\n  background: var(--to-accent);\n}\n\n.to-menubar-center {\n  flex: 0 1 420px;\n  display: flex;\n  align-items: center;\n  margin: 0 16px;\n}\n\n.to-search-wrap {\n  width: 100%;\n  height: 26px;\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  padding: 0 10px;\n  background: rgba(38, 41, 48, 0.92);\n  border: 1px solid rgba(255, 255, 255, 0.12);\n  border-radius: 4px;\n}\n\n.to-search-wrap:focus-within {\n  border-color: var(--to-accent);\n  background: #25272d;\n}\n\n.to-search-input {\n  flex: 1;\n  background: transparent;\n  border: none;\n  outline: none;\n  color: var(--to-text-primary);\n  font-size: 12.5px;\n  font-family: inherit;\n}\n\n.to-search-input::placeholder {\n  color: var(--to-text-muted);\n}\n\n.to-search-clear {\n  font-size: 12px;\n  color: var(--to-text-muted);\n  padding: 0 3px;\n}\n\n.to-search-clear:hover {\n  color: #fff;\n}\n\n.to-menubar-right {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n}\n\n.to-subtle-status {\n  font-size: 11.5px;\n  color: var(--to-text-muted);\n  padding: 2px 8px;\n  border-radius: 4px;\n  background: rgba(255, 255, 255, 0.05);\n}\n\n.to-subtle-status.boss-on {\n  color: #7cc4fa;\n  background: rgba(71, 158, 245, 0.16);\n}\n\n/* ================= MAIN SHELL ================= */\n.to-shell {\n  flex: 1;\n  display: flex;\n  min-height: 0;\n  overflow: hidden;\n}\n\n/* ================= FAR-LEFT APP RAIL ================= */\n.to-app-rail {\n  width: 48px;\n  flex-shrink: 0;\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  padding: 6px 0 12px;\n  gap: 6px;\n  background: rgba(11, 20, 34, 0.85);\n  border-right: 1px solid rgba(255, 255, 255, 0.05);\n  user-select: none;\n}\n\n.to-rail-btn {\n  position: relative;\n  width: 38px;\n  height: 38px;\n  border-radius: 6px;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  color: #b9c2cf;\n  transition: background 0.12s;\n}\n\n.to-rail-btn:hover {\n  background: rgba(255, 255, 255, 0.09);\n  color: #fff;\n}\n\n.to-rail-btn.active {\n  color: #5cb0ff;\n  background: rgba(71, 158, 245, 0.14);\n}\n\n.to-rail-btn.active::before {\n  content: '';\n  position: absolute;\n  left: -4px;\n  top: 8px;\n  bottom: 8px;\n  width: 3px;\n  border-radius: 2px;\n  background: var(--to-accent);\n}\n\n.to-rail-spacer {\n  flex: 1;\n}\n\n/* ================= RIGHT MAIN AREA (RIBBON + PANES) ================= */\n.to-main-area {\n  flex: 1;\n  min-width: 0;\n  display: flex;\n  flex-direction: column;\n  overflow: hidden;\n  padding: 4px 10px 8px 6px;\n  gap: 8px;\n}\n\n/* ================= COMMAND RIBBON BAR ================= */\n.to-ribbon-row {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  flex-shrink: 0;\n  user-select: none;\n}\n\n.to-ribbon {\n  flex: 1;\n  min-width: 0;\n  height: 44px;\n  display: flex;\n  align-items: center;\n  gap: 4px;\n  padding: 0 8px;\n  background: var(--to-bg-ribbon);\n  border: 1px solid var(--to-border-light);\n  border-radius: 8px;\n  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.25);\n  overflow-x: auto;\n  overflow-y: hidden;\n  scrollbar-width: none;\n}\n\n.to-ribbon::-webkit-scrollbar {\n  display: none;\n}\n\n.to-new-mail-group {\n  display: inline-flex;\n  align-items: stretch;\n  border-radius: 5px;\n  overflow: hidden;\n  flex-shrink: 0;\n  margin-right: 4px;\n}\n\n.to-new-mail-btn {\n  height: 30px;\n  padding: 0 12px;\n  background: var(--to-accent-btn) !important;\n  color: #fff !important;\n  font-size: 13px;\n  font-weight: 500;\n  display: inline-flex;\n  align-items: center;\n  gap: 7px;\n  white-space: nowrap;\n}\n\n.to-new-mail-btn:hover {\n  background: var(--to-accent-btn-hover) !important;\n}\n\n.to-new-mail-caret {\n  height: 30px;\n  width: 22px;\n  background: var(--to-accent-btn) !important;\n  color: #fff !important;\n  border-left: 1px solid rgba(255, 255, 255, 0.22) !important;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n}\n\n.to-new-mail-caret:hover {\n  background: var(--to-accent-btn-hover) !important;\n}\n\n.to-ribbon-sep {\n  width: 1px;\n  height: 22px;\n  background: #3d4047;\n  margin: 0 4px;\n  flex-shrink: 0;\n}\n\n.to-ribbon-btn {\n  height: 30px;\n  padding: 0 8px;\n  border-radius: 4px;\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  color: var(--to-text-secondary);\n  font-size: 12.5px;\n  white-space: nowrap;\n  flex-shrink: 0;\n}\n\n.to-ribbon-btn:hover:not(:disabled) {\n  background: rgba(255, 255, 255, 0.09);\n  color: #fff;\n}\n\n.to-ribbon-btn.active {\n  background: rgba(71, 158, 245, 0.18);\n  color: #7cc4fa;\n}\n\n.to-ribbon-btn:disabled {\n  opacity: 0.42;\n  cursor: default;\n}\n\n.to-copilot-orb {\n  width: 38px;\n  height: 38px;\n  border-radius: 50%;\n  background: #23252b !important;\n  border: 1px solid var(--to-border-light) !important;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  flex-shrink: 0;\n  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.35);\n  transition: transform 0.14s, border-color 0.14s;\n}\n\n.to-copilot-orb:hover {\n  transform: scale(1.05);\n  border-color: var(--to-accent) !important;\n}\n\n.to-copilot-orb.boss-active {\n  box-shadow: 0 0 0 2px var(--to-accent);\n}\n\n/* ================= 3-PANE WORKSPACE ================= */\n.to-panes {\n  flex: 1;\n  min-height: 0;\n  display: flex;\n  gap: 0;\n  overflow: hidden;\n}\n\n/* Left combined container (Folder pane + Mail list) matching Screenshot 1 & 2 */\n.to-left-dock {\n  display: flex;\n  min-height: 0;\n  border-radius: 8px;\n  overflow: hidden;\n  border: 1px solid var(--to-border);\n  box-shadow: 0 4px 18px rgba(0, 0, 0, 0.4);\n  flex-shrink: 0;\n}\n\n/* ================= FOLDER NAVIGATION PANE ================= */\n.to-folder-pane {\n  width: 210px;\n  background: var(--to-bg-pane-alt);\n  border-right: 1px solid var(--to-border);\n  overflow-y: auto;\n  padding: 10px 6px;\n  user-select: none;\n  flex-shrink: 0;\n}\n\n.to-folder-pane.collapsed {\n  display: none;\n}\n\n.to-folder-section-title {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  width: 100%;\n  padding: 6px 8px;\n  font-size: 13px;\n  font-weight: 600;\n  color: var(--to-text-primary);\n  border-radius: 4px;\n  text-align: left;\n  overflow: hidden;\n}\n\n.to-folder-section-title:hover {\n  background: rgba(255, 255, 255, 0.06);\n}\n\n.to-folder-section-title span {\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n\n.to-folder-divider {\n  height: 1px;\n  background: var(--to-border);\n  margin: 8px 6px;\n}\n\n.to-folder-item {\n  width: 100%;\n  height: 34px;\n  padding: 0 10px 0 20px;\n  display: flex;\n  align-items: center;\n  gap: 9px;\n  border-radius: 5px;\n  color: var(--to-text-secondary);\n  font-size: 13px;\n  text-align: left;\n  margin-bottom: 1px;\n}\n\n.to-folder-item:hover {\n  background: rgba(255, 255, 255, 0.07);\n  color: #fff;\n}\n\n.to-folder-item.active {\n  background: #24374f;\n  color: #fff;\n  font-weight: 600;\n}\n\n.to-folder-name {\n  flex: 1;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n\n.to-folder-count {\n  font-size: 12px;\n  font-weight: 600;\n  color: var(--to-text-unread);\n}\n\n.to-folder-count.muted {\n  color: var(--to-text-muted);\n  font-weight: 400;\n}\n\n/* ================= EMAIL LIST PANE ================= */\n.to-list-pane {\n  width: 348px;\n  background: var(--to-bg-pane);\n  display: flex;\n  flex-direction: column;\n  min-height: 0;\n  flex-shrink: 0;\n}\n\n.to-list-header {\n  height: 44px;\n  padding: 0 12px 0 16px;\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  border-bottom: 1px solid var(--to-border);\n  flex-shrink: 0;\n  user-select: none;\n}\n\n.to-list-title-wrap {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  min-width: 0;\n}\n\n.to-list-title {\n  font-size: 15.5px;\n  font-weight: 600;\n  color: var(--to-text-primary);\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n\n.to-list-actions {\n  display: flex;\n  align-items: center;\n  gap: 2px;\n}\n\n.to-icon-btn {\n  width: 28px;\n  height: 28px;\n  border-radius: 4px;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  color: var(--to-text-secondary);\n}\n\n.to-icon-btn:hover {\n  background: rgba(255, 255, 255, 0.09);\n  color: #fff;\n}\n\n.to-icon-btn.active {\n  color: var(--to-accent);\n  background: rgba(71, 158, 245, 0.16);\n}\n\n.to-list-scroll {\n  flex: 1;\n  overflow-y: auto;\n  min-height: 0;\n}\n\n.to-bucket-header {\n  position: sticky;\n  top: 0;\n  z-index: 2;\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  padding: 7px 14px;\n  background: #232428;\n  border-bottom: 1px solid #2e3036;\n  font-size: 12.5px;\n  font-weight: 600;\n  color: var(--to-text-secondary);\n  user-select: none;\n}\n\n.to-mail-row {\n  position: relative;\n  display: flex;\n  align-items: flex-start;\n  gap: 8px;\n  padding: 10px 12px 10px 11px;\n  border-bottom: 1px solid #2b2d32;\n  border-left: 3px solid transparent;\n  cursor: pointer;\n  transition: background 0.1s;\n}\n\n.to-mail-row:hover {\n  background: var(--to-bg-hover);\n}\n\n.to-mail-row.unread {\n  border-left-color: var(--to-accent);\n}\n\n.to-mail-row.selected {\n  background: var(--to-bg-selected) !important;\n  box-shadow: inset 0 0 0 1px var(--to-accent);\n  border-left-color: var(--to-accent);\n}\n\n.to-mail-chevron {\n  margin-top: 15px;\n  color: var(--to-text-muted);\n  opacity: 0.75;\n  flex-shrink: 0;\n}\n\n.to-mail-row.unread .to-mail-chevron {\n  color: var(--to-text-unread);\n}\n\n.to-mail-content {\n  flex: 1;\n  min-width: 0;\n}\n\n.to-mail-top {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 6px;\n}\n\n.to-mail-sender {\n  font-size: 13.5px;\n  font-weight: 400;\n  color: var(--to-text-secondary);\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n\n.to-mail-row.unread .to-mail-sender {\n  font-weight: 600;\n  color: #ffffff;\n}\n\n.to-mail-badges {\n  display: inline-flex;\n  align-items: center;\n  gap: 5px;\n  flex-shrink: 0;\n  color: var(--to-text-muted);\n}\n\n.to-mail-mid {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  margin-top: 2px;\n}\n\n.to-mail-subject {\n  font-size: 12.5px;\n  color: var(--to-text-secondary);\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  flex: 1;\n}\n\n.to-mail-row.unread .to-mail-subject {\n  color: var(--to-text-unread);\n  font-weight: 500;\n}\n\n.to-mail-time {\n  font-size: 11.5px;\n  color: var(--to-text-muted);\n  white-space: nowrap;\n  flex-shrink: 0;\n}\n\n.to-mail-row.unread .to-mail-time {\n  color: var(--to-text-unread);\n}\n\n.to-mail-preview {\n  margin-top: 2px;\n  font-size: 12px;\n  color: var(--to-text-muted);\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n\n.to-list-footer {\n  padding: 14px 12px 20px;\n  text-align: center;\n}\n\n.to-subpage-banner {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  padding: 8px 12px;\n  background: #192b40;\n  border-bottom: 1px solid #2b496b;\n  font-size: 12px;\n  color: #b7d7f7;\n}\n\n.to-subpage-btn {\n  padding: 4px 9px !important;\n  border-radius: 4px;\n  background: var(--to-accent-btn) !important;\n  color: #fff !important;\n  font-size: 11.5px;\n  font-weight: 500;\n  white-space: nowrap;\n  flex-shrink: 0;\n}\n\n.to-subpage-btn:hover {\n  background: var(--to-accent-btn-hover) !important;\n}\n\n.to-load-more-btn {\n  padding: 7px 16px !important;\n  border-radius: 4px;\n  background: #2b2d33 !important;\n  border: 1px solid var(--to-border-light) !important;\n  color: var(--to-text-secondary) !important;\n  font-size: 12.5px;\n}\n\n.to-load-more-btn:hover {\n  background: #353840 !important;\n  color: #fff !important;\n}\n\n.to-empty-list {\n  padding: 40px 20px;\n  text-align: center;\n  color: var(--to-text-muted);\n  line-height: 1.7;\n}\n\n/* ================= READING PANE ================= */\n.to-reading-pane {\n  flex: 1;\n  min-width: 0;\n  margin-left: 8px;\n  display: flex;\n  flex-direction: column;\n  overflow: hidden;\n}\n\n/* Empty wallpaper state matching Screenshot 1 */\n.to-reading-pane.empty-wallpaper {\n  background: transparent;\n  border: none;\n}\n\n/* Active reading card matching Screenshot 2 */\n.to-reading-card {\n  flex: 1;\n  min-height: 0;\n  display: flex;\n  flex-direction: column;\n  background: var(--to-bg-pane);\n  border: 1px solid var(--to-border);\n  border-radius: 8px;\n  overflow: hidden;\n  box-shadow: 0 4px 18px rgba(0, 0, 0, 0.42);\n}\n\n.to-reading-subject-bar {\n  padding: 16px 22px 12px;\n  border-bottom: 1px solid #2c2e33;\n  background: #222327;\n  flex-shrink: 0;\n}\n\n.to-reading-subject-line {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 10px;\n}\n\n.to-reading-subject {\n  font-size: 18px;\n  font-weight: 600;\n  color: #ffffff;\n  line-height: 1.4;\n  word-break: break-word;\n}\n\n.to-summary-pill {\n  display: inline-flex;\n  align-items: center;\n  gap: 5px;\n  padding: 3px 10px !important;\n  border-radius: 4px;\n  background: #17304d !important;\n  border: 1px solid #264f78 !important;\n  color: #82c2ff !important;\n  font-size: 12px;\n  white-space: nowrap;\n}\n\n.to-summary-pill:hover {\n  background: #1e3e63 !important;\n}\n\n.to-summary-box {\n  margin-top: 10px;\n  padding: 10px 14px;\n  border-radius: 6px;\n  background: #192638;\n  border: 1px solid #2b486b;\n  font-size: 12.5px;\n  color: #d4e5f7;\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 14px;\n}\n\n.to-summary-box a {\n  color: #6db8ff;\n  text-decoration: none;\n}\n\n.to-summary-box a:hover {\n  text-decoration: underline;\n}\n\n.to-reading-scroll {\n  flex: 1;\n  overflow-y: auto;\n  padding: 14px 20px 28px;\n}\n\n/* Sender header box */\n.to-sender-card {\n  background: var(--to-bg-card);\n  border: 1px solid #35373e;\n  border-radius: 6px;\n  overflow: hidden;\n}\n\n.to-sender-header {\n  display: flex;\n  align-items: flex-start;\n  justify-content: space-between;\n  gap: 12px;\n  padding: 14px 16px;\n}\n\n.to-sender-left {\n  display: flex;\n  align-items: center;\n  gap: 12px;\n  min-width: 0;\n}\n\n.to-avatar-circle {\n  width: 38px;\n  height: 38px;\n  border-radius: 50%;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  font-size: 15px;\n  font-weight: 600;\n  color: #fff;\n  flex-shrink: 0;\n  overflow: hidden;\n  position: relative;\n}\n\n.to-sender-meta {\n  min-width: 0;\n}\n\n.to-sender-name-row {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: baseline;\n  gap: 4px;\n}\n\n.to-sender-name {\n  font-size: 14px;\n  font-weight: 600;\n  color: var(--to-text-unread);\n}\n\n.to-sender-email {\n  font-size: 13px;\n  color: var(--to-text-unread);\n}\n\n.to-recipient-row {\n  margin-top: 3px;\n  font-size: 12.5px;\n  color: var(--to-text-muted);\n  display: flex;\n  align-items: center;\n  gap: 6px;\n}\n\n.to-online-dot {\n  width: 9px;\n  height: 9px;\n  border-radius: 50%;\n  background: var(--to-green);\n  display: inline-block;\n  flex-shrink: 0;\n}\n\n.to-sender-right {\n  display: flex;\n  flex-direction: column;\n  align-items: flex-end;\n  gap: 6px;\n  flex-shrink: 0;\n}\n\n.to-mail-actions-row {\n  display: flex;\n  align-items: center;\n  gap: 4px;\n}\n\n.to-action-pill {\n  height: 28px;\n  padding: 0 7px !important;\n  border-radius: 4px;\n  display: inline-flex;\n  align-items: center;\n  gap: 5px;\n  font-size: 12px;\n  color: #a9b4c4;\n}\n\n.to-action-pill:hover {\n  background: rgba(255, 255, 255, 0.09);\n  color: #fff;\n}\n\n.to-action-pill.liked {\n  color: var(--to-red);\n}\n\n.to-action-pill.flagged {\n  color: #f08a5d;\n}\n\n.to-sender-date {\n  font-size: 12px;\n  color: var(--to-text-muted);\n  white-space: nowrap;\n}\n\n/* Outlook \"Blocked images\" privacy banner matching Screenshot 2 */\n.to-blocked-banner {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 12px;\n  padding: 8px 16px;\n  background: #232428;\n  border-top: 1px solid #35373e;\n  border-bottom: 1px solid #35373e;\n  font-size: 12.5px;\n  color: var(--to-text-secondary);\n}\n\n.to-blocked-banner-left {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n}\n\n.to-blocked-banner-btns {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  flex-shrink: 0;\n}\n\n.to-outline-btn {\n  height: 26px;\n  padding: 0 11px !important;\n  border-radius: 4px;\n  background: #2f3137 !important;\n  border: 1px solid #4d505a !important;\n  color: #e6e6e6 !important;\n  font-size: 12px;\n  display: inline-flex;\n  align-items: center;\n  gap: 5px;\n}\n\n.to-outline-btn:hover {\n  background: #3a3d45 !important;\n  color: #fff !important;\n}\n\n/* Email body */\n.to-email-body {\n  padding: 18px 22px 24px;\n  font-size: 14.5px;\n  line-height: 1.75;\n  color: #e5e5e5;\n  word-break: break-word;\n}\n\n.to-email-text {\n  white-space: pre-wrap;\n  word-break: break-word;\n}\n\n.to-email-body a {\n  color: #5cb0ff;\n  text-decoration: none;\n}\n\n.to-email-body a:hover {\n  text-decoration: underline;\n}\n\n.to-tag-pill {\n  display: inline-flex;\n  align-items: center;\n  padding: 2px 9px;\n  border-radius: 12px;\n  background: rgba(71, 158, 245, 0.14);\n  border: 1px solid rgba(71, 158, 245, 0.32);\n  color: #84c5ff;\n  font-size: 12px;\n  margin-bottom: 12px;\n}\n\n/* Media gallery with privacy blur */\n.to-media-grid {\n  margin-top: 16px;\n  display: flex;\n  flex-wrap: wrap;\n  gap: 10px;\n}\n\n.to-media-item {\n  position: relative;\n  border-radius: 6px;\n  overflow: hidden;\n  border: 1px solid #3a3c44;\n  background: #141518;\n  max-width: 340px;\n  max-height: 360px;\n  cursor: pointer;\n}\n\n.to-media-item img {\n  display: block;\n  max-width: 100%;\n  max-height: 350px;\n  object-fit: cover;\n  transition: filter 0.22s ease, opacity 0.22s ease;\n}\n\n.to-media-item.blurred img,\n.to-media-item.blurred video {\n  filter: blur(22px) brightness(0.55);\n}\n\n.to-media-item.blurred.hover-peek:hover img,\n.to-media-item.blurred.hover-peek:hover video {\n  filter: blur(4px) brightness(0.92);\n}\n\n.to-media-badge {\n  position: absolute;\n  inset: 0;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  pointer-events: none;\n}\n\n.to-media-badge span {\n  padding: 5px 12px;\n  border-radius: 4px;\n  background: rgba(20, 22, 26, 0.82);\n  border: 1px solid rgba(255, 255, 255, 0.18);\n  font-size: 12px;\n  color: #dce4ee;\n}\n\n.to-media-item.blurred.hover-peek:hover .to-media-badge {\n  opacity: 0.25;\n}\n\n.to-media-item video {\n  display: block;\n  max-width: 100%;\n  max-height: 360px;\n  background: #000;\n}\n\n/* Quoted post styled as Outlook forwarded message block */\n.to-quoted-card {\n  margin-top: 16px;\n  padding: 12px 14px;\n  border-left: 3px solid var(--to-accent);\n  background: #212226;\n  border-radius: 0 6px 6px 0;\n  font-size: 13.5px;\n}\n\n.to-quoted-meta {\n  font-size: 12px;\n  color: var(--to-text-muted);\n  margin-bottom: 6px;\n}\n\n.to-quoted-meta strong {\n  color: var(--to-text-unread);\n}\n\n/* External link card */\n.to-link-card {\n  margin-top: 12px;\n  display: flex;\n  align-items: center;\n  gap: 12px;\n  padding: 10px 12px;\n  border-radius: 6px;\n  background: #212328;\n  border: 1px solid #353841;\n  text-decoration: none !important;\n  color: inherit !important;\n}\n\n.to-link-card:hover {\n  border-color: var(--to-accent);\n  background: #262930;\n}\n\n.to-link-card-thumb {\n  width: 72px;\n  height: 72px;\n  border-radius: 5px;\n  overflow: hidden;\n  flex-shrink: 0;\n  background: #14161a;\n  border: 1px solid #33363f;\n}\n\n.to-link-card-thumb img {\n  width: 100%;\n  height: 100%;\n  object-fit: cover;\n  display: block;\n  transition: filter 0.2s ease;\n}\n\n.to-link-card-thumb.blurred img {\n  filter: blur(14px) brightness(0.6);\n}\n\n.to-link-card-thumb.blurred.hover-peek:hover img {\n  filter: blur(3px) brightness(0.92);\n}\n\n.to-link-card-info {\n  min-width: 0;\n  flex: 1;\n}\n\n.to-link-card-domain {\n  font-size: 11.5px;\n  color: var(--to-text-muted);\n}\n\n.to-link-card-title {\n  font-size: 13px;\n  font-weight: 500;\n  color: var(--to-text-primary);\n  margin-top: 2px;\n  display: -webkit-box;\n  -webkit-line-clamp: 2;\n  -webkit-box-orient: vertical;\n  overflow: hidden;\n}\n\n.to-link-card-sub {\n  font-size: 12px;\n  color: #e69b6c;\n  margin-top: 3px;\n}\n\n/* Replies / Email conversation chain */\n.to-thread-controls {\n  margin-top: 16px;\n  padding-top: 14px;\n  border-top: 1px solid #33353d;\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 10px;\n}\n\n.to-thread-btn {\n  padding: 7px 14px !important;\n  border-radius: 5px;\n  background: #2b2d34 !important;\n  border: 1px solid #444752 !important;\n  color: #dce6f2 !important;\n  font-size: 12.5px;\n  display: inline-flex;\n  align-items: center;\n  gap: 7px;\n}\n\n.to-thread-btn:hover {\n  background: #363944 !important;\n  color: #fff !important;\n}\n\n.to-replies-section {\n  margin-top: 14px;\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n}\n\n.to-reply-card {\n  background: #242529;\n  border: 1px solid #33363d;\n  border-radius: 6px;\n  padding: 12px 16px;\n}\n\n.to-reply-card.nested {\n  margin-left: 28px;\n  background: #202227;\n  border-left: 3px solid #3c6ea3;\n}\n\n.to-reply-parent-hint {\n  font-size: 11.5px;\n  color: #7da7d4;\n  margin-bottom: 6px;\n}\n\n.to-reply-header {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 10px;\n  margin-bottom: 8px;\n}\n\n.to-reply-author {\n  display: flex;\n  align-items: center;\n  gap: 9px;\n  min-width: 0;\n}\n\n.to-reply-author-meta {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px;\n  min-width: 0;\n}\n\n.to-author-badge {\n  display: inline-flex;\n  align-items: center;\n  padding: 1px 6px;\n  border-radius: 3px;\n  background: rgba(71, 158, 245, 0.18);\n  border: 1px solid rgba(71, 158, 245, 0.42);\n  color: #7cc4fa;\n  font-size: 11px;\n  font-weight: 600;\n}\n\n.to-reply-avatar {\n  width: 28px;\n  height: 28px;\n  border-radius: 50%;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  font-size: 12px;\n  font-weight: 600;\n  color: #fff;\n  flex-shrink: 0;\n}\n\n.to-reply-body {\n  padding-left: 37px;\n  font-size: 13.5px;\n  line-height: 1.65;\n  color: #dcdcdc;\n  word-break: break-word;\n}\n\n.to-expand-sub-wrap {\n  margin-top: 10px;\n}\n\n.to-expand-sub-btn {\n  padding: 4px 10px !important;\n  border-radius: 4px;\n  background: rgba(71, 158, 245, 0.12) !important;\n  border: 1px solid rgba(71, 158, 245, 0.34) !important;\n  color: #7cc4fa !important;\n  font-size: 12px;\n}\n\n.to-expand-sub-btn:hover {\n  background: rgba(71, 158, 245, 0.22) !important;\n  color: #fff !important;\n}\n\n.to-replies-footer {\n  padding: 8px 0 4px;\n  text-align: center;\n}\n\n/* Boss mock email typography */\n.to-mock-card {\n  padding: 20px 26px 26px;\n  color: #e4e4e4;\n  font-size: 14px;\n  line-height: 1.75;\n}\n\n.to-mock-kicker {\n  font-size: 12px;\n  color: #7cc4fa;\n  font-weight: 600;\n  letter-spacing: 0.3px;\n  margin-bottom: 4px;\n}\n\n.to-mock-heading {\n  margin: 0 0 14px;\n  font-size: 18px;\n  color: #ffffff;\n}\n\n.to-mock-alert-title {\n  font-size: 22px;\n  font-weight: 700;\n  color: #e85c4a;\n  margin-bottom: 4px;\n}\n\n.to-mock-alert-sub {\n  font-size: 16px;\n  font-weight: 600;\n  color: #e27d60;\n  margin-bottom: 14px;\n}\n\n.to-mock-box {\n  margin: 14px 0;\n  padding: 12px 16px;\n  border-radius: 6px;\n  background: #1f2024;\n  border: 1px solid #383b43;\n  line-height: 1.8;\n}\n\n.to-mock-sign {\n  margin-top: 18px;\n  color: var(--to-text-muted);\n  font-size: 12.5px;\n}\n\n/* ================= FAKE CALENDAR / COMPOSE VIEWS ================= */\n.to-calendar-view,\n.to-compose-view {\n  padding: 20px 24px;\n  overflow-y: auto;\n  flex: 1;\n}\n\n.to-cal-item {\n  display: flex;\n  align-items: center;\n  gap: 14px;\n  padding: 12px 16px;\n  border-radius: 6px;\n  background: #27282c;\n  border: 1px solid #35373e;\n  margin-bottom: 10px;\n}\n\n.to-cal-bar {\n  width: 4px;\n  height: 38px;\n  border-radius: 2px;\n  flex-shrink: 0;\n}\n\n.to-compose-field {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  padding: 9px 0;\n  border-bottom: 1px solid #33353d;\n}\n\n.to-compose-field label {\n  width: 64px;\n  color: var(--to-text-muted);\n  font-size: 12.5px;\n}\n\n.to-compose-field input {\n  flex: 1;\n  background: transparent;\n  border: none;\n  outline: none;\n  color: #fff;\n  font-family: inherit;\n  font-size: 13.5px;\n}\n\n.to-compose-textarea {\n  width: 100%;\n  min-height: 260px;\n  margin-top: 14px;\n  background: transparent;\n  border: none;\n  outline: none;\n  color: #e6e6e6;\n  font-family: inherit;\n  font-size: 14px;\n  line-height: 1.7;\n  resize: vertical;\n}\n\n/* ================= LIGHTBOX & HELP MODAL ================= */\n.to-modal-backdrop {\n  position: fixed;\n  inset: 0;\n  z-index: 2147483647;\n  background: rgba(8, 12, 18, 0.88);\n  backdrop-filter: blur(6px);\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  padding: 24px;\n}\n\n.to-lightbox-wrap {\n  position: relative;\n  max-width: 90vw;\n  max-height: 88vh;\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  gap: 12px;\n}\n\n.to-lightbox-img {\n  max-width: 86vw;\n  max-height: 78vh;\n  border-radius: 6px;\n  box-shadow: 0 12px 42px rgba(0, 0, 0, 0.65);\n}\n\n.to-lightbox-bar {\n  display: flex;\n  align-items: center;\n  gap: 12px;\n  color: #dce4ee;\n  font-size: 13px;\n}\n\n.to-help-dialog {\n  width: 440px;\n  max-width: 92vw;\n  background: #23252a;\n  border: 1px solid #40444e;\n  border-radius: 8px;\n  padding: 20px 22px;\n  box-shadow: 0 16px 48px rgba(0, 0, 0, 0.65);\n}\n\n.to-help-dialog h3 {\n  margin: 0 0 12px;\n  font-size: 16px;\n  color: #fff;\n}\n\n.to-shortcut-list {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  margin: 12px 0 18px;\n}\n\n.to-shortcut-row {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  font-size: 13px;\n  color: var(--to-text-secondary);\n}\n\n.to-kbd {\n  padding: 2px 7px;\n  border-radius: 4px;\n  background: #17181c;\n  border: 1px solid #3f434e;\n  font-family: Consolas, monospace;\n  font-size: 12px;\n  color: #84c5ff;\n}\n\n/* ================= DROPDOWN POPOVER ================= */\n.to-dropdown-menu {\n  position: fixed;\n  z-index: 2147483646;\n  min-width: 196px;\n  background: #26282e;\n  border: 1px solid #42454f;\n  border-radius: 6px;\n  padding: 4px;\n  box-shadow: 0 8px 28px rgba(0, 0, 0, 0.55);\n}\n\n.to-dropdown-item {\n  width: 100%;\n  padding: 7px 12px !important;\n  border-radius: 4px;\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 10px;\n  font-size: 12.5px;\n  color: var(--to-text-primary);\n  text-align: left;\n}\n\n.to-dropdown-item:hover {\n  background: rgba(255, 255, 255, 0.09);\n}\n\n/* ================= TOAST ================= */\n.to-toast {\n  position: fixed;\n  right: 20px;\n  bottom: 20px;\n  z-index: 2147483647;\n  padding: 8px 14px;\n  border-radius: 6px;\n  background: #1d324c;\n  border: 1px solid #3c6ea3;\n  color: #e6f1ff;\n  font-size: 12.5px;\n  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.45);\n  pointer-events: none;\n  opacity: 0;\n  transform: translateY(6px);\n  transition: opacity 0.16s, transform 0.16s;\n}\n\n.to-toast.show {\n  opacity: 1;\n  transform: translateY(0);\n}\n\n/* ================= RESPONSIVE NARROW VIEWPORT ================= */\n@media (max-width: 980px) {\n  .to-folder-pane {\n    width: 175px;\n  }\n  .to-list-pane {\n    width: 285px;\n  }\n}\n\n/*\n * Gmail (light) theme.\n * Activated by html.to-theme-gmail (set by boot.js / content.js).\n * Only overrides outlook.css; the DOM is shared, with a few .to-gm-only parts.\n */\n\n/* ---------- theme switches ---------- */\n.to-gm-only {\n  display: none !important;\n}\n\nhtml.to-theme-gmail .to-ol-only {\n  display: none !important;\n}\n\n/* ---------- boot cover / page backdrop ---------- */\nhtml.to-theme-gmail.to-outlook-boot,\nhtml.to-theme-gmail.to-outlook-active {\n  background-color: #f6f8fc !important;\n  color-scheme: light;\n}\n\nhtml.to-theme-gmail #to-outlook-root,\nhtml.to-theme-gmail.to-outlook-boot::before,\nhtml.to-theme-gmail.to-outlook-active::before {\n  background: #f6f8fc !important;\n}\n\n/* ---------- palette ---------- */\nhtml.to-theme-gmail #to-outlook-root {\n  --to-bg-app: #f6f8fc;\n  --to-bg-pane: #ffffff;\n  --to-bg-pane-alt: transparent;\n  --to-bg-ribbon: #ffffff;\n  --to-bg-card: #ffffff;\n  --to-bg-hover: #f2f6fc;\n  --to-bg-selected: #c2dbff;\n  --to-border: #e0e0e0;\n  --to-border-light: #dadce0;\n  --to-accent: #0b57d0;\n  --to-accent-btn: #0b57d0;\n  --to-accent-btn-hover: #0842a0;\n  --to-text-primary: #1f1f1f;\n  --to-text-secondary: #444746;\n  --to-text-muted: #5f6368;\n  --to-text-unread: #1f1f1f;\n  --to-font: 'Google Sans', Roboto, 'Segoe UI', Arial, 'Microsoft JhengHei UI', 'Microsoft JhengHei', sans-serif;\n  font-size: 14px;\n  color: #1f1f1f;\n  -webkit-font-smoothing: auto;\n}\n\nhtml.to-theme-gmail #to-outlook-root ::-webkit-scrollbar {\n  width: 10px;\n  height: 10px;\n}\n\nhtml.to-theme-gmail #to-outlook-root ::-webkit-scrollbar-thumb {\n  background: rgba(31, 31, 31, 0.2);\n  border: 2px solid transparent;\n  background-clip: padding-box;\n  border-radius: 6px;\n}\n\nhtml.to-theme-gmail #to-outlook-root ::-webkit-scrollbar-thumb:hover {\n  background: rgba(31, 31, 31, 0.35);\n  background-clip: padding-box;\n}\n\n/* ---------- shared Gmail controls ---------- */\nhtml.to-theme-gmail .to-gm-iconbtn {\n  width: 40px;\n  height: 40px;\n  border-radius: 50%;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  color: #444746;\n  flex-shrink: 0;\n}\n\nhtml.to-theme-gmail .to-gm-iconbtn.small {\n  width: 32px;\n  height: 32px;\n}\n\nhtml.to-theme-gmail .to-gm-iconbtn:hover:not(:disabled) {\n  background: rgba(68, 71, 70, 0.08);\n}\n\nhtml.to-theme-gmail .to-gm-iconbtn:disabled {\n  opacity: 0.38;\n  cursor: default;\n}\n\nhtml.to-theme-gmail .to-gm-iconbtn.active {\n  color: #0b57d0;\n}\n\n/* ---------- top bar ---------- */\nhtml.to-theme-gmail .to-menubar {\n  height: 64px;\n  padding: 8px 8px 8px 12px;\n  background: transparent;\n  backdrop-filter: none;\n  justify-content: flex-start;\n}\n\nhtml.to-theme-gmail .to-menubar-left {\n  width: 244px;\n  flex: none;\n  gap: 4px;\n}\n\nhtml.to-theme-gmail .to-hamburger-btn {\n  width: 48px;\n  height: 48px;\n  border-radius: 50%;\n  margin-right: 0;\n  color: #444746;\n}\n\nhtml.to-theme-gmail .to-hamburger-btn svg {\n  width: 20px;\n  height: 20px;\n}\n\nhtml.to-theme-gmail .to-hamburger-btn:hover {\n  background: rgba(68, 71, 70, 0.08);\n  color: #444746;\n}\n\nhtml.to-theme-gmail .to-gm-brand {\n  display: inline-flex !important;\n  align-items: center;\n  gap: 8px;\n  padding-left: 6px;\n  font-family: 'Product Sans', 'Google Sans', Arial, sans-serif;\n  font-size: 22px;\n  color: #444746;\n  letter-spacing: -0.2px;\n  user-select: none;\n}\n\nhtml.to-theme-gmail .to-menubar-center {\n  flex: 0 1 720px;\n  margin: 0;\n}\n\nhtml.to-theme-gmail .to-search-wrap {\n  height: 48px;\n  padding: 0 4px 0 16px;\n  gap: 12px;\n  border: none;\n  border-radius: 24px;\n  background: #e9eef6;\n  color: #444746;\n  transition: background 0.15s, box-shadow 0.15s;\n}\n\nhtml.to-theme-gmail .to-search-wrap > svg {\n  width: 20px;\n  height: 20px;\n}\n\nhtml.to-theme-gmail .to-search-wrap:focus-within {\n  background: #ffffff;\n  border: none;\n  box-shadow: 0 1px 1px 0 rgba(65, 69, 73, 0.3), 0 1px 3px 1px rgba(65, 69, 73, 0.15);\n}\n\nhtml.to-theme-gmail .to-search-input {\n  font-size: 16px;\n  color: #1f1f1f;\n}\n\nhtml.to-theme-gmail .to-search-input::placeholder {\n  color: #444746;\n}\n\nhtml.to-theme-gmail .to-search-clear:hover {\n  color: #1f1f1f;\n}\n\nhtml.to-theme-gmail .to-gm-search-tune {\n  display: inline-flex !important;\n  width: 40px;\n  height: 40px;\n  border-radius: 50%;\n  align-items: center;\n  justify-content: center;\n  color: #444746;\n}\n\nhtml.to-theme-gmail .to-gm-search-tune:hover {\n  background: rgba(68, 71, 70, 0.08);\n}\n\nhtml.to-theme-gmail .to-menubar-right {\n  margin-left: auto;\n}\n\nhtml.to-theme-gmail .to-gm-topicons {\n  display: flex !important;\n  align-items: center;\n  gap: 4px;\n}\n\nhtml.to-theme-gmail .to-gm-avatar {\n  width: 32px;\n  height: 32px;\n  margin: 0 6px 0 8px;\n  border-radius: 50%;\n  background: #0b57d0 !important;\n  color: #ffffff !important;\n  font-size: 15px;\n  font-weight: 500;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  box-shadow: 0 0 0 4px transparent;\n}\n\nhtml.to-theme-gmail .to-gm-avatar:hover {\n  box-shadow: 0 0 0 4px rgba(68, 71, 70, 0.12);\n}\n\n/* ---------- shell: nav | card | side panel ---------- */\nhtml.to-theme-gmail .to-main-area {\n  padding: 0 0 16px 0;\n  gap: 0;\n}\n\nhtml.to-theme-gmail .to-ribbon-row {\n  display: none;\n}\n\nhtml.to-theme-gmail .to-app-rail {\n  order: 2;\n  width: 56px;\n  padding: 8px 0;\n  gap: 8px;\n  background: transparent;\n  border: none;\n}\n\nhtml.to-theme-gmail .to-rail-btn {\n  width: 40px;\n  height: 40px;\n  border-radius: 50%;\n}\n\nhtml.to-theme-gmail .to-rail-btn:hover {\n  background: rgba(68, 71, 70, 0.08);\n}\n\nhtml.to-theme-gmail .to-rail-btn.active {\n  background: #d3e3fd;\n}\n\nhtml.to-theme-gmail .to-rail-btn.active::before {\n  display: none;\n}\n\nhtml.to-theme-gmail .to-rail-btn svg {\n  color: #444746;\n}\n\nhtml.to-theme-gmail .to-gm-rail-sep {\n  width: 20px;\n  height: 1px;\n  margin: 4px 0;\n  background: #c4c7c5;\n}\n\nhtml.to-theme-gmail .to-left-dock {\n  border: none;\n  border-radius: 0;\n  box-shadow: none;\n  overflow: visible;\n}\n\n/* ---------- left navigation ---------- */\nhtml.to-theme-gmail .to-folder-pane {\n  width: 256px;\n  padding: 0 0 16px 0;\n  background: transparent;\n  border: none;\n}\n\nhtml.to-theme-gmail .to-folder-pane.collapsed {\n  display: block;\n  width: 72px;\n}\n\nhtml.to-theme-gmail .to-gm-compose {\n  display: inline-flex;\n  align-items: center;\n  gap: 12px;\n  height: 56px;\n  min-width: 138px;\n  margin: 8px 0 16px 8px;\n  padding: 0 24px 0 16px !important;\n  border-radius: 16px;\n  background: #c2e7ff !important;\n  color: #001d35 !important;\n  font-size: 14px;\n  font-weight: 500;\n  transition: box-shadow 0.15s;\n}\n\nhtml.to-theme-gmail .to-gm-compose:hover {\n  box-shadow: 0 1px 3px 0 rgba(60, 64, 67, 0.3), 0 4px 8px 3px rgba(60, 64, 67, 0.15);\n}\n\nhtml.to-theme-gmail .to-folder-item {\n  width: calc(100% - 16px);\n  height: 32px;\n  padding: 0 12px 0 26px;\n  gap: 18px;\n  border-radius: 0 16px 16px 0;\n  margin: 0;\n  font-size: 14px;\n  color: #1f1f1f;\n}\n\nhtml.to-theme-gmail .to-folder-item svg {\n  color: #444746;\n  width: 20px;\n  height: 20px;\n}\n\nhtml.to-theme-gmail .to-folder-item:hover {\n  background: rgba(31, 31, 31, 0.06);\n  color: #1f1f1f;\n}\n\nhtml.to-theme-gmail .to-folder-item.active {\n  background: #d3e3fd;\n  color: #001d35;\n  font-weight: 700;\n}\n\nhtml.to-theme-gmail .to-folder-item.bold {\n  font-weight: 700;\n}\n\nhtml.to-theme-gmail .to-folder-count {\n  font-size: 12px;\n  font-weight: inherit;\n  color: inherit;\n  letter-spacing: 0.3px;\n}\n\nhtml.to-theme-gmail .to-gm-labels-head {\n  width: calc(100% - 16px);\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  padding: 18px 4px 4px 26px;\n  font-size: 16px;\n  font-weight: 500;\n  color: #1f1f1f;\n}\n\n/* collapsed rail-style nav */\nhtml.to-theme-gmail .to-folder-pane.collapsed .to-folder-name,\nhtml.to-theme-gmail .to-folder-pane.collapsed .to-folder-count,\nhtml.to-theme-gmail .to-folder-pane.collapsed .to-gm-labels-head,\nhtml.to-theme-gmail .to-folder-pane.collapsed .to-gm-compose span {\n  display: none;\n}\n\nhtml.to-theme-gmail .to-folder-pane.collapsed .to-gm-compose {\n  min-width: 56px;\n  padding: 0 16px !important;\n}\n\nhtml.to-theme-gmail .to-folder-pane.collapsed .to-folder-item {\n  width: 56px;\n  margin-left: 8px;\n  padding: 0 18px;\n  border-radius: 16px;\n}\n\n/* ---------- list card ---------- */\nhtml.to-theme-gmail .to-list-pane {\n  width: min(720px, 46vw);\n  background: #ffffff;\n  border-radius: 16px 0 0 16px;\n  overflow: hidden;\n}\n\nhtml.to-theme-gmail .to-list-header {\n  height: auto;\n  display: block;\n  padding: 0;\n  border-bottom: none;\n}\n\nhtml.to-theme-gmail .to-gm-toolbar {\n  height: 48px;\n  display: flex;\n  align-items: center;\n  gap: 2px;\n  padding: 0 8px 0 10px;\n}\n\nhtml.to-theme-gmail .to-gm-selectall {\n  width: auto !important;\n  padding: 0 4px !important;\n  border-radius: 4px !important;\n  gap: 0;\n}\n\nhtml.to-theme-gmail .to-gm-crumb {\n  margin-left: 8px;\n  font-size: 14px;\n  font-weight: 500;\n  color: #444746;\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n\nhtml.to-theme-gmail .to-gm-clear {\n  margin-left: 6px;\n  padding: 4px 12px !important;\n  border-radius: 16px;\n  font-size: 13px;\n  font-weight: 500;\n  color: #0b57d0 !important;\n}\n\nhtml.to-theme-gmail .to-gm-clear:hover {\n  background: #e8f0fe !important;\n}\n\nhtml.to-theme-gmail .to-gm-spacer {\n  flex: 1;\n}\n\nhtml.to-theme-gmail .to-gm-range {\n  margin-right: 8px;\n  font-size: 12px;\n  color: #444746;\n  white-space: nowrap;\n}\n\nhtml.to-theme-gmail .to-gm-tabs {\n  display: flex;\n  height: 56px;\n  box-shadow: inset 0 -1px 0 0 rgba(100, 121, 143, 0.12);\n}\n\nhtml.to-theme-gmail .to-gm-tab {\n  position: relative;\n  flex: 1 1 0;\n  min-width: 0;\n  max-width: 250px;\n  display: flex;\n  align-items: center;\n  gap: 16px;\n  padding: 0 16px !important;\n  text-align: left;\n  color: #444746;\n}\n\nhtml.to-theme-gmail .to-gm-tab:hover {\n  background: rgba(31, 31, 31, 0.06) !important;\n}\n\nhtml.to-theme-gmail .to-gm-tab.active {\n  color: #0b57d0;\n}\n\nhtml.to-theme-gmail .to-gm-tab.active::after {\n  content: '';\n  position: absolute;\n  left: 8px;\n  right: 8px;\n  bottom: 0;\n  height: 3px;\n  border-radius: 3px 3px 0 0;\n  background: #0b57d0;\n}\n\nhtml.to-theme-gmail .to-gm-tab-icon {\n  display: inline-flex;\n  flex-shrink: 0;\n}\n\nhtml.to-theme-gmail .to-gm-tab-text {\n  display: flex;\n  flex-direction: column;\n  min-width: 0;\n}\n\nhtml.to-theme-gmail .to-gm-tab-label {\n  font-size: 14px;\n  font-weight: 500;\n  white-space: nowrap;\n}\n\nhtml.to-theme-gmail .to-gm-tab-badge {\n  display: inline-block;\n  margin-left: 4px;\n  padding: 0 6px;\n  border-radius: 8px;\n  font-size: 11px;\n  font-weight: 500;\n  line-height: 16px;\n  color: #ffffff;\n}\n\nhtml.to-theme-gmail .to-gm-tab-sub {\n  font-size: 12px;\n  color: #5f6368;\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n\nhtml.to-theme-gmail .to-list-scroll {\n  background: #ffffff;\n}\n\nhtml.to-theme-gmail .to-bucket-header {\n  display: none;\n}\n\n/* ---------- rows (Gmail single-line) ---------- */\nhtml.to-theme-gmail .to-mail-row {\n  height: 40px;\n  display: flex;\n  align-items: center;\n  gap: 0;\n  padding: 0 16px 0 0;\n  border: none !important;\n  background: rgba(242, 246, 252, 0.8);\n  box-shadow: inset 0 -1px 0 0 rgba(100, 121, 143, 0.12);\n  font-size: 14px;\n  color: #1f1f1f;\n  transition: none;\n}\n\nhtml.to-theme-gmail .to-mail-row.unread {\n  background: #ffffff;\n}\n\nhtml.to-theme-gmail .to-mail-row:hover {\n  position: relative;\n  z-index: 1;\n  background: rgba(242, 246, 252, 0.8);\n  box-shadow: inset 1px 0 0 #dadce0, inset -1px 0 0 #dadce0, 0 1px 2px 0 rgba(60, 64, 67, 0.3), 0 1px 3px 1px rgba(60, 64, 67, 0.15);\n}\n\nhtml.to-theme-gmail .to-mail-row.unread:hover {\n  background: #ffffff;\n}\n\nhtml.to-theme-gmail .to-mail-row.selected,\nhtml.to-theme-gmail .to-mail-row.selected:hover {\n  background: #c2dbff !important;\n  box-shadow: inset 0 -1px 0 0 rgba(100, 121, 143, 0.12);\n}\n\nhtml.to-theme-gmail .to-gm-row-icons {\n  display: inline-flex;\n  align-items: center;\n  flex-shrink: 0;\n  padding-left: 6px;\n  color: #8e918f;\n}\n\nhtml.to-theme-gmail .to-gm-cb,\nhtml.to-theme-gmail .to-gm-star,\nhtml.to-theme-gmail .to-gm-imp {\n  width: 32px;\n  height: 32px;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n}\n\nhtml.to-theme-gmail .to-gm-star {\n  border-radius: 50%;\n  color: inherit;\n}\n\nhtml.to-theme-gmail .to-gm-star:hover {\n  color: #1f1f1f;\n  background: rgba(31, 31, 31, 0.06) !important;\n}\n\nhtml.to-theme-gmail .to-mail-row .to-mail-sender {\n  flex: 0 0 168px;\n  padding: 0 24px 0 8px;\n  font-size: 14px;\n  font-weight: 400;\n  color: #1f1f1f;\n}\n\nhtml.to-theme-gmail .to-mail-row.unread .to-mail-sender,\nhtml.to-theme-gmail .to-mail-row.unread .to-gm-subject,\nhtml.to-theme-gmail .to-mail-row.unread .to-mail-time {\n  font-weight: 700;\n  color: #1f1f1f;\n}\n\nhtml.to-theme-gmail .to-gm-snippet {\n  flex: 1;\n  min-width: 0;\n  display: flex;\n  align-items: center;\n  overflow: hidden;\n  white-space: nowrap;\n}\n\nhtml.to-theme-gmail .to-gm-chip {\n  flex: none;\n  margin-right: 6px;\n  padding: 0 5px;\n  border-radius: 4px;\n  background: rgba(31, 31, 31, 0.08);\n  font-size: 12px;\n  line-height: 18px;\n  color: #444746;\n}\n\nhtml.to-theme-gmail .to-gm-subject {\n  flex: 0 1 auto;\n  min-width: 0;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  color: #1f1f1f;\n}\n\nhtml.to-theme-gmail .to-gm-preview {\n  flex: 1 1 0;\n  min-width: 0;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  color: #5f6368;\n}\n\nhtml.to-theme-gmail .to-mail-row .to-mail-badges {\n  margin-left: 8px;\n  color: #5f6368;\n}\n\nhtml.to-theme-gmail .to-mail-row .to-mail-time {\n  flex: none;\n  min-width: 56px;\n  padding-left: 16px;\n  text-align: right;\n  font-size: 12px;\n  color: #5f6368;\n}\n\n/* other row kinds (contacts / trending / suggestions): flatten to one line */\nhtml.to-theme-gmail .to-mail-row:not(.to-gm-row) {\n  gap: 12px;\n  padding-left: 20px;\n}\n\nhtml.to-theme-gmail .to-mail-row:not(.to-gm-row) .to-mail-chevron {\n  display: none;\n}\n\nhtml.to-theme-gmail .to-mail-row:not(.to-gm-row) .to-mail-content {\n  flex: 1;\n  min-width: 0;\n  display: flex;\n  align-items: center;\n}\n\nhtml.to-theme-gmail .to-mail-row:not(.to-gm-row) .to-mail-top,\nhtml.to-theme-gmail .to-mail-row:not(.to-gm-row) .to-mail-mid {\n  display: contents;\n}\n\nhtml.to-theme-gmail .to-mail-row:not(.to-gm-row) .to-mail-subject {\n  flex: 0 1 auto;\n  min-width: 0;\n  font-size: 14px;\n  color: #1f1f1f;\n}\n\nhtml.to-theme-gmail .to-mail-row:not(.to-gm-row) .to-mail-preview {\n  order: 5;\n  flex: 1 1 0;\n  min-width: 0;\n  margin: 0 0 0 8px;\n  font-size: 14px;\n  color: #5f6368;\n}\n\nhtml.to-theme-gmail .to-mail-row:not(.to-gm-row) .to-mail-time {\n  order: 9;\n  margin-left: auto;\n}\n\nhtml.to-theme-gmail .to-mail-row .to-reply-avatar {\n  width: 24px;\n  height: 24px;\n  font-size: 11px;\n  flex-shrink: 0;\n}\n\n/* ---------- list footer / banners ---------- */\nhtml.to-theme-gmail .to-list-footer {\n  background: #ffffff;\n}\n\nhtml.to-theme-gmail .to-load-more-btn,\nhtml.to-theme-gmail .to-outline-btn {\n  padding: 6px 20px !important;\n  border-radius: 18px;\n  background: #ffffff !important;\n  border: 1px solid #747775 !important;\n  color: #0b57d0 !important;\n  font-size: 14px;\n  font-weight: 500;\n}\n\nhtml.to-theme-gmail .to-load-more-btn:hover,\nhtml.to-theme-gmail .to-outline-btn:hover {\n  background: #f6fafe !important;\n  color: #0b57d0 !important;\n}\n\nhtml.to-theme-gmail .to-subpage-banner {\n  background: #e8f0fe;\n  border-bottom: 1px solid #d2e3fc;\n  color: #174ea6;\n}\n\nhtml.to-theme-gmail .to-subpage-btn {\n  border-radius: 16px;\n}\n\nhtml.to-theme-gmail .to-empty-list {\n  color: #5f6368;\n}\n\n/* ---------- reading pane ---------- */\nhtml.to-theme-gmail .to-reading-pane {\n  margin-left: 0;\n  background: #ffffff;\n  border-radius: 0 16px 16px 0;\n  box-shadow: inset 1px 0 0 #f1f3f4;\n}\n\nhtml.to-theme-gmail .to-reading-pane.empty-wallpaper {\n  position: relative;\n  background: #ffffff;\n}\n\nhtml.to-theme-gmail .to-reading-pane.empty-wallpaper::before {\n  content: '';\n  position: absolute;\n  top: 48px;\n  left: 0;\n  right: 0;\n  text-align: center;\n  font-size: 16px;\n  color: #1f1f1f;\n}\n\nhtml.to-theme-gmail .to-reading-pane.empty-wallpaper::after {\n  content: '已使用 2% 的儲存空間 (共 15 GB)';\n  position: absolute;\n  top: 100px;\n  left: 0;\n  right: 0;\n  text-align: center;\n  font-size: 14px;\n  color: #444746;\n}\n\nhtml.to-theme-gmail .to-reading-card {\n  border: none;\n  border-radius: 0 16px 16px 0;\n  box-shadow: none;\n  background: #ffffff;\n}\n\nhtml.to-theme-gmail .to-reading-subject-bar {\n  padding: 20px 24px 8px 72px;\n  background: #ffffff;\n  border-bottom: none;\n}\n\nhtml.to-theme-gmail .to-reading-subject {\n  font-size: 22px;\n  font-weight: 400;\n  color: #1f1f1f;\n}\n\nhtml.to-theme-gmail .to-summary-pill {\n  background: #e9eef6 !important;\n  border: none !important;\n  color: #1f1f1f !important;\n  border-radius: 16px;\n}\n\nhtml.to-theme-gmail .to-summary-pill:hover {\n  background: #dde3ea !important;\n}\n\nhtml.to-theme-gmail .to-summary-box {\n  background: #f8fafd;\n  border: 1px solid #e0e0e0;\n  color: #1f1f1f;\n}\n\nhtml.to-theme-gmail .to-summary-box a,\nhtml.to-theme-gmail .to-email-body a {\n  color: #0b57d0;\n}\n\nhtml.to-theme-gmail .to-reading-scroll {\n  background: #ffffff;\n}\n\nhtml.to-theme-gmail .to-sender-card {\n  border: none;\n  border-radius: 0;\n  background: #ffffff;\n}\n\nhtml.to-theme-gmail .to-sender-name {\n  color: #1f1f1f;\n  font-weight: 700;\n}\n\nhtml.to-theme-gmail .to-sender-email,\nhtml.to-theme-gmail .to-recipient-row,\nhtml.to-theme-gmail .to-sender-date {\n  color: #5f6368;\n}\n\nhtml.to-theme-gmail .to-action-pill {\n  color: #444746;\n  border-radius: 50%;\n}\n\nhtml.to-theme-gmail .to-action-pill:hover {\n  background: rgba(68, 71, 70, 0.08);\n  color: #1f1f1f;\n}\n\nhtml.to-theme-gmail .to-action-pill.liked {\n  color: #d93025;\n}\n\nhtml.to-theme-gmail .to-blocked-banner {\n  margin: 8px 16px;\n  border-radius: 8px;\n  background: #f1f3f4;\n  border: none;\n  color: #1f1f1f;\n}\n\nhtml.to-theme-gmail .to-email-body,\nhtml.to-theme-gmail .to-email-text,\nhtml.to-theme-gmail .to-reply-body,\nhtml.to-theme-gmail .to-mock-card {\n  color: #1f1f1f;\n}\n\nhtml.to-theme-gmail .to-tag-pill,\nhtml.to-theme-gmail .to-author-badge {\n  background: #e8f0fe;\n  border: none;\n  color: #0b57d0;\n}\n\nhtml.to-theme-gmail .to-media-item,\nhtml.to-theme-gmail .to-link-card-thumb {\n  background: #f1f3f4;\n  border-color: #dadce0;\n}\n\nhtml.to-theme-gmail .to-quoted-card {\n  background: #f8f9fa;\n}\n\nhtml.to-theme-gmail .to-link-card {\n  background: #ffffff;\n  border-color: #dadce0;\n}\n\nhtml.to-theme-gmail .to-link-card:hover {\n  background: #f8f9fa;\n}\n\nhtml.to-theme-gmail .to-link-card-sub {\n  color: #b06000;\n}\n\nhtml.to-theme-gmail .to-thread-controls {\n  border-top-color: #e0e0e0;\n}\n\nhtml.to-theme-gmail .to-thread-btn {\n  background: #ffffff !important;\n  border: 1px solid #747775 !important;\n  color: #444746 !important;\n  border-radius: 18px;\n}\n\nhtml.to-theme-gmail .to-thread-btn:hover {\n  background: rgba(31, 31, 31, 0.06) !important;\n  color: #1f1f1f !important;\n}\n\nhtml.to-theme-gmail .to-reply-card {\n  background: #ffffff;\n  border: none;\n  border-top: 1px solid #e0e0e0;\n  border-radius: 0;\n}\n\nhtml.to-theme-gmail .to-reply-card.nested {\n  background: #f8fafd;\n  border-left: 3px solid #a8c7fa;\n}\n\nhtml.to-theme-gmail .to-reply-parent-hint {\n  color: #5f6368;\n}\n\nhtml.to-theme-gmail .to-expand-sub-btn {\n  background: #e8f0fe !important;\n  border: none !important;\n  color: #0b57d0 !important;\n}\n\nhtml.to-theme-gmail .to-expand-sub-btn:hover {\n  background: #d3e3fd !important;\n  color: #0b57d0 !important;\n}\n\nhtml.to-theme-gmail .to-mock-kicker {\n  color: #0b57d0;\n}\n\nhtml.to-theme-gmail .to-mock-heading {\n  color: #1f1f1f;\n}\n\nhtml.to-theme-gmail .to-mock-box,\nhtml.to-theme-gmail .to-cal-item {\n  background: #f8f9fa;\n  border-color: #e0e0e0;\n}\n\nhtml.to-theme-gmail .to-compose-field {\n  border-bottom-color: #e0e0e0;\n}\n\nhtml.to-theme-gmail .to-compose-field input,\nhtml.to-theme-gmail .to-compose-textarea {\n  color: #1f1f1f;\n}\n\n/* ---------- dialogs / menus / toast ---------- */\nhtml.to-theme-gmail .to-help-dialog {\n  background: #ffffff;\n  border: none;\n  box-shadow: 0 4px 8px 3px rgba(60, 64, 67, 0.15), 0 1px 3px rgba(60, 64, 67, 0.3);\n  color: #1f1f1f;\n}\n\nhtml.to-theme-gmail .to-help-dialog h3 {\n  color: #1f1f1f;\n}\n\nhtml.to-theme-gmail .to-kbd {\n  background: #f1f3f4;\n  border-color: #dadce0;\n  color: #1f1f1f;\n}\n\nhtml.to-theme-gmail .to-dropdown-menu {\n  background: #ffffff;\n  border: none;\n  border-radius: 8px;\n  padding: 8px 0;\n  box-shadow: 0 2px 6px 2px rgba(60, 64, 67, 0.15), 0 1px 2px rgba(60, 64, 67, 0.3);\n}\n\nhtml.to-theme-gmail .to-dropdown-item {\n  border-radius: 0;\n  padding: 8px 16px !important;\n  font-size: 14px;\n  color: #1f1f1f;\n}\n\nhtml.to-theme-gmail .to-dropdown-item:hover {\n  background: rgba(31, 31, 31, 0.08);\n}\n\nhtml.to-theme-gmail .to-toast {\n  left: 24px;\n  right: auto;\n  bottom: 24px;\n  padding: 14px 16px;\n  border-radius: 4px;\n  background: #303030;\n  border: none;\n  color: #f2f2f2;\n  font-size: 14px;\n  box-shadow: 0 3px 5px -1px rgba(0, 0, 0, 0.2), 0 6px 10px rgba(0, 0, 0, 0.14);\n}\n\n@media (max-width: 1100px) {\n  html.to-theme-gmail .to-list-pane {\n    width: 52vw;\n  }\n  html.to-theme-gmail .to-mail-row .to-mail-sender {\n    flex-basis: 120px;\n  }\n}\n\n/* ---------- conversation view (sender header + reply thread) ---------- */\nhtml.to-theme-gmail .to-reading-subject-bar {\n  padding: 20px 16px 8px 68px;\n}\n\nhtml.to-theme-gmail .to-sender-card {\n  padding: 12px 16px 8px;\n}\n\nhtml.to-theme-gmail .to-sender-header {\n  flex-wrap: wrap;\n  row-gap: 2px;\n}\n\nhtml.to-theme-gmail .to-sender-left {\n  flex: 1 1 100%;\n  align-items: flex-start;\n  gap: 12px;\n  min-width: 0;\n}\n\nhtml.to-theme-gmail .to-sender-meta {\n  flex: 1;\n  min-width: 0;\n}\n\nhtml.to-theme-gmail .to-sender-name-row {\n  flex-wrap: wrap;\n  column-gap: 6px;\n}\n\nhtml.to-theme-gmail .to-recipient-row {\n  white-space: nowrap;\n}\n\nhtml.to-theme-gmail .to-online-dot {\n  display: none;\n}\n\nhtml.to-theme-gmail .to-sender-right {\n  flex: 1 1 100%;\n  flex-direction: row-reverse;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: space-between;\n  padding-left: 52px;\n}\n\nhtml.to-theme-gmail .to-action-pill svg[stroke],\nhtml.to-theme-gmail .to-action-pill svg [stroke]:not([stroke=\"none\"]) {\n  stroke: currentColor;\n}\n\nhtml.to-theme-gmail .to-email-body {\n  padding: 12px 0 0 52px;\n}\n\nhtml.to-theme-gmail .to-thread-controls {\n  border-top: none;\n}\n\nhtml.to-theme-gmail .to-replies-section {\n  margin-top: 0;\n  gap: 0;\n}\n\nhtml.to-theme-gmail .to-reply-card {\n  padding: 14px 16px;\n}\n\nhtml.to-theme-gmail .to-reply-card.nested {\n  margin-left: 0;\n  padding-left: 40px;\n  background: #ffffff;\n  border-left: none;\n}\n\nhtml.to-theme-gmail .to-reply-parent-hint {\n  display: none;\n}\n\nhtml.to-theme-gmail .to-reply-header {\n  flex-wrap: wrap;\n  row-gap: 2px;\n  margin-bottom: 10px;\n}\n\nhtml.to-theme-gmail .to-reply-header > div:last-child {\n  flex: 1 1 100%;\n  flex-direction: row-reverse;\n  justify-content: space-between;\n  padding-left: 52px;\n}\n\nhtml.to-theme-gmail .to-reply-author {\n  flex: 1 1 100%;\n  align-items: flex-start;\n  gap: 12px;\n}\n\nhtml.to-theme-gmail #to-outlook-root .to-reply-avatar {\n  width: 40px;\n  height: 40px;\n  font-size: 16px;\n}\n\nhtml.to-theme-gmail .to-reply-author-meta .to-sender-name {\n  font-size: 14px !important;\n}\n\nhtml.to-theme-gmail #to-outlook-root .to-gm-reply-to {\n  display: block !important;\n  flex-basis: 100%;\n  font-size: 12px;\n  color: #5f6368;\n}\n\nhtml.to-theme-gmail .to-reply-body {\n  padding-left: 52px;\n  font-size: 14px;\n}\n\nhtml.to-theme-gmail .to-load-more-btn {\n  padding: 8px 20px;\n  border: 1px solid #747775;\n  border-radius: 18px;\n  background: #ffffff;\n  color: #444746;\n}\n";
  const excelCss = "html.to-theme-excel {\n  --xl-bg: #ffffff; --xl-chrome: #f3f2f1; --xl-line: #d4d4d4; --xl-fg: #242424; --xl-muted: #616161;\n  --xl-head: #f5f5f5; --xl-green: #107c41; --xl-title: #107c41; --xl-sel: #e6f2ea; --xl-link: #0f6cbd;\n}\n@media (prefers-color-scheme: dark) {\n  html.to-theme-excel:not(.to-xl-light) {\n    --xl-bg: #1f1f1f; --xl-chrome: #292929; --xl-line: #424242; --xl-fg: #eeeeee; --xl-muted: #adadad;\n    --xl-head: #2f2f2f; --xl-green: #3fb375; --xl-title: #0b5a2f; --xl-sel: #1d3a2a; --xl-link: #62abf5;\n  }\n}\nhtml.to-theme-excel.to-xl-dark {\n  --xl-bg: #1f1f1f; --xl-chrome: #292929; --xl-line: #424242; --xl-fg: #eeeeee; --xl-muted: #adadad;\n  --xl-head: #2f2f2f; --xl-green: #3fb375; --xl-title: #0b5a2f; --xl-sel: #1d3a2a; --xl-link: #62abf5;\n}\nhtml.to-theme-excel.to-outlook-boot, html.to-theme-excel.to-outlook-active { background-color: var(--xl-bg) !important; color-scheme: light dark; }\nhtml.to-theme-excel.to-xl-light { color-scheme: light !important; }\nhtml.to-theme-excel.to-xl-dark { color-scheme: dark !important; }\nhtml.to-theme-excel #to-outlook-root, html.to-theme-excel.to-outlook-boot::before, html.to-theme-excel.to-outlook-active::before { background: var(--xl-bg) !important; }\nhtml.to-theme-excel #to-outlook-root {\n  --to-bg-app: var(--xl-bg); --to-bg-pane: var(--xl-bg); --to-bg-card: var(--xl-bg); --to-bg-hover: var(--xl-sel);\n  --to-border: var(--xl-line); --to-border-light: var(--xl-line); --to-accent: var(--xl-green);\n  --to-text-primary: var(--xl-fg); --to-text-secondary: var(--xl-fg); --to-text-muted: var(--xl-muted); --to-text-unread: var(--xl-fg);\n  --to-font: 'Segoe UI', 'Noto Sans', Arial, 'Microsoft JhengHei', sans-serif; font-size: 13px; color: var(--xl-fg);\n}\n\n/* 標題列 */\nhtml.to-theme-excel .to-menubar { height: 48px; padding: 0 12px; background: var(--xl-title); color: #fff; }\nhtml.to-theme-excel .to-menubar-left { width: auto; gap: 8px; }\nhtml.to-theme-excel .to-hamburger-btn, html.to-theme-excel .to-gm-search-tune { display: none !important; }\nhtml.to-theme-excel .to-gm-brand { gap: 14px; color: #fff; font: 14px var(--to-font); letter-spacing: 0; white-space: nowrap; }\nhtml.to-theme-excel .to-menubar-center { flex: 0 1 460px; margin: 0 auto; }\nhtml.to-theme-excel .to-search-wrap, html.to-theme-excel .to-search-wrap:focus-within { height: 32px; border: none; border-radius: 4px; background: var(--xl-bg); box-shadow: none; color: var(--xl-muted); }\nhtml.to-theme-excel .to-search-input { font-size: 13px; color: var(--xl-fg); }\nhtml.to-theme-excel .to-menubar-right { margin-left: 0; }\nhtml.to-theme-excel .to-menubar-right .to-gm-iconbtn { color: #fff; width: 32px; height: 32px; }\nhtml.to-theme-excel .to-gm-avatar { background: #fff !important; color: #107c41 !important; }\n\n/* 功能區、資料編輯列、工作表分頁 */\n.to-xl-ribbon, .to-xl-formula, .to-xl-sheets { display: none; }\nhtml.to-theme-excel .to-xl-ribbon { display: block; background: var(--xl-chrome); border-bottom: 1px solid var(--xl-line); flex-shrink: 0; }\nhtml.to-theme-excel .to-xl-tabs { display: flex; gap: 4px; padding: 0 8px; overflow: hidden; white-space: nowrap; }\nhtml.to-theme-excel .to-xl-tabs span { padding: 6px 10px; border-bottom: 2px solid transparent; }\nhtml.to-theme-excel .to-xl-tabs span.active { font-weight: 600; border-bottom-color: var(--xl-green); }\nhtml.to-theme-excel .to-xl-tools { display: flex; align-items: center; gap: 6px; margin: 0 8px 6px; padding: 4px 10px; background: var(--xl-bg); border: 1px solid var(--xl-line); border-radius: 6px; overflow: hidden; white-space: nowrap; }\nhtml.to-theme-excel .to-xl-tools span { padding: 2px 6px; }\nhtml.to-theme-excel .to-xl-tools .sel { border: 1px solid var(--xl-line); border-radius: 3px; min-width: 24px; }\nhtml.to-theme-excel .to-xl-tools i { width: 1px; height: 18px; background: var(--xl-line); }\nhtml.to-theme-excel .to-xl-formula { display: flex; align-items: stretch; height: 28px; flex-shrink: 0; border-bottom: 1px solid var(--xl-line); }\nhtml.to-theme-excel .to-xl-formula span { display: flex; align-items: center; padding: 0 10px; border-right: 1px solid var(--xl-line); white-space: nowrap; }\nhtml.to-theme-excel .to-xl-name { width: 80px; }\nhtml.to-theme-excel .to-xl-fx { font-style: italic; color: var(--xl-muted); }\nhtml.to-theme-excel .to-xl-formula .to-xl-value { flex: 1; min-width: 0; overflow: hidden; border: none; }\nhtml.to-theme-excel .to-xl-sheets { display: flex; align-items: center; gap: 2px; height: 30px; padding: 0 10px; flex-shrink: 0; background: var(--xl-chrome); border-top: 1px solid var(--xl-line); white-space: nowrap; overflow-x: auto; }\nhtml.to-theme-excel .to-xl-sheets > span { color: var(--xl-muted); padding: 0 8px; }\nhtml.to-theme-excel .to-xl-sheets .to-xl-ready { margin-left: auto; }\nhtml.to-theme-excel .to-xl-sheets button { height: 100%; padding: 0 14px; color: var(--xl-fg); border-bottom: 2px solid transparent; }\nhtml.to-theme-excel .to-xl-sheets button.active { background: var(--xl-bg); color: var(--xl-green); font-weight: 600; border-bottom-color: var(--xl-green); }\n\n/* 版面：試算表 + 右側註解窗格 */\nhtml.to-theme-excel .to-main-area { padding: 0; }\nhtml.to-theme-excel .to-app-rail, html.to-theme-excel .to-folder-pane { display: none; }\nhtml.to-theme-excel .to-shell { flex: 1; min-height: 0; }\nhtml.to-theme-excel .to-panes { min-width: 0; }\nhtml.to-theme-excel .to-left-dock { flex: 1; min-width: 0; }\nhtml.to-theme-excel .to-list-pane { flex: 1; width: auto; min-width: 0; border-radius: 0; background: var(--xl-bg); }\nhtml.to-theme-excel .to-reading-pane { flex: 0 0 min(440px, 45vw); margin: 0; border-radius: 0; background: var(--xl-chrome); border-left: 1px solid var(--xl-line); box-shadow: none; }\nhtml.to-theme-excel .to-reading-pane.empty-wallpaper { display: none; }\n\n/* 儲存格 */\nhtml.to-theme-excel .to-xl-grid { display: grid !important; grid-template-columns: 44px 62px 130px minmax(0, 1fr) 100px 52px 52px 36px; align-items: stretch; }\nhtml.to-theme-excel .to-xl-grid.boss, html.to-theme-excel .to-xl-grid.to-xl-boss { grid-template-columns: 44px 140px repeat(4, 100px) 110px minmax(0, 1fr); }\nhtml.to-theme-excel .to-xl-grid > * { display: block; min-width: 0; height: 24px; line-height: 24px; padding: 0 6px; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; border-right: 1px solid var(--xl-line); border-bottom: 1px solid var(--xl-line); }\nhtml.to-theme-excel .to-xl-grid > .n { text-align: right; font-variant-numeric: tabular-nums; }\nhtml.to-theme-excel .to-xl-letters > span { background: var(--xl-head); color: var(--xl-muted); text-align: center; }\nhtml.to-theme-excel .to-xl-head > span { font-weight: 700; }\nhtml.to-theme-excel .to-xl-grid > .to-xl-num { background: var(--xl-head); color: var(--xl-muted); text-align: center; font-weight: 400; }\nhtml.to-theme-excel .to-list-scroll { counter-reset: xl-row 1; background: var(--xl-bg) repeating-linear-gradient(to bottom, transparent 0 23px, var(--xl-line) 23px 24px); background-attachment: local; }\nhtml.to-theme-excel .to-mail-row.to-xl-grid { height: auto; padding: 0; gap: 0; border: none !important; box-shadow: none !important; background: var(--xl-bg) !important; color: var(--xl-fg); counter-increment: xl-row; }\nhtml.to-theme-excel .to-mail-row .to-xl-num::before { content: counter(xl-row); }\nhtml.to-theme-excel .to-mail-row.to-xl-grid:hover > :not(.to-xl-num) { background: var(--xl-sel); }\nhtml.to-theme-excel .to-mail-row.selected > :not(.to-xl-num), html.to-theme-excel .to-mail-row.cursor > :not(.to-xl-num) { background: var(--xl-sel); }\nhtml.to-theme-excel .to-mail-row.cursor .to-gm-subject, html.to-theme-excel .to-mail-row.selected .to-gm-subject { box-shadow: inset 0 0 0 2px var(--xl-green); }\nhtml.to-theme-excel .to-mail-row.cursor > .to-xl-num, html.to-theme-excel .to-mail-row.selected > .to-xl-num { color: var(--xl-green); font-weight: 700; }\nhtml.to-theme-excel .to-mail-row.to-xl-grid .to-mail-sender, html.to-theme-excel .to-mail-row.to-xl-grid .to-gm-subject { flex: none; margin: 0; padding: 0 6px; font-size: 13px; font-weight: 400; color: var(--xl-fg); }\nhtml.to-theme-excel .to-mail-row.unread .to-gm-subject { font-weight: 700; }\nhtml.to-theme-excel .to-mail-row.total > span { font-weight: 700; }\nhtml.to-theme-excel .to-xl-grid > .to-gm-star { width: auto; padding: 0; border-radius: 0; color: var(--xl-muted); }\nhtml.to-theme-excel .to-list-footer { background: transparent; padding: 8px 50px; }\nhtml.to-theme-excel .to-subpage-banner { background: var(--xl-chrome); color: var(--xl-fg); border-color: var(--xl-line); }\nhtml.to-theme-excel .to-mail-row:not(.to-xl-grid) { height: 24px; min-height: 24px; background: var(--xl-bg) !important; box-shadow: inset 0 -1px 0 var(--xl-line); color: var(--xl-fg); }\nhtml.to-theme-excel .to-mail-row:not(.to-xl-grid) :is(.to-mail-sender, .to-mail-subject) { color: var(--xl-fg); }\n\n/* 註解窗格 */\nhtml.to-theme-excel .to-reading-card, html.to-theme-excel .to-reading-scroll, html.to-theme-excel .to-reading-subject-bar { background: var(--xl-chrome); border-radius: 0; }\nhtml.to-theme-excel .to-reading-subject-bar { padding: 10px 12px; border-bottom: 1px solid var(--xl-line); }\nhtml.to-theme-excel .to-xl-back { display: flex; align-items: center; gap: 6px; width: 100%; margin-bottom: 8px; font-weight: 600; font-size: 14px; color: var(--xl-fg); }\nhtml.to-theme-excel .to-xl-back span { margin-left: auto; font-weight: 400; color: var(--xl-muted); }\nhtml.to-theme-excel .to-reading-subject { font-size: 14px; font-weight: 600; color: var(--xl-fg); }\nhtml.to-theme-excel .to-reading-scroll { padding: 0 10px 12px; }\nhtml.to-theme-excel .to-sender-card, html.to-theme-excel .to-reply-card, html.to-theme-excel .to-reply-card.nested { margin: 10px 0 0; padding: 10px 12px; background: var(--xl-bg); border: 1px solid var(--xl-line); border-radius: 8px; }\nhtml.to-theme-excel .to-reply-card.nested { margin-left: 20px; }\nhtml.to-theme-excel .to-sender-email, html.to-theme-excel .to-recipient-row, html.to-theme-excel #to-outlook-root .to-gm-reply-to { display: none !important; }\nhtml.to-theme-excel .to-sender-name { color: var(--xl-fg); font-weight: 600; }\nhtml.to-theme-excel .to-sender-date, html.to-theme-excel .to-action-pill { color: var(--xl-muted); }\nhtml.to-theme-excel .to-email-body, html.to-theme-excel .to-reply-body { padding-left: 0; color: var(--xl-fg); }\nhtml.to-theme-excel .to-email-text { color: var(--xl-fg); }\nhtml.to-theme-excel .to-email-body a, html.to-theme-excel .to-summary-box a { color: var(--xl-link); }\nhtml.to-theme-excel .to-blocked-banner, html.to-theme-excel .to-summary-box, html.to-theme-excel .to-quoted-card, html.to-theme-excel .to-link-card, html.to-theme-excel .to-media-item, html.to-theme-excel .to-link-card-thumb { background: var(--xl-chrome); border-color: var(--xl-line); color: var(--xl-fg); }\nhtml.to-theme-excel :is(.to-summary-pill, .to-outline-btn, .to-thread-btn, .to-load-more-btn, .to-expand-sub-btn) { background: var(--xl-bg) !important; border: 1px solid var(--xl-line) !important; border-radius: 4px; color: var(--xl-fg) !important; }\nhtml.to-theme-excel .to-tag-pill, html.to-theme-excel .to-author-badge { background: var(--xl-sel); border: none; color: var(--xl-green); }\nhtml.to-theme-excel .to-dropdown-menu, html.to-theme-excel .to-help-dialog { background: var(--xl-bg); border: 1px solid var(--xl-line); color: var(--xl-fg); }\nhtml.to-theme-excel .to-dropdown-item, html.to-theme-excel .to-help-dialog h3 { color: var(--xl-fg); }\n\n/* 快速鍵說明 */\nhtml.to-theme-excel .to-help-dialog.to-xl-help { width: min(760px, 92vw); max-height: 85vh; overflow: auto; padding: 0; border-radius: 8px; }\nhtml.to-theme-excel .to-xl-help h3 { display: flex; justify-content: space-between; margin: 0; padding: 14px 20px; font-size: 14px; border-bottom: 1px solid var(--xl-line); }\nhtml.to-theme-excel .to-xl-help-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 8px 32px; padding: 12px 20px 20px; }\nhtml.to-theme-excel .to-xl-help h4 { margin: 8px 0 4px; font-size: 13px; }\nhtml.to-theme-excel .to-xl-help .to-shortcut-row { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 7px 0; border-bottom: 1px solid var(--xl-line); color: var(--xl-fg); }\nhtml.to-theme-excel .to-xl-help .to-kbd { display: inline-block; min-width: 14px; padding: 2px 6px; text-align: center; font: 12px ui-monospace, Menlo, monospace; background: var(--xl-head); border: 1px solid var(--xl-line); border-radius: 4px; color: var(--xl-fg); }\nhtml.to-theme-excel .to-search-input::placeholder { color: var(--xl-muted); }\nhtml.to-theme-excel .to-xl-sheets .to-xl-auto { margin-left: auto; color: var(--xl-muted); }\nhtml.to-theme-excel .to-xl-sheets .to-xl-ready { margin-left: 0; }\n";
  if (typeof GM_addStyle === 'function') {
    GM_addStyle(css + excelCss);
  } else {
    const style = document.createElement('style');
    style.textContent = css + excelCss;
    document.documentElement.appendChild(style);
  }

  // 第一次安裝時先寫入快取，避免開頭閃一下深色畫面
  try {
    if (!localStorage.getItem('to-excel-boot')) {
      localStorage.setItem('to-excel-boot', JSON.stringify({
        enabled: true, disguiseTab: true, theme: 'gmail',
        tabTitle: DEFAULTS.accountEmail + '.xlsx - Excel'
      }));
    }
  } catch (_) {}

// Runs at document_start, before Threads paints anything.
// Synchronously marks <html> so outlook.css can cover the page immediately,
// instead of waiting for document_idle + async chrome.storage.
(() => {
  'use strict';

  const BOOT_KEY = 'to-excel-boot';
  const root = document.documentElement;

  let cache = { enabled: true, disguiseTab: true, tabTitle: 'Excel' };
  try {
    const raw = localStorage.getItem(BOOT_KEY);
    if (raw) cache = { ...cache, ...JSON.parse(raw) };
  } catch (_) {}

  if (!cache.enabled) return;

  root.classList.add('to-outlook-boot');
  root.classList.add('to-theme-gmail', 'to-theme-excel');

  // Keep the tab title disguised from the very first frame until content.js takes over.
  if (cache.disguiseTab) {
    const title = cache.tabTitle || 'Excel';
    const enforce = () => {
      if (document.title !== title) document.title = title;
    };
    const mo = new MutationObserver(() => {
      if (!root.classList.contains('to-outlook-boot')) {
        mo.disconnect();
        return;
      }
      enforce();
    });
    mo.observe(root, { childList: true, subtree: true, characterData: true });
    enforce();
  }

  // Failsafe: if content.js never activates (error / extension reloaded),
  // don't leave the user staring at a blank overlay forever.
  setTimeout(() => {
    if (!root.classList.contains('to-outlook-active')) {
      root.classList.remove('to-outlook-boot', 'to-theme-gmail', 'to-theme-excel');
    }
  }, 10000);
})();

;
  const start = () => {
(() => {
  'use strict';

  const now = Date.now();
  const HOUR = 3600 * 1000;
  const DAY = 24 * HOUR;

  window.TO_FAKE_EMAILS = [
    {
      id: 'boss-1',
      isBossMock: true,
      author: '專案管理系統 PM-Desk',
      email: 'pm-notify@northwind-corp.example',
      avatarLetter: 'P',
      avatarColor: '#1b4d7a',
      subject: '【週報提醒】Q4 客戶服務入口改版進度追蹤（第 49 週）',
      preview: '請各模組負責人於今日 17:00 前更新本週里程碑完成率與下週待辦事項...',
      timestamp: now - 2 * HOUR,
      timeLabel: '上午 09:15',
      fullTimeLabel: '週五 2026/12/11 上午 09:15',
      bucket: '今天',
      unread: true,
      blockedBanner: false,
      bodyHtml: `
        <div class="to-mock-card">
          <div class="to-mock-kicker">專案進度自動通知</div>
          <h3 class="to-mock-heading">Q4 客戶服務入口改版 — 第 49 週進度彙整</h3>
          <p>各位專案成員您好，</p>
          <p>提醒您於今日下午 <strong>17:00</strong> 前至專案看板更新本週工作進度，以便系統於週五晚間自動彙整週報寄送給主管檢閱。</p>
          <div class="to-mock-box">
            <div><strong>專案代號：</strong>NW-2026-Q4-PORTAL</div>
            <div><strong>目前整體完成度：</strong>78%（符合原訂排程）</div>
            <div><strong>下個里程碑：</strong>UAT 整合測試驗收（2026/12/18）</div>
            <div><strong>待確認項目：</strong>報表匯出欄位規格與權限矩陣</div>
          </div>
          <p>若有跨組相依阻礙或時程調整需求，請直接於看板留言標註 PM 協助協調。</p>
          <p class="to-mock-sign">此郵件由內部專案追蹤系統自動發送。<br>專案管理辦公室 (PMO)</p>
        </div>
      `
    },
    {
      id: 'boss-2',
      isBossMock: true,
      author: '雲端維運監控中心 CloudOps',
      email: 'ops-report@northwind-corp.example',
      avatarLetter: 'C',
      avatarColor: '#174e74',
      subject: '[系統通報] 夜間批次報表排程效能最佳化完成報告（回應時間降低 42%）',
      preview: '已完成主資料庫查詢索引重建與快取分層調整，晨間尖峰 CPU 負載穩定維持在 35% 以下...',
      timestamp: now - 20 * HOUR,
      timeLabel: '週四 下午 03:40',
      fullTimeLabel: '週四 2026/12/10 下午 03:40',
      bucket: '昨天',
      unread: true,
      blockedBanner: true,
      bodyHtml: `
        <div class="to-mock-card">
          <div class="to-mock-kicker">基礎設施維運報告 · CloudOps</div>
          <h3 class="to-mock-heading">夜間批次作業與資料庫查詢最佳化結果</h3>
          <p><strong>變更單號：CHG-2026-88412 &nbsp;|&nbsp; 執行狀態：已完成驗證</strong></p>
          <p>維運團隊已於昨日離峰時段完成核心報表叢集之複合索引重建，並將每日對帳批次拆分至獨立唯讀節點執行。</p>
          <div class="to-mock-box">
            <div><strong>觀測指標對比：</strong></div>
            <ul style="margin:6px 0 0 18px; padding:0; line-height:1.8;">
              <li>每日銷售彙總報表產出時間：<strong>48 分鐘 → 19 分鐘</strong></li>
              <li>資料庫 P95 查詢延遲：<strong>310 ms → 178 ms</strong></li>
              <li>上午 09:00 登入尖峰 CPU 使用率：<strong>穩定低於 35%</strong></li>
            </ul>
          </div>
          <p>目前所有服務健康檢查均為正常（HTTP 200），後續將持續觀察 72 小時並納入月度容量規劃報告。</p>
          <p class="to-mock-sign">雲端平台與基礎架構維運組 敬上</p>
        </div>
      `
    },
    {
      id: 'boss-3',
      isBossMock: true,
      author: '財務行政服務台 Finance Desk',
      email: 'finance-desk@northwind-corp.example',
      avatarLetter: 'F',
      avatarColor: '#1c5d58',
      subject: '【行政提醒】12 月份差旅費用與專案採購請款單關帳時程通知',
      preview: '配合年度結算作業，本月各項費用報支單請於 12/22 (週二) 中午 12:00 前送出主管簽核...',
      timestamp: now - 2 * DAY,
      timeLabel: '週三 下午 02:18',
      fullTimeLabel: '週三 2026/12/09 下午 02:18',
      bucket: '本週',
      unread: false,
      blockedBanner: false,
      bodyHtml: `
        <div class="to-mock-card">
          <div class="to-mock-kicker">財務處年度結算公告</div>
          <h3 class="to-mock-heading">12 月份費用報支與請款作業截止日</h3>
          <p>各位同仁好，</p>
          <p>因應 2026 年度財務結帳作業，敬請有差旅交通費、業務交際費或專案零星採購需報銷之同仁留意以下時間點：</p>
          <div class="to-mock-box">
            <div><strong>線上送單截止：</strong>2026/12/22（週二）12:00</div>
            <div><strong>紙本憑證繳交：</strong>2026/12/23（週三）17:00 前送至 6 樓財務櫃台</div>
            <div><strong>預計撥款日期：</strong>2026/12/30（週三）</div>
          </div>
          <p>逾期提交之單據將自動順延至 2027 年 1 月份帳期處理，感謝您的配合。</p>
        </div>
      `
    },
    {
      id: 'boss-4',
      isBossMock: true,
      author: '內部知識庫 Wiki Digest',
      email: 'wiki-digest@northwind-corp.example',
      avatarLetter: 'W',
      avatarColor: '#5c3c6b',
      subject: '本週技術文件更新摘要：API 介面規格書 v2.4 與測試環境部署手冊',
      preview: '您追蹤的 3 份文件有最新修訂：新增 Webhook 簽章驗證範例、修正分頁參數說明...',
      timestamp: now - 3 * DAY,
      timeLabel: '週二 上午 10:50',
      fullTimeLabel: '週二 2026/12/08 上午 10:50',
      bucket: '本週',
      unread: false,
      blockedBanner: true,
      bodyHtml: `
        <div class="to-mock-card">
          <div class="to-mock-kicker">Confluence / 內部知識庫每週摘要</div>
          <h3 class="to-mock-heading">近期修訂文件清單</h3>
          <p>以下為您訂閱空間中近 7 日內更新之重點文件：</p>
          <div class="to-mock-box">
            <div>1. <strong>外部合作夥伴 API 規格書 v2.4</strong> — 補齊 Webhook HMAC-SHA256 驗簽範例</div>
            <div>2. <strong>Staging 測試環境快速部署指南</strong> — 更新容器映像檔標籤與環境變數清單</div>
            <div>3. <strong>客服工單 SLA 分級處理流程</strong> — 調整 P2 事件升級通知門檻</div>
          </div>
          <p>若對文件內容有疑問，歡迎於頁面下方留言區直接標記維護者討論。</p>
        </div>
      `
    },
    {
      id: 'boss-5',
      isBossMock: true,
      author: '人力資源部 HR Portal',
      email: 'hr-learning@northwind-corp.example',
      avatarLetter: 'H',
      avatarColor: '#2c5b8c',
      subject: '【教育訓練】跨部門協作與專案風險管理實務工作坊 — 開放報名',
      preview: '本場線上講座將於下週三 14:00 舉行，全程參與可認列年度學習時數 2 小時...',
      timestamp: now - 4 * DAY,
      timeLabel: '週一 下午 04:05',
      fullTimeLabel: '週一 2026/12/07 下午 04:05',
      bucket: '本週',
      unread: false,
      blockedBanner: false,
      bodyHtml: `
        <div class="to-mock-card">
          <div class="to-mock-kicker">企業學習發展中心</div>
          <h3 class="to-mock-heading">跨部門協作與專案風險管理實務工作坊</h3>
          <p>各位同仁您好，</p>
          <p>12 月份內部職能分享講座現已開放報名，將由資深顧問透過實際案例解析需求變更控管與利害關係人溝通技巧。</p>
          <div class="to-mock-box">
            <div><strong>時間：</strong>2026/12/16（週三）14:00 ~ 16:00</div>
            <div><strong>形式：</strong>線上直播會議（報名成功後自動寄發會議連結）</div>
            <div><strong>學習時數：</strong>2 小時</div>
          </div>
          <p class="to-mock-sign">人力資源部 人才發展組</p>
        </div>
      `
    }
  ];

  window.TO_FAKE_CALENDAR = [
    { time: '09:30 - 10:00', title: '每日站立會議 (Daily Standup)', location: '線上會議室 A', color: '#0f6cbd' },
    { time: '10:30 - 11:30', title: 'Q4 客戶服務入口改版進度同步', location: '會議室 502 / 線上同步', color: '#498205' },
    { time: '14:00 - 15:00', title: '報表系統效能檢討與容量規劃', location: '線上會議室 B', color: '#c4314b' },
    { time: '16:00 - 16:30', title: '跨部門需求確認與測試排程對齊', location: '會議室 301', color: '#8764b8' }
  ];
})();

;
(() => {
  'use strict';

  const WEEKDAYS_ZH = ['週日', '週一', '週二', '週三', '週四', '週五', '週六'];
  const AVATAR_COLORS = [
    '#1b4d7a', '#2b579a', '#1c5d58', '#5c3c6b',
    '#7a3b2e', '#365838', '#4a4e69', '#1e6091'
  ];

  const liveNodeMap = new Map();
  const expandRepliesBtnMap = new Map();

  function hashColor(str) {
    let h = 0;
    for (let i = 0; i < str.length; i++) {
      h = ((h << 5) - h + str.charCodeAt(i)) | 0;
    }
    return AVATAR_COLORS[Math.abs(h) % AVATAR_COLORS.length];
  }

  function formatTimeParts(date) {
    if (!date || Number.isNaN(date.getTime())) {
      return {
        bucket: '今天',
        timeLabel: '剛剛',
        fullTimeLabel: '今天'
      };
    }

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfYesterday = new Date(startOfToday.getTime() - 86400000);
    const startOfWeek = new Date(startOfToday.getTime() - 6 * 86400000);

    const hours = date.getHours();
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const period = hours < 12 ? '上午' : '下午';
    const hour12 = String(hours % 12 || 12).padStart(2, '0');
    const hm = `${period} ${hour12}:${minutes}`;
    const wd = WEEKDAYS_ZH[date.getDay()];
    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const dd = String(date.getDate()).padStart(2, '0');

    let bucket = '更早';
    let timeLabel = `${yyyy}/${mm}/${dd}`;

    if (date >= startOfToday) {
      bucket = '今天';
      timeLabel = hm;
    } else if (date >= startOfYesterday) {
      bucket = '昨天';
      timeLabel = `${wd} ${hm}`;
    } else if (date >= startOfWeek) {
      bucket = '本週';
      timeLabel = `${wd} ${hm}`;
    }

    return {
      bucket,
      timeLabel,
      fullTimeLabel: `${wd} ${yyyy}/${mm}/${dd} ${hm}`
    };
  }

  function isOwnedBy(node, container) {
    return node.closest('[data-pressable-container="true"]') === container;
  }

  function getSvgActionLabel(btn) {
    const aria = btn.getAttribute('aria-label');
    if (aria) return aria.trim();
    const svg = btn.querySelector('svg');
    if (!svg) return '';
    return (
      svg.getAttribute('aria-label') ||
      svg.querySelector('title')?.textContent ||
      ''
    ).trim();
  }

  function getButtonNumericText(btn) {
    // Collect text excluding <svg> (so <svg><title>讚</title></svg> never leaks into counts)
    const parts = [];
    const walker = document.createTreeWalker(btn, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (node.parentElement?.closest('svg')) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    let n;
    while ((n = walker.nextNode())) {
      const t = n.nodeValue.trim();
      if (t) parts.push(t);
    }
    const joined = parts.join(' ').trim();
    const match = joined.match(/[\d,.]+\s*[KkMm萬千]?/);
    return match ? match[0].replace(/\s+/g, '') : '';
  }

  function extractActions(container) {
    const result = {
      likeCount: '',
      replyCount: '',
      repostCount: '',
      shareCount: '',
      isLiked: false,
      likeBtn: null,
      replyBtn: null,
      repostBtn: null
    };

    const buttons = Array.from(container.querySelectorAll('[role="button"], button'))
      .filter((b) => isOwnedBy(b, container));

    for (const btn of buttons) {
      const label = getSvgActionLabel(btn);
      if (!label) continue;
      const countText = getButtonNumericText(btn);

      if (/^(Like|Unlike|讚|取消讚|喜歡|收回讚)/i.test(label)) {
        result.likeBtn = btn;
        result.likeCount = countText;
        const svg = btn.querySelector('svg');
        const fill = svg ? getComputedStyle(svg).color : '';
        result.isLiked =
          /^(Unlike|取消讚|收回讚)/i.test(label) ||
          /255,\s*(0|48),\s*(52|64)/.test(fill);
      } else if (/^(Comment|Reply|留言|回覆)/i.test(label)) {
        result.replyBtn = btn;
        result.replyCount = countText;
      } else if (/^(Repost|Remove repost|轉發|移除轉發)/i.test(label)) {
        result.repostBtn = btn;
        result.repostCount = countText;
      } else if (/^(Share|分享)/i.test(label)) {
        result.shareCount = countText;
      }
    }

    return result;
  }

  function rectsOverlapMostly(a, b) {
    if (!a || !b || a.width === 0 || a.height === 0 || b.width === 0 || b.height === 0) return false;
    const xOverlap = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
    const yOverlap = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
    const overlapArea = xOverlap * yOverlap;
    const minArea = Math.min(a.width * a.height, b.width * b.height);
    return minArea > 0 && overlapArea / minArea > 0.65;
  }

  function extractMedia(container, authorAvatarSrc) {
    const videos = [];
    const images = [];
    const seenSrc = new Set();
    const videoThumbSrcs = new Set();
    const videoRects = [];

    const videoEls = Array.from(container.querySelectorAll('video'))
      .filter((v) => isOwnedBy(v, container));

    for (const v of videoEls) {
      const src = v.currentSrc || v.src || v.querySelector('source')?.src || '';
      const vRect = v.getBoundingClientRect();
      if (vRect.width > 20 && vRect.height > 20) videoRects.push(vRect);

      let poster = v.poster || '';
      const wrapper = v.closest('[role="button"]') || v.parentElement?.parentElement || v.parentElement;
      if (wrapper && container.contains(wrapper)) {
        wrapper.querySelectorAll('img').forEach((im) => {
          if (im.src) {
            videoThumbSrcs.add(im.src);
            if (!poster) poster = im.src;
          }
        });
      }
      if (src || poster) {
        videos.push({ src, poster });
      }
    }

    const imgEls = Array.from(container.querySelectorAll('img'))
      .filter((img) => isOwnedBy(img, container));

    for (const img of imgEls) {
      const src = img.src || '';
      if (!src || seenSrc.has(src) || videoThumbSrcs.has(src)) continue;
      if (authorAvatarSrc && src === authorAvatarSrc) continue;

      const alt = (img.alt || '').toLowerCase();
      if (
        alt.includes('profile picture') ||
        alt.includes('大頭貼') ||
        alt.includes('頭像')
      ) {
        continue;
      }

      const parentLink = img.closest('a');
      if (parentLink) {
        const href = parentLink.getAttribute('href') || '';
        if (/^\/@[^/]+\/?$/.test(href)) continue;
        if (href.startsWith('https://l.threads.com/') || href.startsWith('http')) {
          continue;
        }
      }

      // Skip video poster thumbnails that visually overlap a <video> element
      if (videoRects.length > 0) {
        const iRect = img.getBoundingClientRect();
        if (videoRects.some((vr) => rectsOverlapMostly(iRect, vr))) continue;
      }

      const w = img.naturalWidth || img.width || 0;
      const h = img.naturalHeight || img.height || 0;
      if ((w > 0 && w < 44) && (h > 0 && h < 44)) continue;

      seenSrc.add(src);
      images.push({ src, alt: img.alt || '' });
    }

    return { images, videos };
  }

  function extractLinkCards(container) {
    const cards = [];
    const seen = new Set();
    const links = Array.from(container.querySelectorAll('a[href]'))
      .filter((a) => isOwnedBy(a, container));

    for (const a of links) {
      const href = a.getAttribute('href') || '';
      if (!href.startsWith('http://') && !href.startsWith('https://')) continue;
      if (href.includes('threads.com/@') || href.includes('threads.net/@')) continue;

      const imgEl = a.querySelector('img');
      let thumb = imgEl?.src || '';
      if (!thumb) {
        const bgNode = Array.from(a.querySelectorAll('[style*="background-image"]'))[0];
        const m = bgNode?.style?.backgroundImage?.match(/url\(["']?([^"')]+)["']?\)/);
        if (m) thumb = m[1];
      }

      const hasPreviewImg = Boolean(thumb);
      const text = (a.innerText || '').trim();
      const lines = text.split('\n').map((s) => s.trim()).filter(Boolean);
      const isCardLike = hasPreviewImg || lines.length >= 2;
      if (!isCardLike) continue;

      let displayUrl = href;
      try {
        const u = new URL(href);
        if (u.hostname === 'l.threads.com' && u.searchParams.get('u')) {
          displayUrl = u.searchParams.get('u');
        }
      } catch (_) {
        // Keep original href
      }

      if (seen.has(displayUrl)) continue;
      seen.add(displayUrl);

      let fallbackDomain = displayUrl;
      try {
        fallbackDomain = new URL(displayUrl).hostname.replace(/^www\./, '');
      } catch (_) {
        // Keep displayUrl
      }

      const firstLooksDomain = lines[0] && /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(lines[0]);
      const domain = firstLooksDomain ? lines[0] : fallbackDomain;
      const contentLines = firstLooksDomain ? lines.slice(1) : lines;
      const title = contentLines[0] || displayUrl;
      const subtitle = contentLines.slice(1).join(' · ');

      cards.push({
        url: displayUrl,
        domain,
        title,
        subtitle,
        thumb
      });
    }

    return cards;
  }

  const BLOCK_TAGS = new Set(['DIV', 'P', 'BR', 'LI', 'SECTION', 'ARTICLE', 'BLOCKQUOTE', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6']);

  function extractStructuredText(root) {
    let out = '';
    function walk(node) {
      if (node.nodeType === Node.TEXT_NODE) {
        out += node.nodeValue || '';
        return;
      }
      if (node.nodeType !== Node.ELEMENT_NODE) return;
      const tag = node.tagName;
      if (tag === 'SVG' || tag === 'STYLE' || tag === 'SCRIPT') return;
      if (tag === 'BR') {
        out += '\n';
        return;
      }
      const isBlock = BLOCK_TAGS.has(tag);
      if (isBlock && out && !out.endsWith('\n')) out += '\n';
      for (const child of node.childNodes) {
        walk(child);
      }
      if (isBlock && out && !out.endsWith('\n')) out += '\n';
    }
    walk(root);
    return out;
  }

  function extractBodyText(container, author, topicTag, actionButtons) {
    const clone = container.cloneNode(true);

    // 圖示＋數字的互動按鈕（讚 213、回覆 35…）要在移除 SVG 之前辨認
    clone.querySelectorAll('[role="button"], button').forEach((btn) => {
      const svg = btn.querySelector('svg');
      if (!svg) return;
      // 圖示的 <title>（讚、留言…）也在 textContent 裡，先扣掉再判斷
      const text = (btn.textContent || '').replace(svg.textContent || '', '').trim();
      if (/^[\d,.\s]*[KkMm萬千]?$/.test(text)) btn.remove();
    });

    // Strip nested quoted posts & all SVGs (removes <title>儲存</title>, <title>讚</title>, etc.)
    clone.querySelectorAll('[data-pressable-container="true"], svg').forEach((n) => n.remove());

    // Strip videos & media players
    clone.querySelectorAll('video, [aria-label="Video player"], [aria-label="影片播放器"]').forEach((n) => n.remove());

    // Strip header links (author profile, timestamp, topic tag) & external link preview cards
    clone.querySelectorAll('a').forEach((a) => {
      if (a.querySelector('img')) {
        a.remove();
        return;
      }
      const href = a.getAttribute('href') || '';
      if (a.querySelector('time')) {
        a.remove();
        return;
      }
      if (href.includes('tag_id=') || href.includes('serp_type=tags')) {
        a.remove();
        return;
      }
      if (/^\/@[^/]+\/?$/.test(href)) {
        const txt = (a.textContent || '').trim();
        if (!txt || txt === author || txt === `@${author}`) {
          a.remove();
        }
      }
    });

    // Strip action buttons, bookmark/save, More, Translate, carousel pills
    clone.querySelectorAll('[role="button"], button').forEach((btn) => {
      const text = (btn.textContent || '').trim();
      const aria = (btn.getAttribute('aria-label') || '').trim();
      if (
        /^(Like|Unlike|Comment|Reply|Repost|Remove repost|Share|Save|Unsave|Bookmark|More|Audio|Mute|Unmute|讚|取消讚|留言|回覆|轉發|分享|儲存|已儲存|取消儲存|收藏|更多|翻譯|Translate|See translation|See original|查看翻譯|顯示原文|顯示更多|See more)/i.test(aria) ||
        /^(Translate|翻譯|查看翻譯|顯示原文|儲存|已儲存|取消儲存|收藏|讚|留言|回覆|轉發|分享|更多|Audio is muted|已靜音|Follow|追蹤|Following|追蹤中|AI\s*內容|AI\s*info|\d+\s*\/\s*\d+)$/i.test(text)
      ) {
        btn.remove();
      }
    });

    // Extract text preserving real block line breaks even on detached clone
    const rawText = extractStructuredText(clone).replace(/\u00A0/g, ' ');
    let lines = rawText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    const skipFirstSet = new Set([
      author,
      `@${author}`,
      topicTag,
      '·',
      '•',
      'Author',
      '作者',
      'Verified',
      '已驗證',
      'Pinned',
      '已置頂',
      'Follow',
      '追蹤'
    ].filter(Boolean));

    while (lines.length > 0 && skipFirstSet.has(lines[0])) {
      lines.shift();
    }

    if (lines.length > 0 && /^\d+[smhdw]$|^剛剛$|^\d+\s*(秒|分鐘|小時|天|週)/.test(lines[0])) {
      lines.shift();
    }
    while (lines.length > 0 && skipFirstSet.has(lines[0])) {
      lines.shift();
    }

    // Filter out standalone noise lines (carousel counters, AI badge, bookmark label, trailing action counts)
    const trailingCounts = new Set(
      [actionButtons.likeCount, actionButtons.replyCount, actionButtons.repostCount, actionButtons.shareCount].filter(Boolean)
    );
    lines = lines.filter((line) => !/^(儲存|已儲存|AI\s*內容|AI\s*info|\d+\s*\/\s*\d+|Translate|查看翻譯|翻譯)$/i.test(line));
    // 貼文頁尾端的介面文字：回覆輸入框、查看動態、排序選單，以及它們上方的按鈕數字
    const PAGE_UI_RE = /^(熱門|Top|查看動態|View activity|(回覆|Reply to)\s*@?[\w.]+\s*(…|\.{3})+)$/i;
    let sawPageUi = false;
    while (lines.length > 0) {
      const last = lines[lines.length - 1];
      if (PAGE_UI_RE.test(last)) sawPageUi = true;
      else if (!trailingCounts.has(last) && !(sawPageUi && /^[\d,.]+\s*[KkMm萬千]?$/.test(last))) break;
      lines.pop();
    }

    lines = lines
      .map((line) => line.replace(/\s*(Translate|查看翻譯|翻譯|儲存|AI\s*內容)$/i, '').trim())
      .filter(Boolean);

    // 串文編號（1/2、2/2）可能被拆成多行，分母也可能已被當成按鈕數字刪掉
    return lines.join('\n')
      .replace(/(^|\n)\d{1,2}\n?\/(\n?\d{1,2})?$/, '')
      .trim();
  }

  function parsePostContainer(container, isNested = false) {
    const ownedLinks = Array.from(container.querySelectorAll('a[href]'))
      .filter((a) => isOwnedBy(a, container));

    const timeLink = ownedLinks.find((a) => a.querySelector('time'));
    const timeEl = timeLink?.querySelector('time') ||
      Array.from(container.querySelectorAll('time')).find((t) => isOwnedBy(t, container));

    const postHref = timeLink?.getAttribute('href') || '';
    const postMatch = postHref.match(/\/@([^/]+)\/post\/([A-Za-z0-9_-]+)/);

    const authorLink = ownedLinks.find((a) => {
      const h = a.getAttribute('href') || '';
      return /^\/@[^/]+\/?$/.test(h);
    });

    const author =
      postMatch?.[1] ||
      (authorLink?.getAttribute('href') || '').replace(/^\/@/, '').replace(/\/$/, '') ||
      'unknown';

    if (author === 'unknown' && !postMatch) return null;

    const postId = postMatch?.[2] || `post-${author}-${(container.innerText || '').slice(0, 32).replace(/\W+/g, '')}`;
    const baseOrigin = /^https?:$/i.test(location.protocol)
      ? location.origin
      : 'https://www.threads.com';
    const fullUrl = postHref
      ? new URL(postHref, baseOrigin).href
      : `${baseOrigin}/@${author}`;

    const avatarImg = ownedLinks
      .filter((a) => /^\/@[^/]+\/?$/.test(a.getAttribute('href') || ''))
      .map((a) => a.querySelector('img'))
      .find(Boolean);
    const authorAvatarSrc = avatarImg?.src || '';

    const topicLink = ownedLinks.find((a) => {
      const h = a.getAttribute('href') || '';
      return h.includes('tag_id=') || h.includes('serp_type=tags');
    });
    const topicTag = (topicLink?.innerText || '').trim();

    const dtAttr = timeEl?.getAttribute('datetime');
    const dateObj = dtAttr ? new Date(dtAttr) : null;
    const { bucket, timeLabel, fullTimeLabel } = formatTimeParts(dateObj);
    const rawRelTime = (timeEl?.innerText || '').trim();

    const rawTextHead = (container.innerText || '').split('\n').slice(0, 6).map((s) => s.trim());
    const isAuthorBadge = rawTextHead.some((line) => /^(Author|作者)$/i.test(line));

    const actions = extractActions(container);
    const media = extractMedia(container, authorAvatarSrc);
    const linkCards = extractLinkCards(container);
    const bodyText = extractBodyText(container, author, topicTag, actions);

    // Parse nested quoted post if present
    let quotedPost = null;
    if (!isNested) {
      const nestedContainer = container.querySelector('[data-pressable-container="true"]');
      if (nestedContainer) {
        quotedPost = parsePostContainer(nestedContainer, true);
      }
    }

    // Build Outlook-style subject & preview
    const textLines = bodyText.split('\n').map((s) => s.trim()).filter(Boolean);
    let subjectBase = textLines[0] || '';
    if (!subjectBase && topicTag) subjectBase = `${topicTag} 討論通知`;
    if (!subjectBase && media.videos.length > 0) subjectBase = `傳送了 ${media.videos.length} 段影片附件`;
    if (!subjectBase && media.images.length > 0) subjectBase = `傳送了 ${media.images.length} 張圖片附件`;
    if (!subjectBase && quotedPost) subjectBase = `轉寄：${quotedPost.author} 的訊息`;
    if (!subjectBase) subjectBase = `來自 ${author} 的新訊息`;

    const cleanSubject = subjectBase.length > 68 ? `${subjectBase.slice(0, 68)}…` : subjectBase;
    const previewText =
      textLines.slice(1).join(' ') ||
      bodyText ||
      (quotedPost ? `Re: ${quotedPost.author}: ${quotedPost.bodyText}` : '') ||
      (media.images.length || media.videos.length ? '（此郵件包含多媒體附件）' : '點擊以檢視完整內容');

    if (!isNested) {
      liveNodeMap.set(postId, container);
    }

    return {
      id: postId,
      author,
      email: `${author}@threads.mail`,
      avatarLetter: (author[0] || 'U').toUpperCase(),
      avatarColor: hashColor(author),
      avatarUrl: authorAvatarSrc,
      topicTag,
      url: fullUrl,
      postHref,
      timestamp: dateObj ? dateObj.getTime() : Date.now(),
      rawRelTime,
      bucket,
      timeLabel: dateObj ? timeLabel : (rawRelTime || '剛剛'),
      fullTimeLabel: dateObj ? fullTimeLabel : (rawRelTime || '今天'),
      subjectBase: cleanSubject,
      preview: previewText.slice(0, 120),
      bodyText,
      images: media.images,
      videos: media.videos,
      linkCards,
      quotedPost,
      likeCount: actions.likeCount,
      replyCount: actions.replyCount,
      repostCount: actions.repostCount,
      shareCount: actions.shareCount,
      isLiked: actions.isLiked,
      hasMedia: media.images.length > 0 || media.videos.length > 0,
      hasReplyCountNum: parseCompactNumber(actions.replyCount),
      likeCountNum: parseCompactNumber(actions.likeCount),
      isAuthor: isAuthorBadge,
      replyDepth: 0,
      parentAuthor: '',
      hasExpandReplies: false,
      expandRepliesLabel: ''
    };
  }

  function parseCompactNumber(str) {
    if (!str) return 0;
    const clean = str.replace(/,/g, '').trim();
    const m = clean.match(/^([\d.]+)\s*([KkMm萬千]?)$/);
    if (!m) return parseInt(clean, 10) || 0;
    const num = parseFloat(m[1]);
    const unit = m[2].toUpperCase();
    if (unit === 'K' || unit === '千') return Math.round(num * 1000);
    if (unit === '萬') return Math.round(num * 10000);
    if (unit === 'M') return Math.round(num * 1000000);
    return Math.round(num);
  }

  function isVisibleInActiveScreen(el) {
    if (!el || !document.contains(el)) return false;
    if (el.closest('[hidden]')) return false;
    // Inactive Meta Comet views are hidden with [hidden]/display:none so offsetParent is null and rect is 0x0
    if (el.offsetParent === null && getComputedStyle(el).position !== 'fixed') return false;
    const rect = el.getBoundingClientRect();
    return rect.width >= 100 && rect.height >= 20;
  }

  function getTopLevelContainers() {
    const all = Array.from(document.querySelectorAll('[data-pressable-container="true"]'));
    return all.filter((el) => {
      if (el.closest('#to-outlook-root')) return false;
      if (!isVisibleInActiveScreen(el)) return false;
      const parent = el.parentElement?.closest('[data-pressable-container="true"]');
      return !parent;
    });
  }

  function getPostDetailIdFromUrl() {
    const m = location.pathname.match(/\/@[^/]+\/post\/([A-Za-z0-9_-]+)/);
    return m ? m[1] : null;
  }

  const EXPAND_REPLY_RE = /^(顯示回覆|顯示更多回覆|查看回覆|顯示\s*\d+\s*則回覆|查看其他.*回覆|View replies|View more replies|Show replies|View \d+ more repl|Show \d+ more repl)/i;

  function findExpandRepliesButton(scopeEl, excludedContainers) {
    if (!scopeEl) return null;
    const candidates = Array.from(scopeEl.querySelectorAll('a, button, [role="button"]'));
    for (const el of candidates) {
      if (el.closest('#to-outlook-root')) continue;
      if (excludedContainers.some((c) => c.contains(el))) continue;
      const txt = (el.innerText || el.textContent || '').trim().replace(/\s+/g, ' ');
      if (txt && txt.length <= 40 && EXPAND_REPLY_RE.test(txt)) {
        return { el, label: txt };
      }
    }
    return null;
  }

  function findReplyClusterAnchor(container, mainContainer) {
    // Walk up 1..3 levels to find the thread-group wrapper (excludes ancestors containing mainPost or >= 8 replies)
    let cur = container.parentElement;
    let best = container.parentElement;
    for (let depth = 0; depth < 3 && cur && cur !== document.body; depth++) {
      if (mainContainer && cur.contains(mainContainer)) break;
      const topInside = Array.from(cur.querySelectorAll('[data-pressable-container="true"]'))
        .filter((n) => !n.parentElement?.closest('[data-pressable-container="true"]'));
      if (topInside.length >= 1 && topInside.length <= 6) {
        best = cur;
      } else {
        break;
      }
      cur = cur.parentElement;
    }
    return best;
  }

  // ================= RIGHT SIDEBAR (最新趨勢話題 / 追蹤建議) =================
  const SIDEBAR_HEADINGS = {
    trending: /^(最新趨勢話題|趨勢話題|熱門話題|Trending( now| topics)?)$/i,
    suggested: /^(追蹤建議|推薦追蹤|Suggested for you|Suggestions for you|Follow suggestions|Who to follow)$/i
  };
  const TOPIC_COUNT_RE = /^[\d,.]+\s*(萬|千|K|M)?\s*(則貼文|篇貼文|posts?)$/i;
  const FOLLOW_BTN_RE = /^(追蹤|Follow|追蹤中|Following|已追蹤|已要求|Requested)$/i;
  const FOLLOWING_RE = /^(追蹤中|Following|已追蹤|已要求|Requested)$/i;
  const FOLLOWERS_RE = /(位粉絲|粉絲|followers?)$/i;
  const sidebarNodeMap = new Map(); // id -> { openEl, followEl }

  function textLinesOf(el) {
    return (el.innerText || '').split('\n').map((s) => s.trim()).filter(Boolean);
  }

  // Locate each sidebar section by its heading, then widen to the largest
  // ancestor that still lives in the right column and doesn't swallow the
  // other section or the main feed.
  function findSidebarSections() {
    const headings = {};
    const candidates = document.querySelectorAll('h1, h2, h3, [role="heading"], span');
    for (const el of candidates) {
      if (el.childElementCount > 1) continue;
      const txt = (el.textContent || '').trim();
      if (!txt || txt.length > 24) continue;
      for (const [kind, re] of Object.entries(SIDEBAR_HEADINGS)) {
        if (headings[kind] || !re.test(txt)) continue;
        if (el.closest('#to-outlook-root') || el.closest('[hidden]')) continue;
        // Short headings are < 100px wide, so isVisibleInActiveScreen() would reject them.
        const r = el.getBoundingClientRect();
        if (el.offsetParent === null || r.width === 0 || r.height === 0) continue;
        headings[kind] = el;
      }
      if (headings.trending && headings.suggested) break;
    }

    const sections = {};
    for (const [kind, heading] of Object.entries(headings)) {
      const other = Object.entries(headings).find(([k]) => k !== kind)?.[1] || null;
      const hRect = heading.getBoundingClientRect();
      let best = heading.parentElement;
      let cur = heading.parentElement;
      while (cur && cur !== document.body) {
        if (other && cur.contains(other)) break;
        const r = cur.getBoundingClientRect();
        if (r.left < hRect.left - 48 || r.width > 520) break;
        best = cur;
        cur = cur.parentElement;
      }
      if (best) sections[kind] = best;
    }
    return sections;
  }

  function parseTrendingSection(root) {
    const countLeaves = Array.from(root.querySelectorAll('span, div')).filter(
      (el) => el.childElementCount === 0 && TOPIC_COUNT_RE.test((el.textContent || '').trim())
    );
    const items = [];
    const seen = new Set();
    for (const leaf of countLeaves) {
      let item = leaf;
      while (
        item.parentElement &&
        item.parentElement !== root &&
        countLeaves.filter((c) => item.parentElement.contains(c)).length === 1
      ) {
        item = item.parentElement;
      }
      const lines = textLinesOf(item);
      const countLine = lines.find((l) => TOPIC_COUNT_RE.test(l)) || '';
      const title = lines.find((l) => l !== countLine) || '';
      if (!title) continue;
      const id = `tr:${title}`;
      if (seen.has(id)) continue;
      seen.add(id);
      const summary = lines.filter((l) => l !== title && l !== countLine).join(' ');
      const openEl = item.closest('a[href], [role="link"], [role="button"]') || item;
      sidebarNodeMap.set(id, { openEl, followEl: null });
      items.push({
        id,
        kind: 'trending',
        title,
        summary,
        countLabel: countLine,
        href: openEl.getAttribute?.('href') || ''
      });
    }
    return items;
  }

  function parseSuggestedSection(root) {
    const userOf = (a) => {
      const m = (a.getAttribute('href') || '').match(/^\/@([^/?#]+)\/?$/);
      return m ? m[1] : null;
    };
    const links = Array.from(root.querySelectorAll('a[href^="/@"]')).filter(userOf);
    const byUser = new Map();
    for (const a of links) {
      const u = userOf(a);
      if (!byUser.has(u)) byUser.set(u, a);
    }

    const items = [];
    for (const [username, link] of byUser.entries()) {
      let item = link;
      while (item.parentElement && item.parentElement !== root) {
        const usersInside = new Set(
          Array.from(item.parentElement.querySelectorAll('a[href^="/@"]')).map(userOf).filter(Boolean)
        );
        if (usersInside.size > 1) break;
        item = item.parentElement;
      }

      const followEl = Array.from(item.querySelectorAll('button, [role="button"]')).find((b) =>
        FOLLOW_BTN_RE.test((b.innerText || b.textContent || '').trim())
      ) || null;
      const followText = followEl ? (followEl.innerText || followEl.textContent || '').trim() : '';

      const lines = textLinesOf(item).filter((l) => l !== followText && l !== username);
      const followersLabel = lines.find((l) => FOLLOWERS_RE.test(l)) || '';
      const rest = lines.filter((l) => l !== followersLabel);
      const id = `sg:${username}`;
      sidebarNodeMap.set(id, { openEl: link, followEl });
      items.push({
        id,
        kind: 'suggested',
        username,
        displayName: rest[0] || '',
        bio: rest.slice(1).join('\n'),
        followersLabel,
        isFollowing: FOLLOWING_RE.test(followText),
        avatarLetter: (username[0] || 'U').toUpperCase(),
        avatarColor: hashColor(username)
      });
    }
    return items;
  }

  function scrapeSidebar() {
    const sections = findSidebarSections();
    return {
      roots: Object.values(sections),
      data: {
        trending: sections.trending ? parseTrendingSection(sections.trending) : [],
        suggested: sections.suggested ? parseSuggestedSection(sections.suggested) : []
      }
    };
  }

  function openSidebarItem(id) {
    const ref = sidebarNodeMap.get(id);
    if (!ref?.openEl || !document.contains(ref.openEl)) return false;
    ref.openEl.click();
    return true;
  }

  function followSidebarSuggestion(id) {
    const ref = sidebarNodeMap.get(id);
    if (!ref?.followEl || !document.contains(ref.followEl)) return false;
    ref.followEl.click();
    return true;
  }

  function scrapePage() {
    const sidebar = scrapeSidebar();
    const containers = getTopLevelContainers().filter(
      (c) => !sidebar.roots.some((r) => r.contains(c))
    );
    const entries = [];
    const seenIds = new Set();

    for (const c of containers) {
      const post = parsePostContainer(c, false);
      if (post && !seenIds.has(post.id)) {
        seenIds.add(post.id);
        entries.push({ post, container: c });
      }
    }

    const detailId = getPostDetailIdFromUrl();
    if (detailId) {
      const mainEntry = entries.find((e) => e.post.id === detailId) || null;
      if (!mainEntry) {
        // Detail screen is still transitioning / hydrating; don't mistake background feed posts for replies
        return {
          mode: 'detail-loading',
          detailId,
          mainPost: null,
          replies: []
        };
      }

      const mainPost = mainEntry.post;
      const mainContainer = mainEntry.container;
      const mainRect = mainContainer.getBoundingClientRect();

      // Only include replies in the SAME main column & strictly AFTER the main post (excludes hidden feed + right sidebar "引用內容")
      const replyEntries = entries.filter((e) => {
        if (e.post.id === mainPost.id) return false;
        const pos = mainContainer.compareDocumentPosition(e.container);
        if (!(pos & Node.DOCUMENT_POSITION_FOLLOWING)) return false;
        const r = e.container.getBoundingClientRect();
        // Must align horizontally with the main column (rejects right sidebar panels)
        const overlapX = Math.min(mainRect.right, r.right) - Math.max(mainRect.left, r.left);
        if (overlapX < Math.min(mainRect.width, r.width) * 0.45) return false;
        return true;
      });

      // Group replies into nested clusters (樓中樓) by shared thread-group wrapper
      const clusterRoots = new Map();
      const clusterContainers = new Map();

      for (const entry of replyEntries) {
        const anchor = findReplyClusterAnchor(entry.container, mainContainer);
        if (mainPost && entry.post.author === mainPost.author) {
          entry.post.isAuthor = true;
        }

        if (anchor && clusterRoots.has(anchor)) {
          const rootPost = clusterRoots.get(anchor);
          entry.post.replyDepth = 1;
          entry.post.parentAuthor = rootPost.author;
          clusterContainers.get(anchor).push(entry);
        } else {
          entry.post.replyDepth = 0;
          entry.post.parentAuthor = '';
          if (anchor) {
            clusterRoots.set(anchor, entry.post);
            clusterContainers.set(anchor, [entry]);
          }
        }
      }

      // Attach any "顯示回覆 / View replies" expand button found on each reply cluster
      for (const [anchor, groupEntries] of clusterContainers.entries()) {
        const lastEntry = groupEntries[groupEntries.length - 1];
        const found = findExpandRepliesButton(
          anchor,
          groupEntries.map((g) => g.container)
        );
        if (found) {
          lastEntry.post.hasExpandReplies = true;
          lastEntry.post.expandRepliesLabel = found.label;
          expandRepliesBtnMap.set(lastEntry.post.id, found.el);
        }
      }

      return {
        mode: 'detail',
        sidebar: sidebar.data,
        detailId,
        mainPost,
        replies: replyEntries.map((e) => e.post)
      };
    }

    return {
      mode: 'feed',
      sidebar: sidebar.data,
      detailId: null,
      // Real feed posts always carry a /@user/post/ID time link; cards without
      // one (follow suggestions, promos) are not mail.
      posts: entries.map((e) => e.post).filter((p) => Boolean(p.postHref))
    };
  }

  function triggerAction(postId, actionType) {
    const container = liveNodeMap.get(postId);
    if (!container || !document.contains(container)) return { ok: false, reason: 'detached' };

    const actions = extractActions(container);
    const btn =
      actionType === 'like' ? actions.likeBtn :
      actionType === 'repost' ? actions.repostBtn :
      actionType === 'reply' ? actions.replyBtn : null;

    if (!btn) return { ok: false, reason: 'not-found' };

    btn.click();
    return { ok: true };
  }

  function navigateToPostDetail(post) {
    const container = liveNodeMap.get(post.id);
    if (container && document.contains(container)) {
      const timeLink = Array.from(container.querySelectorAll('a[href*="/post/"]'))
        .find((a) => isOwnedBy(a, container) && a.querySelector('time'));
      if (timeLink) {
        timeLink.click();
        return true;
      }
    }
    if (post.url) {
      location.href = post.url;
      return true;
    }
    return false;
  }

  function isOnHomeFeed() {
    if (!/^https?:$/i.test(location.protocol)) return true;
    return location.pathname === '/' || /^\/(for_you|following)\/?$/i.test(location.pathname);
  }

  function navigateToHomeFeed() {
    const candidates = Array.from(document.querySelectorAll('nav a[href="/"], [role="navigation"] a[href="/"], header a[href="/"], a[href="/"]'))
      .filter((a) => !a.closest('#to-outlook-root'));

    const preferred = candidates.find((a) => {
      const txt = (a.innerText || a.textContent || '').trim();
      const lbl = getSvgActionLabel(a);
      return /^(Home|For you|首頁|為你推薦)$/i.test(txt) || /^(Home|For you|首頁|為你推薦)$/i.test(lbl);
    });

    const navLink = preferred || candidates.find((a) => a.closest('nav, [role="navigation"]')) || candidates[0];
    if (navLink) {
      navLink.click();
      return true;
    }

    if (/^https?:$/i.test(location.protocol)) {
      location.href = '/';
      return true;
    }
    return false;
  }

  function navigateBackToFeed() {
    const backBtn = Array.from(document.querySelectorAll('button, [role="button"]')).find((b) => {
      if (b.closest('#to-outlook-root')) return false;
      const lbl = getSvgActionLabel(b);
      return /^(Back|返回)$/i.test(lbl);
    });
    if (backBtn) {
      backBtn.click();
      return true;
    }
    if (history.length > 1) {
      history.back();
      return true;
    }
    return navigateToHomeFeed();
  }

  function triggerFeedScrollLoad() {
    const step = Math.max(window.innerHeight * 1.4, 900);
    window.scrollBy({ top: step, behavior: 'auto' });
  }

  function triggerNativeCreate() {
    const createBtn = Array.from(document.querySelectorAll('button, [role="button"], a')).find((el) => {
      if (el.closest('#to-outlook-root')) return false;
      const lbl = getSvgActionLabel(el);
      return /^(Create|建立|發文|新串文)$/i.test(lbl);
    });
    if (createBtn) {
      createBtn.click();
      return true;
    }
    return false;
  }

  function triggerExpandSubReplies(replyId) {
    const btn = expandRepliesBtnMap.get(replyId);
    if (btn && document.contains(btn)) {
      btn.click();
      return { ok: true, mode: 'inline' };
    }
    const container = liveNodeMap.get(replyId);
    if (container && document.contains(container)) {
      const scope = container.parentElement?.parentElement || container.parentElement;
      const found = findExpandRepliesButton(scope, [container]);
      if (found?.el) {
        found.el.click();
        return { ok: true, mode: 'inline' };
      }
    }
    return { ok: false };
  }

  function loadMoreReplies() {
    const candidates = Array.from(document.querySelectorAll('button, [role="button"], a'))
      .filter((el) => !el.closest('#to-outlook-root'));
    const moreBtn = candidates.find((el) => {
      const txt = (el.innerText || el.textContent || '').trim();
      return /^(顯示更多回覆|查看其他回覆|View more replies|Show more replies|Load more replies)/i.test(txt);
    });
    if (moreBtn) {
      moreBtn.click();
    }
    triggerFeedScrollLoad();
    return true;
  }

  window.TO_PARSER = {
    scrapePage,
    triggerAction,
    triggerExpandSubReplies,
    loadMoreReplies,
    navigateToPostDetail,
    navigateBackToFeed,
    navigateToHomeFeed,
    isOnHomeFeed,
    triggerFeedScrollLoad,
    triggerNativeCreate,
    getPostDetailIdFromUrl,
    openSidebarItem,
    followSidebarSuggestion
  };
})();

;
(() => {
  'use strict';

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // Replace innerHTML only when the markup actually changed. Every scrape
  // (each Threads DOM mutation / SPA navigation) used to rebuild the list,
  // folders and ribbon, which drops hover state and causes visible flashing.
  function setHtml(el, html) {
    if (el.__toHtml === html) return false;
    el.__toHtml = html;
    el.innerHTML = html;
    return true;
  }

  // Minimal keyed reconciler. blocks: [{ key, html }], each html = one root element.
  // Unchanged blocks keep their DOM node; changed ones are swapped individually.
  function patchKeyedChildren(container, blocks) {
    container.__toHtml = null; // invalidate setHtml cache for this container
    const existing = new Map();
    for (const el of Array.from(container.children)) {
      const k = el.dataset?.toKey;
      if (k && !existing.has(k)) existing.set(k, el);
      else el.remove();
    }

    const build = (key, html) => {
      const tpl = document.createElement('template');
      tpl.innerHTML = html.trim();
      const el = tpl.content.firstElementChild;
      if (el) {
        el.dataset.toKey = key;
        el.__toHtml = html;
      }
      return el;
    };

    let cursor = container.firstElementChild;
    for (const { key, html } of blocks) {
      let el = existing.get(key);
      if (el) {
        existing.delete(key);
        if (el.__toHtml !== html) {
          // Content changed (selected / read / like count…): swap in place.
          const fresh = build(key, html);
          if (!fresh) continue;
          el.replaceWith(fresh);
          if (cursor === el) cursor = fresh;
          el = fresh;
        }
      } else {
        el = build(key, html);
        if (!el) continue;
      }
      if (el === cursor) {
        cursor = cursor.nextElementSibling;
      } else {
        container.insertBefore(el, cursor);
      }
    }
    // Nodes no longer in the list (deleted / filtered out).
    for (const el of existing.values()) el.remove();
  }

  function linkifyText(text) {
    const escaped = escapeHtml(text);
    return escaped.replace(
      /(https?:\/\/[^\s<]+)/g,
      '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>'
    );
  }

  const ICONS = {
    hamburger: `<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><path d="M2 3.5h12v1.2H2V3.5zm0 4h12v1.2H2V7.5zm0 4h12v1.2H2v-1.2z"/></svg>`,
    search: `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="7" cy="7" r="4.8"/><path d="M10.8 10.8L14 14"/></svg>`,
    mailRail: `<svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor"><path d="M2.5 5A1.5 1.5 0 0 1 4 3.5h12A1.5 1.5 0 0 1 17.5 5v10a1.5 1.5 0 0 1-1.5 1.5H4A1.5 1.5 0 0 1 2.5 15V5zm1.5.2v.4l6 4.1 6-4.1v-.4H4zm12 2.2l-5.6 3.8a.7.7 0 0 1-.8 0L4 7.4V15h12V7.4z"/></svg>`,
    calendarRail: `<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="#4da3ff" stroke-width="1.4"><rect x="3" y="4" width="14" height="13" rx="2"/><path d="M3 8h14M6.5 2.5v3M13.5 2.5v3"/><circle cx="7" cy="11.5" r="0.9" fill="#4da3ff"/><circle cx="10" cy="11.5" r="0.9" fill="#4da3ff"/><circle cx="13" cy="11.5" r="0.9" fill="#4da3ff"/></svg>`,
    copilot: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none"><defs><linearGradient id="cp1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#33c5ff"/><stop offset="50%" stop-color="#6b69ff"/><stop offset="100%" stop-color="#f25092"/></linearGradient><linearGradient id="cp2" x1="0" y1="1" x2="1" y2="0"><stop offset="0%" stop-color="#22c55e"/><stop offset="50%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#facc15"/></linearGradient></defs><path d="M6.5 8.2C7.4 5.6 9.5 4.5 12 4.5s4.6 1.1 5.5 3.7l1.8 5.2c.6 1.7-.4 3.6-2.1 4.1l-3.1.9c-1.4.4-2.8.4-4.2 0l-3.1-.9c-1.7-.5-2.7-2.4-2.1-4.1l1.8-5.2z" fill="url(#cp1)"/><path d="M8.5 10.5c0-1.9 1.6-3.5 3.5-3.5s3.5 1.6 3.5 3.5v2.2c0 1.4-1.1 2.5-2.5 2.5h-2c-1.4 0-2.5-1.1-2.5-2.5v-2.2z" fill="#182032"/><rect x="9.6" y="10.2" width="1.5" height="3.2" rx="0.75" fill="url(#cp2)"/><rect x="12.9" y="10.2" width="1.5" height="3.2" rx="0.75" fill="url(#cp2)"/></svg>`,
    peopleRail: `<svg width="20" height="20" viewBox="0 0 20 20" fill="#4da3ff"><circle cx="8" cy="7" r="2.7"/><path d="M3.2 15.2c0-2.4 2.1-4 4.8-4s4.8 1.6 4.8 4v.8H3.2v-.8z"/><circle cx="14.2" cy="8.2" r="2" opacity="0.75"/><path d="M13.6 11.4c1.9.2 3.4 1.4 3.4 3.4v1.2h-3.1v-1.2c0-1.3-.4-2.5-1.2-3.4h.9z" opacity="0.75"/></svg>`,
    todoRail: `<svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M3.5 10.5l4.2 4.2 8.8-9.2" stroke="#36a3ff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    notesRail: `<svg width="19" height="19" viewBox="0 0 20 20" fill="#4da3ff"><rect x="4" y="3" width="12" height="14" rx="2" opacity="0.88"/><path d="M7 7h6M7 10.5h6M7 14h4" stroke="#101824" stroke-width="1.4" stroke-linecap="round"/></svg>`,
    cloudRail: `<svg width="20" height="20" viewBox="0 0 20 20" fill="#37a6f8"><path d="M6.4 15.2h8.2a3.1 3.1 0 0 0 .6-6.1 4.4 4.4 0 0 0-8.4-1.2A3.6 3.6 0 0 0 6.4 15.2z"/></svg>`,
    appsRail: `<svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor"><rect x="2" y="2" width="3.5" height="3.5" rx="0.8"/><rect x="7.2" y="2" width="3.5" height="3.5" rx="0.8"/><rect x="12.5" y="2" width="3.5" height="3.5" rx="0.8"/><rect x="2" y="7.2" width="3.5" height="3.5" rx="0.8"/><rect x="7.2" y="7.2" width="3.5" height="3.5" rx="0.8"/><rect x="12.5" y="7.2" width="3.5" height="3.5" rx="0.8"/><rect x="2" y="12.5" width="3.5" height="3.5" rx="0.8"/><rect x="7.2" y="12.5" width="3.5" height="3.5" rx="0.8"/><rect x="12.5" y="12.5" width="3.5" height="3.5" rx="0.8"/></svg>`,
    compose: `<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M11.8 2.2l2 2-7.4 7.4-2.6.6.6-2.6 7.4-7.4z"/><path d="M2.5 13.5h11" stroke-linecap="round"/></svg>`,
    caretDown: `<svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2.5 4.2L6 7.8l3.5-3.6"/></svg>`,
    caretRight: `<svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4.2 2.5L7.8 6l-3.6 3.5"/></svg>`,
    trash: `<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3"><path d="M2.8 4.2h10.4M6 4.2V2.8h4v1.4M4.3 4.2l.6 9h6.2l.6-9M6.8 6.8v4.2M9.2 6.8v4.2"/></svg>`,
    archive: `<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="#6ccb5f" stroke-width="1.3"><rect x="2" y="3" width="12" height="3" rx="0.8"/><path d="M3.2 6v7.2h9.6V6M6.4 9h3.2"/></svg>`,
    sweep: `<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3"><path d="M12.5 2.5l-5 5M4 9.5l2.5-2.5 3 3L7 12.5 4 9.5zM2.5 13.5h7"/></svg>`,
    reply: `<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="#a68bf5" stroke-width="1.4"><path d="M6.5 4L2.5 7.5 6.5 11M3 7.5h6.5a4 4 0 0 1 4 4v1"/></svg>`,
    forward: `<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="#4da3ff" stroke-width="1.4"><path d="M9.5 4l4 3.5-4 3.5M13 7.5H6.5a4 4 0 0 0-4 4v1"/></svg>`,
    bolt: `<svg width="15" height="15" viewBox="0 0 16 16" fill="#f7c948"><path d="M9.2 1.5L3.8 8.8h3.8L6.8 14.5l5.4-7.3H8.4l.8-5.7z"/></svg>`,
    markRead: `<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3"><rect x="2" y="3.5" width="12" height="9" rx="1.2"/><path d="M2.5 4.2l5.5 4 5.5-4"/></svg>`,
    flag: `<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="#e56b6f" stroke-width="1.35"><path d="M3.5 2.5v11M3.5 3h8.5l-1.8 2.8 1.8 2.8H3.5"/></svg>`,
    flagFilled: `<svg width="14" height="14" viewBox="0 0 16 16" fill="#e56b6f"><path d="M3.5 2.5v11M3.5 3h8.5l-1.8 2.8 1.8 2.8H3.5"/></svg>`,
    inbox: `<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3"><rect x="2" y="3" width="12" height="10" rx="1.5"/><path d="M2 9h3.4l1.2 1.8h2.8L10.6 9H14"/></svg>`,
    sent: `<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3"><path d="M2.2 3l11.6 5-11.6 5 2.2-5-2.2-5zM4.4 8h4.5"/></svg>`,
    draft: `<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3"><path d="M11.2 2.6l2.2 2.2-6.8 6.8-2.8.6.6-2.8 6.8-6.8z"/><path d="M2.5 13.5h11"/></svg>`,
    folder: `<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3"><path d="M2 4.2A1.2 1.2 0 0 1 3.2 3h3.2l1.4 1.5h5A1.2 1.2 0 0 1 14 5.7v6.6a1.2 1.2 0 0 1-1.2 1.2H3.2A1.2 1.2 0 0 1 2 12.3V4.2z"/></svg>`,
    folderPink: `<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="#d45b9d" stroke-width="1.35"><path d="M2 4.2A1.2 1.2 0 0 1 3.2 3h3.2l1.4 1.5h5A1.2 1.2 0 0 1 14 5.7v6.6a1.2 1.2 0 0 1-1.2 1.2H3.2A1.2 1.2 0 0 1 2 12.3V4.2z"/></svg>`,
    star: `<svg width="14" height="14" viewBox="0 0 16 16" fill="#c8c8c8"><path d="M8 1.6l1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.4l-3.8 2 .7-4.3-3.1-3 4.3-.6L8 1.6z"/></svg>`,
    clip: `<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35"><path d="M11.8 4.8L6.2 10.4a1.8 1.8 0 0 1-2.5-2.5l6.2-6.2a3 3 0 0 1 4.2 4.2l-6.4 6.4a4.2 4.2 0 0 1-5.9-5.9l5.5-5.5"/></svg>`,
    smile: `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3"><circle cx="8" cy="8" r="6"/><circle cx="6" cy="6.6" r="0.7" fill="currentColor"/><circle cx="10" cy="6.6" r="0.7" fill="currentColor"/><path d="M5.4 9.7c.7 1.1 1.6 1.6 2.6 1.6s1.9-.5 2.6-1.6" stroke-linecap="round"/></svg>`,
    info: `<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35"><circle cx="8" cy="8" r="6.2"/><path d="M8 7.2v3.6M8 5v.4" stroke-linecap="round"/></svg>`,
    summary: `<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3"><rect x="2.5" y="2.5" width="11" height="11" rx="1.5"/><path d="M5 6h6M5 8.5h6M5 11h3.8"/></svg>`,
    filter: `<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M2.5 4h11M4.5 8h7M6.5 12h3" stroke-linecap="round"/></svg>`,
    sort: `<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M5 3v10M5 13l-2.2-2.2M5 13l2.2-2.2M11 13V3M11 3L8.8 5.2M11 3l2.2 2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    refresh: `<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M13 8a5 5 0 1 1-1.4-3.5M13 2.8v2.7h-2.7" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    external: `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M9.5 2.5h4v4M13.5 2.5L7 9M6.5 3.5H3.5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-3" stroke-linecap="round"/></svg>`,
    close: `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 4l8 8M12 4l-8 8" stroke-linecap="round"/></svg>`
  };

  // ---- Excel icons ----
  const XL = {
    waffle: `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3h.01M8 3h.01M13 3h.01M3 8h.01M8 8h.01M13 8h.01M3 13h.01M8 13h.01M13 13h.01" stroke-width="2.4"/></svg>`,
    save: `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3h8l2 2v8H3zM5 3v3h5V3M5 13V9h6v4"/></svg>`,
    undo: `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4 2 7l3 3M2 7h7a4 4 0 0 1 0 8H7"/></svg>`,
    comment: `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h12v8H8l-3 3v-3H2z"/></svg>`,
  };

  // ---- Gmail theme icons (Material-style, 20px) ----
  const GM = {
    logo: `<svg width="34" height="26" viewBox="0 0 34 26"><path d="M2 6v16a2 2 0 0 0 2 2h5V11z" fill="#4285f4"/><path d="M25 24h5a2 2 0 0 0 2-2V6l-7 5z" fill="#34a853"/><path d="M25 4v7l7-5V5a3.2 3.2 0 0 0-5.1-2.6z" fill="#fbbc04"/><path d="M9 11V4l8 6 8-6v7l-8 6z" fill="#ea4335"/><path d="M2 5v1l7 5V4L7.1 2.4A3.2 3.2 0 0 0 2 5z" fill="#c5221f"/></svg>`,
    help: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.2-2.4 3.8"/><circle cx="12" cy="17.2" r=".6" fill="currentColor"/></svg>`,
    gear: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>`,
    sparkle: `<svg width="22" height="22" viewBox="0 0 24 24"><defs><linearGradient id="to-gm-spk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4285f4"/><stop offset=".6" stop-color="#9b72cb"/><stop offset="1" stop-color="#d96570"/></linearGradient></defs><path d="M12 2c.6 5.2 4.8 9.4 10 10-5.2.6-9.4 4.8-10 10-.6-5.2-4.8-9.4-10-10 5.2-.6 9.4-4.8 10-10z" fill="url(#to-gm-spk)"/></svg>`,
    apps: `<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="5" r="2"/><circle cx="12" cy="5" r="2"/><circle cx="19" cy="5" r="2"/><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/><circle cx="5" cy="19" r="2"/><circle cx="12" cy="19" r="2"/><circle cx="19" cy="19" r="2"/></svg>`,
    tune: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 6h10M17 6h4M3 12h4M11 12h10M3 18h12M19 18h2"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/></svg>`,
    pencil: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>`,
    checkbox: `<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="2" y="2" width="14" height="14" rx="2"/></svg>`,
    star: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg>`,
    starOn: `<svg width="18" height="18" viewBox="0 0 24 24" fill="#f4b400" stroke="#f4b400" stroke-width="1.8" stroke-linejoin="round"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg>`,
    important: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M4 6h11l5 6-5 6H4l4-6z"/></svg>`,
    refresh: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M20 12a8 8 0 1 1-2.3-5.7L20 8.6"/><path d="M20 3v5.6h-5.6"/></svg>`,
    moreVert: `<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="19" r="1.8"/></svg>`,
    chevLeft: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M15 6l-6 6 6 6"/></svg>`,
    chevRight: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 6l6 6-6 6"/></svg>`,
    inbox: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 14h5l1.5 2.5h5L16 14h5"/></svg>`,
    clock: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>`,
    send: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M4 4l17 8-17 8 3-8z"/><path d="M7 12h14"/></svg>`,
    draft: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 3h8l5 5v13H6z"/><path d="M14 3v5h5"/></svg>`,
    trash: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>`,
    tag: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.3"/></svg>`,
    people: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="9" cy="8" r="3.2"/><path d="M3 19c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5"/><circle cx="17" cy="9" r="2.4"/><path d="M16.5 13.6c2.6.2 4.5 2 4.5 4.9"/></svg>`,
    info: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><circle cx="12" cy="7.6" r=".7" fill="currentColor"/></svg>`,
    caretDown: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M7 10l5 5 5-5"/></svg>`,
    plus: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 5v14M5 12h14"/></svg>`,
    labelDot: (color) => `<svg width="20" height="20" viewBox="0 0 24 24"><path d="M3 6.5A1.5 1.5 0 0 1 4.5 5h11.2l5.3 7-5.3 7H4.5A1.5 1.5 0 0 1 3 17.5z" fill="${color}"/></svg>`,
    railCalendar: `<svg width="20" height="20" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="17" rx="2.5" fill="#1a73e8"/><rect x="5" y="8.5" width="14" height="10.5" rx="1" fill="#fff"/><text x="12" y="17.3" font-size="8" font-family="Arial" font-weight="700" text-anchor="middle" fill="#1a73e8">31</text></svg>`,
    railKeep: `<svg width="20" height="20" viewBox="0 0 24 24"><path d="M6 3h9l4 4v14H6z" fill="#fbbc04"/><path d="M15 3v4h4z" fill="#f29900"/><circle cx="12.5" cy="12" r="2.6" fill="#fff"/><rect x="11.4" y="14.6" width="2.2" height="2.2" fill="#fff"/></svg>`,
    railTasks: `<svg width="20" height="20" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="#1a73e8"/><path d="M8 12.2l2.6 2.6L16 9.4" fill="none" stroke="#fff" stroke-width="2.2"/></svg>`,
    railContacts: `<svg width="20" height="20" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4" fill="#1a73e8"/><path d="M4 20c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5z" fill="#4285f4"/></svg>`
  };

  class OutlookUI {
    constructor(settings) {
      this.settings = { ...settings };
      this.root = null;
      this.toastTimer = null;

      this.feedPosts = new Map();
      this.feedOrder = [];
      this.repliesByPostId = new Map();

      // Right-sidebar data from Threads, shown in their own folders.
      this.sidebarTrending = [];
      this.sidebarSuggested = [];
      this.selectedSideId = null;
      // When a trending topic is opened: show only posts loaded after that point.
      this.topicFilter = null; // { label, knownIds: Set }

      this.selectedPostId = null;
      this.bossSelectedId = 'boss-2';
      this.bossMode = false;
      this.folderCollapsed = false;
      this.activeFolder = 'inbox';
      this.activeRail = 'mail';
      this.filterMode = 'all';
      this.sortMode = 'default';
      this.searchQuery = '';
      this.authorFilter = '';

      this.readIds = new Set();
      this.flaggedIds = new Set();
      this.deletedIds = new Set();
      this.revealedMediaIds = new Set();
      this.summaryOpenIds = new Set();
      this.expandedRepliesIds = new Set();
      this.loadingMore = false;
      this.loadingRepliesId = null;
      this.navigatedDetailFromFeed = false;

      this.lightbox = null;
      this.helpOpen = false;
      this.dropdown = null;

      this._lastScrollTrigger = 0;
      this._lastReadingFp = '';
      this._lastListFp = '';
      this._boundKeydown = this.handleKeydown.bind(this);
      this._boundDocClick = this.handleDocClick.bind(this);
    }

    mount() {
      if (this.root && document.contains(this.root)) return;
      const root = document.createElement('div');
      root.id = 'to-outlook-root';
      root.innerHTML = this.buildSkeletonHtml();
      document.body.appendChild(root);
      this.root = root;

      this.bindStaticEvents();
      document.addEventListener('keydown', this._boundKeydown, true);
      document.addEventListener('click', this._boundDocClick, true);
      this.renderAll();
    }

    unmount() {
      document.removeEventListener('keydown', this._boundKeydown, true);
      document.removeEventListener('click', this._boundDocClick, true);
      if (this.root) {
        this.root.remove();
        this.root = null;
      }
    }

    updateSettings(nextSettings) {
      this.settings = { ...this.settings, ...nextSettings };
      if (this.root) {
        this.renderAll();
      }
    }

    buildSkeletonHtml() {
      return `
        <header class="to-menubar">
          <div class="to-menubar-left">
            <button class="to-hamburger-btn" data-action="toggle-folders" title="展開/摺疊資料夾窗格">${ICONS.hamburger}</button>
            <div class="to-gm-brand to-gm-only"><span class="to-xl-waffle">${XL.waffle}</span><b>Excel</b>${XL.save}${XL.undo}<span id="to-xl-file"></span></div>
            <button class="to-menu-tab to-ol-only" data-action="menu-file">檔案</button>
            <button class="to-menu-tab active to-ol-only" data-action="menu-home">首頁</button>
            <button class="to-menu-tab to-ol-only" data-action="menu-view">檢視</button>
            <button class="to-menu-tab to-ol-only" data-action="menu-help">說明</button>
          </div>
          <div class="to-menubar-center">
            <div class="to-search-wrap">
              ${ICONS.search}
              <input class="to-search-input" type="text" placeholder="搜尋 (/)" />
              <button class="to-search-clear" data-action="clear-search" style="display:none" title="清除搜尋">✕</button>
              <button class="to-gm-search-tune to-gm-only" data-action="list-filter" data-has-dropdown="1" title="顯示搜尋選項">${GM.tune}</button>
            </div>
          </div>
          <div class="to-menubar-right">
            <span class="to-subtle-status to-ol-only" id="to-status-badge">已連線</span>
            <div class="to-gm-topicons to-gm-only">
              <button class="to-gm-iconbtn" data-action="menu-help" title="鍵盤快速鍵 (?)">${GM.help}</button>
              <button class="to-gm-iconbtn" data-action="menu-view" data-has-dropdown="1" title="Settings">${GM.gear}</button>
              <button class="to-gm-iconbtn" data-action="boss-toggle" title="Copilot (Esc)">${GM.sparkle}</button>
              <button class="to-gm-iconbtn" data-action="menu-file" data-has-dropdown="1" title="Menu">${GM.apps}</button>
              <button class="to-gm-avatar" id="to-gm-avatar" data-action="rail-switch" data-rail="apps" data-has-dropdown="1" title="Account">C</button>
            </div>
          </div>
        </header>

        <div class="to-xl-ribbon">
          <div class="to-xl-tabs"><span>檔案</span><span class="active">常用</span><span>插入</span><span>版面配置</span><span>公式</span><span>資料</span><span>校閱</span><span>檢視</span></div>
          <div class="to-xl-tools">
            <span>貼上</span><i></i><span class="sel">新細明體</span><span class="sel">12</span><i></i><span><b>B</b></span><span><em>I</em></span><span><u>U</u></span><i></i>
            <span>≡</span><span>自動換行</span><span>跨欄置中</span><i></i><span class="sel">通用格式</span><span>$</span><span>%</span><i></i><span>條件式格式設定</span><span>Σ 自動加總</span>
          </div>
        </div>
        <div class="to-xl-formula"><span class="to-xl-name" id="to-xl-name">A1</span><span class="to-xl-fx">fx</span><span class="to-xl-value" id="to-xl-value"></span></div>

        <div class="to-shell">
          <nav class="to-app-rail" id="to-app-rail"></nav>
          <div class="to-main-area">
            <div class="to-ribbon-row" id="to-ribbon-row"></div>
            <div class="to-panes">
              <div class="to-left-dock">
                <aside class="to-folder-pane" id="to-folder-pane"></aside>
                <section class="to-list-pane" id="to-list-pane">
                  <div class="to-list-header" id="to-list-header"></div>
                  <div class="to-list-scroll" id="to-list-scroll"></div>
                </section>
              </div>
              <main class="to-reading-pane empty-wallpaper" id="to-reading-pane"></main>
            </div>
          </div>
        </div>

        <div class="to-xl-sheets">
          <span>‹ ›</span>
          <button data-action="select-folder" data-folder="inbox">工作表1</button>
          <button data-action="select-folder" data-folder="hot">熱門</button>
          <button data-action="select-folder" data-folder="external">附件</button>
          <button data-action="rail-switch" data-rail="todo">星號</button>
          <button data-action="select-folder" data-folder="trending">趨勢</button>
          <button data-action="select-folder" data-folder="suggested">追蹤建議</button>
          <button data-action="select-folder" data-folder="deleted">已刪除</button>
          <button class="to-xl-auto" data-action="toggle-autoload" title="滾輪捲到底時自動載入新貼文"></button>
          <span class="to-xl-ready">就緒</span>
        </div>

        <div id="to-modal-slot"></div>
        <div id="to-dropdown-slot"></div>
        <div class="to-toast" id="to-toast"></div>
      `;
    }

    bindStaticEvents() {
      const searchInput = this.root.querySelector('.to-search-input');
      const clearBtn = this.root.querySelector('.to-search-clear');

      searchInput.addEventListener('input', (e) => {
        this.searchQuery = e.target.value.trim();
        clearBtn.style.display = this.searchQuery ? 'inline-block' : 'none';
        this.renderMailList();
      });

      const listScroll = this.root.querySelector('#to-list-scroll');
      listScroll.addEventListener('scroll', () => this.maybeAutoLoad(), { passive: true });
      // 列數太少、捲不動時不會有 scroll 事件，所以另外接滾輪
      listScroll.addEventListener('wheel', (e) => {
        if (e.deltaY > 0 && !e.ctrlKey) this.maybeAutoLoad();
      }, { passive: true });

      this.root.addEventListener('click', (e) => {
        const target = e.target.closest('[data-action]');
        if (!target) return;
        const action = target.dataset.action;
        this.handleAction(action, target, e);
      });
    }

    handleDocClick(e) {
      if (this.dropdown && !e.target.closest('#to-dropdown-slot') && !e.target.closest('[data-has-dropdown]')) {
        this.dropdown = null;
        this.renderDropdown();
      }
    }

    handleKeydown(e) {
      if (!this.root) return;
      const active = document.activeElement;
      const inInput = ['INPUT', 'TEXTAREA', 'SELECT'].includes(active?.tagName) || Boolean(active?.isContentEditable);
      // 吃掉按鍵，避免 Threads 自己的快捷鍵在背後跟著動作
      const eat = () => {
        e.preventDefault();
        e.stopPropagation();
      };

      if (e.key === 'Escape') {
        eat();
        if (this.lightbox) {
          this.lightbox = null;
          this.renderModal();
          return;
        }
        if (this.helpOpen) {
          this.helpOpen = false;
          this.renderModal();
          return;
        }
        if (this.dropdown) {
          this.dropdown = null;
          this.renderDropdown();
          return;
        }
        this.toggleBossMode();
        return;
      }

      // 組合鍵留給瀏覽器與系統，輸入法組字中也不處理
      if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;

      if (this.lightbox) {
        if (e.key === 'ArrowRight') {
          eat();
          this.stepLightbox(1);
        } else if (e.key === 'ArrowLeft') {
          eat();
          this.stepLightbox(-1);
        }
        return;
      }

      if (inInput) return;

      if (e.key === '?' || e.key === '？') {
        eat();
        this.helpOpen = !this.helpOpen;
        this.renderModal();
        return;
      }
      if (this.helpOpen) return;

      // Enter / Space 在按鈕或連結上時，保留原本的點擊行為
      if ((e.key === 'Enter' || e.key === ' ') && ['BUTTON', 'A'].includes(active?.tagName)) return;

      const openId = this.bossMode ? this.bossSelectedId : this.selectedPostId;
      const targetId = openId || this.cursorId;
      const press = (selector) => this.root.querySelector(selector)?.click();
      const inPane = (action) => press(`#to-reading-pane [data-action="${action}"]`);
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;

      if (key === 'j' || key === 'ArrowDown') {
        eat();
        this.moveCursor(1);
      } else if (key === 'k' || key === 'ArrowUp') {
        eat();
        this.moveCursor(-1);
      } else if (key === 'o' || key === 'Enter') {
        if (!openId && this.cursorId) {
          eat();
          this.selectPost(this.cursorId);
        }
      } else if (key === 'u') {
        if (openId) {
          eat();
          this.cursorId = openId;
          inPane('close-reading');
        }
      } else if (key === '/') {
        eat();
        if (openId) inPane('close-reading');
        this.root.querySelector('.to-search-input')?.focus();
      } else if (key === 's') {
        if (targetId && !this.bossMode) {
          eat();
          this.handleAction('flag-selected', { dataset: { postId: targetId } }, e);
        }
      } else if (key === 'c') {
        if (openId) {
          eat();
          press('#to-reading-pane .to-thread-btn[data-action="load-replies"]');
        }
      } else if (key === 'l') {
        if (openId) {
          eat();
          press('#to-reading-pane .to-sender-card [data-action="like-post"]');
        }
      } else if (key === 'v') {
        const post = !this.bossMode && targetId && this.feedPosts.get(targetId);
        if (post) {
          eat();
          window.open(post.url, '_blank', 'noopener');
        }
      } else if (key === 'n') {
        eat();
        if (openId) inPane('load-more-replies');
        else press('#to-list-pane [data-action="load-more"]');
      } else if (key === ' ' && !this.bossMode && this.selectedPostId) {
        const post = this.getSelectedPost();
        const replies = post ? (this.repliesByPostId.get(post.id) || []) : [];
        const hasAnyVisual = post && (
          post.hasMedia ||
          (post.linkCards || []).some((c) => Boolean(c.thumb)) ||
          replies.some((r) => r.hasMedia || (r.linkCards || []).some((c) => Boolean(c.thumb)))
        );
        if (hasAnyVisual) {
          eat();
          this.toggleRevealMedia(post.id);
        }
      }
    }

    // 清單上只移動游標；已打開 issue 時直接切到上一則 / 下一則
    moveCursor(delta) {
      if (this.bossMode ? this.bossSelectedId : this.selectedPostId) {
        this.stepSelection(delta);
        this.cursorId = this.bossMode ? this.bossSelectedId : this.selectedPostId;
        return;
      }
      const list = this.getVisiblePosts();
      if (!list.length) return;
      const idx = list.findIndex((p) => p.id === this.cursorId);
      const next = idx < 0 ? 0 : Math.max(0, Math.min(list.length - 1, idx + delta));
      this.cursorId = list[next].id;
      this.renderMailList();
      this.root.querySelector('.to-mail-row.cursor')?.scrollIntoView({ block: 'nearest' });
    }

    ingestScrapedData(scraped) {
      if (!scraped) return;
      if (scraped.mode === 'detail-loading') return;

      let listChanged = scraped.mode !== this.lastScrapedMode;
      let readingChanged = false;
      this.lastScrapedMode = scraped.mode;

      if (scraped.mode === 'detail') {
        if (scraped.mainPost) {
          const prev = this.feedPosts.get(scraped.mainPost.id);
          if (!prev || this.postChanged(prev, scraped.mainPost)) {
            this.feedPosts.set(scraped.mainPost.id, scraped.mainPost);
            if (!this.feedOrder.includes(scraped.mainPost.id)) {
              this.feedOrder.unshift(scraped.mainPost.id);
            }
            listChanged = true;
            if (this.selectedPostId === scraped.mainPost.id) readingChanged = true;
          }
          if (!this.selectedPostId || this.loadingRepliesId === scraped.mainPost.id) {
            if (this.selectedPostId !== scraped.mainPost.id) readingChanged = true;
            this.selectedPostId = scraped.mainPost.id;
            this.readIds.add(scraped.mainPost.id);
          }
          const prevReplies = this.repliesByPostId.get(scraped.mainPost.id) || [];
          const repliesDiffer =
            scraped.replies.length !== prevReplies.length ||
            scraped.replies.some((r, idx) => {
              const p = prevReplies[idx];
              return (
                !p ||
                p.id !== r.id ||
                p.replyDepth !== r.replyDepth ||
                p.hasExpandReplies !== r.hasExpandReplies ||
                p.expandRepliesLabel !== r.expandRepliesLabel ||
                p.likeCount !== r.likeCount ||
                p.isLiked !== r.isLiked ||
                (p.linkCards?.length || 0) !== (r.linkCards?.length || 0)
              );
            });
          if (repliesDiffer || this.loadingRepliesId === scraped.mainPost.id) {
            this.repliesByPostId.set(scraped.mainPost.id, scraped.replies);
            this.expandedRepliesIds.add(scraped.mainPost.id);
            if (this.loadingRepliesId === scraped.mainPost.id) {
              this.loadingRepliesId = null;
            }
            readingChanged = true;
          }
        }
      } else if (scraped.mode === 'feed') {
        for (const p of scraped.posts) {
          const existing = this.feedPosts.get(p.id);
          if (!existing) {
            this.feedPosts.set(p.id, p);
            this.feedOrder.push(p.id);
            listChanged = true;
          } else if (this.postChanged(existing, p)) {
            this.feedPosts.set(p.id, p);
            listChanged = true;
            if (this.selectedPostId === p.id) readingChanged = true;
          }
        }
        if (this.loadingMore && listChanged) {
          this.loadingMore = false;
        }
      }

      const sideChanged = this.ingestSidebar(scraped.sidebar);
      const inSideFolder = this.isSideFolder();

      if (this.root) {
        if (listChanged || sideChanged) {
          this.renderFolders();
          this.renderMailList();
          this.renderRibbon();
        }
        if (readingChanged || (sideChanged && inSideFolder)) {
          this.renderReadingPane();
        }
      }
    }

    isGmail() {
      return true;
    }

    isSideFolder() {
      return !this.bossMode && this.activeRail === 'mail' &&
        (this.activeFolder === 'trending' || this.activeFolder === 'suggested');
    }

    getSideItems() {
      return this.activeFolder === 'trending' ? this.sidebarTrending : this.sidebarSuggested;
    }

    getSelectedSideItem() {
      if (!this.selectedSideId) return null;
      return this.getSideItems().find((i) => i.id === this.selectedSideId) || null;
    }

    ingestSidebar(sidebar) {
      if (!sidebar) return false;
      let changed = false;
      // Threads hides the sidebar on narrow windows / sub-pages; keep the last
      // non-empty list instead of blanking the folder.
      for (const [key, prop] of [['trending', 'sidebarTrending'], ['suggested', 'sidebarSuggested']]) {
        const next = sidebar[key] || [];
        if (!next.length) continue;
        if (JSON.stringify(next) !== JSON.stringify(this[prop])) {
          this[prop] = next;
          changed = true;
        }
      }
      return changed;
    }

    postChanged(a, b) {
      return (
        a.likeCount !== b.likeCount ||
        a.replyCount !== b.replyCount ||
        a.repostCount !== b.repostCount ||
        a.isLiked !== b.isLiked ||
        a.bodyText !== b.bodyText ||
        a.images.length !== b.images.length ||
        a.videos.length !== b.videos.length ||
        (a.linkCards?.length || 0) !== (b.linkCards?.length || 0)
      );
    }

    toggleBossMode(forceValue) {
      this.bossMode = typeof forceValue === 'boolean' ? forceValue : !this.bossMode;
      this.bossSelectedId = null;
      this.helpOpen = false;
      this.lightbox = null;
      this.dropdown = null;
      this.renderAll();
      this.showToast(this.bossMode ? '已切換工作表（Esc 返回）' : '已返回原工作表');
    }

    maybeAutoLoad() {
      if (this.settings.autoLoad === false || this.bossMode || this.activeRail !== 'mail') return;
      if (this.isSideFolder() || this.activeFolder === 'deleted' || this.loadingMore) return;
      const el = this.root.querySelector('#to-list-scroll');
      if (!el || el.scrollTop + el.clientHeight < el.scrollHeight - 260) return;
      const now = Date.now();
      if (now - this._lastScrollTrigger <= 1600) return;
      this._lastScrollTrigger = now;
      this.requestMoreFeedPosts();
    }

    requestMoreFeedPosts() {
      if (window.TO_PARSER && !window.TO_PARSER.isOnHomeFeed()) {
        this.goHomeFeed();
        return;
      }
      if (this.loadingMore) return;
      this.loadingMore = true;
      this.renderMailList();
      window.TO_PARSER?.triggerFeedScrollLoad();
      setTimeout(() => {
        if (this.loadingMore) {
          this.loadingMore = false;
          if (this.root) this.renderMailList();
        }
      }, 3200);
    }

    goHomeFeed() {
      this.bossMode = false;
      this.navigatedDetailFromFeed = false;
      this.loadingRepliesId = null;
      this.activeRail = 'mail';
      this.activeFolder = 'inbox';
      this.authorFilter = '';
      this.loadingMore = true;
      this.renderAll();

      const ok = window.TO_PARSER?.navigateToHomeFeed();
      if (ok) {
        this.showToast('正在切回「為你推薦」載入完整資料…');
        setTimeout(() => window.TO_CONTENT?.forceRescrape(), 450);
        setTimeout(() => window.TO_CONTENT?.forceRescrape(), 1300);
        setTimeout(() => {
          this.loadingMore = false;
          window.TO_CONTENT?.forceRescrape();
          if (this.root) this.renderMailList();
        }, 2600);
      } else {
        this.loadingMore = false;
        this.renderMailList();
      }
    }

    formatSubject(post) {
      if (post.isBossMock) return post.subject;
      // Gmail has no [External] subject tag; it would look wrong there.
      const prefix = this.settings.externalPrefix && !this.isGmail() ? '[外部郵件]' : '';
      return `${prefix}${post.subjectBase}`;
    }

    // Gmail zh-TW list dates: 「上午10:44」 today, 「12月10日」 this year, else 「2025/12/10」.
    gmailTimeLabel(p) {
      if (!p.timestamp || p.isBossMock) return p.timeLabel || '';
      const d = new Date(p.timestamp);
      const now = new Date();
      if (d.toDateString() === now.toDateString()) {
        const h = d.getHours();
        return `${h < 12 ? '上午' : '下午'}${h % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}`;
      }
      if (d.getFullYear() === now.getFullYear()) return `${d.getMonth() + 1}月${d.getDate()}日`;
      return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`;
    }

    ghNumber(p) {
      let h = 0;
      for (const ch of String(p.id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
      return 1000 + (h % 9000);
    }

    ghAgo(p) {
      if (!p.timestamp) return p.timeLabel || '';
      const sec = Math.max(0, (Date.now() - new Date(p.timestamp).getTime()) / 1000);
      for (const [size, unit] of [[31536000, 'year'], [2592000, 'month'], [86400, 'day'], [3600, 'hour'], [60, 'minute']]) {
        const n = Math.floor(sec / size);
        if (n >= 1) return `${n} ${unit}${n > 1 ? 's' : ''} ago`;
      }
      return 'just now';
    }

    buildGmailHeaderHtml() {
      const head = this.bossMode
        ? ['部門', '第一季', '第二季', '第三季', '第四季', '合計']
        : ['編號', '作者', '內容', '時間', '讚', '回覆'];
      return `
        <div class="to-xl-grid to-xl-letters ${this.bossMode ? 'boss' : ''}"><span></span>${['A', 'B', 'C', 'D', 'E', 'F'].map((c) => `<span>${c}</span>`).join('')}<span>G</span></div>
        <div class="to-xl-grid to-xl-head ${this.bossMode ? 'boss' : ''}"><span class="to-xl-num">1</span>${head.map((h) => `<span>${h}</span>`).join('')}<span></span></div>
      `;
    }

    buildBossSheetHtml() {
      const rows = [['業務部', 1280, 1340, 1415, 1502], ['行銷部', 640, 702, 688, 790], ['研發部', 2150, 2180, 2260, 2305], ['客服部', 410, 418, 432, 447],
        ['資訊部', 720, 735, 760, 812], ['人資部', 265, 270, 268, 281], ['財務部', 230, 236, 240, 244], ['採購部', 355, 362, 371, 390]];
      const fmt = (n) => n.toLocaleString('en-US');
      const sum = (list) => list.reduce((a, b) => a + b, 0);
      const line = (name, vals, cls) => `<div class="to-mail-row to-xl-grid to-xl-boss ${cls}"><span class="to-xl-num"></span><span>${name}</span>${vals.map((v) => `<span class="n">${fmt(v)}</span>`).join('')}<span class="n">${fmt(sum(vals))}</span><span></span></div>`;
      const totals = [1, 2, 3, 4].map((i) => sum(rows.map((r) => r[i])));
      return rows.map(([name, ...vals]) => line(name, vals, '')).join('') + line('總計', totals, 'total');
    }

    updateFormulaBar() {
      const name = this.root.querySelector('#to-xl-name');
      const value = this.root.querySelector('#to-xl-value');
      if (!name || !value) return;
      const list = this.bossMode ? [] : this.getVisiblePosts();
      const id = this.selectedPostId || this.cursorId;
      const idx = list.findIndex((p) => p.id === id);
      name.textContent = this.bossMode ? 'F10' : idx < 0 ? 'A1' : `C${idx + 2}`;
      value.textContent = this.bossMode ? '=SUM(F2:F9)' : idx < 0 ? '' : (list[idx].bodyText || list[idx].subjectBase || '').replace(/\s+/g, ' ');
      const auto = this.root.querySelector('.to-xl-auto');
      if (auto) auto.textContent = `自動載入：${this.settings.autoLoad === false ? '關' : '開'}`;
      this.root.querySelectorAll('.to-xl-sheets button:not(.to-xl-auto)').forEach((b) => {
        const on = b.dataset.rail ? this.activeRail === b.dataset.rail : this.activeRail === 'mail' && this.activeFolder === b.dataset.folder;
        b.classList.toggle('active', !this.bossMode && on);
      });
    }

    buildGmailRowHtml(p, isSelected) {
      const isUnread = p.isBossMock ? Boolean(p.unread) : !this.readIds.has(p.id);
      const isFlagged = !p.isBossMock && this.flaggedIds.has(p.id);
      return `
        <div class="to-mail-row to-gm-row to-xl-grid ${isUnread ? 'unread' : ''} ${isSelected ? 'selected' : ''} ${p.id === this.cursorId ? 'cursor' : ''}" data-action="select-mail" data-post-id="${escapeHtml(p.id)}">
          <span class="to-xl-num"></span>
          <span class="n">${this.ghNumber(p)}</span>
          <span class="to-mail-sender">${escapeHtml(p.author)}</span>
          <span class="to-gm-subject">${escapeHtml(this.formatSubject(p))}${p.hasMedia ? ' 📎' : ''}</span>
          <span>${escapeHtml(this.gmailTimeLabel(p))}</span>
          <span class="n">${escapeHtml(p.likeCount || '0')}</span>
          <span class="n">${escapeHtml(p.replyCount || '0')}</span>
          <button class="to-gm-star ${isFlagged ? 'on' : ''}" data-action="flag-selected" data-post-id="${escapeHtml(p.id)}" title="加星號">${isFlagged ? '★' : '☆'}</button>
        </div>
      `;
    }

    getVisiblePosts() {
      if (this.bossMode) {
        const list = window.TO_FAKE_EMAILS || [];
        if (!this.searchQuery) return list;
        const q = this.searchQuery.toLowerCase();
        return list.filter((m) =>
          (m.author + m.subject + m.preview).toLowerCase().includes(q)
        );
      }

      if (this.isSideFolder()) return [];

      const ids = this.topicFilter
        ? this.feedOrder.filter((id) => !this.topicFilter.knownIds.has(id))
        : this.feedOrder;
      let list = ids
        .map((id) => this.feedPosts.get(id))
        .filter(Boolean);

      if (this.activeRail === 'todo') {
        list = list.filter((p) => this.flaggedIds.has(p.id) && !this.deletedIds.has(p.id));
      } else if (this.activeFolder === 'deleted') {
        list = list.filter((p) => this.deletedIds.has(p.id));
      } else {
        list = list.filter((p) => !this.deletedIds.has(p.id));
        if (this.activeFolder === 'external') {
          list = list.filter((p) => p.hasMedia || p.linkCards.length > 0);
        } else if (this.activeFolder === 'hot') {
          list = list.filter((p) => this.flaggedIds.has(p.id) || p.likeCountNum >= 100 || p.hasReplyCountNum >= 20);
        } else if (this.activeFolder === 'sent') {
          list = list.filter((p) => p.isLiked);
        }
      }

      if (this.authorFilter) {
        list = list.filter((p) => p.author === this.authorFilter);
      }

      if (this.filterMode === 'unread') {
        list = list.filter((p) => !this.readIds.has(p.id));
      } else if (this.filterMode === 'media') {
        list = list.filter((p) => p.hasMedia);
      }

      if (this.searchQuery) {
        const q = this.searchQuery.toLowerCase();
        list = list.filter((p) =>
          `${p.author} ${p.topicTag} ${p.bodyText} ${p.subjectBase}`.toLowerCase().includes(q)
        );
      }

      if (this.sortMode === 'likes') {
        list = [...list].sort((a, b) => b.likeCountNum - a.likeCountNum);
      } else if (this.sortMode === 'replies') {
        list = [...list].sort((a, b) => b.hasReplyCountNum - a.hasReplyCountNum);
      }

      return list;
    }

    getSelectedPost() {
      if (this.bossMode) {
        const list = window.TO_FAKE_EMAILS || [];
        return list.find((m) => m.id === this.bossSelectedId) || null;
      }
      if (!this.selectedPostId) return null;
      return this.feedPosts.get(this.selectedPostId) || null;
    }

    stepSelection(delta) {
      const list = this.getVisiblePosts();
      if (!list.length) return;
      const curId = this.bossMode ? this.bossSelectedId : this.selectedPostId;
      const idx = list.findIndex((p) => p.id === curId);
      const nextIdx = idx < 0 ? 0 : Math.max(0, Math.min(list.length - 1, idx + delta));
      this.selectPost(list[nextIdx].id);
    }

    selectPost(postId) {
      if (this.bossMode) {
        this.bossSelectedId = postId;
        this.renderMailList();
        this.renderReadingPane();
        return;
      }

      if (this.navigatedDetailFromFeed && window.TO_PARSER?.getPostDetailIdFromUrl() && postId !== this.selectedPostId) {
        this.navigatedDetailFromFeed = false;
        this.loadingRepliesId = null;
        window.TO_PARSER.navigateBackToFeed();
      }

      this.activeRail = 'mail';
      this.selectedPostId = postId;
      this.cursorId = postId;
      this.readIds.add(postId);
      this.renderRail();
      this.renderFolders();
      this.renderRibbon();
      this.renderMailList();
      this.renderReadingPane();
    }

    toggleRevealMedia(postId) {
      if (this.revealedMediaIds.has(postId)) {
        this.revealedMediaIds.delete(postId);
      } else {
        this.revealedMediaIds.add(postId);
      }
      this.renderReadingPane();
    }

    stepLightbox(delta) {
      if (!this.lightbox) return;
      const len = this.lightbox.images.length;
      if (!len) return;
      this.lightbox.index = (this.lightbox.index + delta + len) % len;
      this.renderModal();
    }

    handleAction(action, el, e) {
      switch (action) {
        case 'toggle-folders':
          this.folderCollapsed = !this.folderCollapsed;
          this.renderFolders();
          break;
        case 'clear-search': {
          this.searchQuery = '';
          const inp = this.root.querySelector('.to-search-input');
          if (inp) inp.value = '';
          el.style.display = 'none';
          this.renderMailList();
          break;
        }
        case 'menu-file':
          this.openDropdown(el, [
            { label: '重新同步貼文清單', onClick: () => { window.TO_CONTENT?.forceRescrape(); this.showToast('已同步最新郵件'); } },
            { label: '載入更多貼文', onClick: () => this.requestMoreFeedPosts() },
            { label: '切換至原版 Threads 介面', onClick: () => window.TO_CONTENT?.setEnabled(false) }
          ]);
          break;
        case 'menu-home':
          if (!this.bossMode && window.TO_PARSER && !window.TO_PARSER.isOnHomeFeed()) {
            this.goHomeFeed();
            return;
          }
          this.activeRail = 'mail';
          this.authorFilter = '';
          this.renderAll();
          break;
        case 'go-home-feed':
          this.goHomeFeed();
          break;
        case 'menu-view':
          this.openDropdown(el, [
            { label: `${this.settings.blurMedia ? '✓ ' : ''}預設模糊圖片與影片`, onClick: () => window.TO_CONTENT?.updateOption('blurMedia', !this.settings.blurMedia) },
            { label: `${this.settings.hoverPeek ? '✓ ' : ''}滑鼠懸停微預覽圖片`, onClick: () => window.TO_CONTENT?.updateOption('hoverPeek', !this.settings.hoverPeek) },
            { label: `${this.settings.externalPrefix ? '✓ ' : ''}主旨顯示 [外部郵件] 前綴`, onClick: () => window.TO_CONTENT?.updateOption('externalPrefix', !this.settings.externalPrefix) },
            { label: `${this.folderCollapsed ? '' : '✓ '}顯示左側資料夾窗格`, onClick: () => { this.folderCollapsed = !this.folderCollapsed; this.renderFolders(); } }
          ]);
          break;
        case 'menu-help':
          this.helpOpen = true;
          this.renderModal();
          break;
        case 'close-modal':
          if (el.classList.contains('to-modal-backdrop') && e.target !== el) return;
          this.helpOpen = false;
          this.lightbox = null;
          this.renderModal();
          break;
        case 'boss-toggle':
          this.toggleBossMode();
          break;
        case 'rail-switch': {
          const view = el.dataset.rail;
          if (view === 'boss') {
            this.toggleBossMode();
            return;
          }
          if (view === 'apps') {
            this.openDropdown(el, [
              { label: '切換回原版 Threads', onClick: () => window.TO_CONTENT?.setEnabled(false) },
              { label: '快速鍵說明', onClick: () => { this.helpOpen = true; this.renderModal(); } }
            ]);
            return;
          }
          this.activeRail = view;
          if (view === 'mail') {
            this.authorFilter = '';
            if (!this.bossMode && window.TO_PARSER && !window.TO_PARSER.isOnHomeFeed()) {
              this.goHomeFeed();
              return;
            }
          }
          this.renderAll();
          break;
        }
        case 'select-side':
          this.selectedSideId = el.dataset.sideId;
          this.renderMailList();
          this.renderReadingPane();
          break;
        case 'side-open': {
          const item = this.getSelectedSideItem();
          if (!item) break;
          const ok = window.TO_PARSER?.openSidebarItem(item.id);
          if (!ok) {
            this.showToast('項目已不在頁面上，請重新同步');
            break;
          }
          this.activeFolder = 'inbox';
          if (item.kind === 'suggested') {
            this.topicFilter = null;
            this.authorFilter = item.username;
          } else {
            this.authorFilter = '';
            this.topicFilter = { label: item.title, knownIds: new Set(this.feedOrder) };
          }
          this.renderAll();
          this.showToast(item.kind === 'suggested' ? `正在載入 ${item.username} 的郵件…` : `正在載入「${item.title}」相關郵件…`);
          setTimeout(() => window.TO_CONTENT?.forceRescrape(), 600);
          setTimeout(() => window.TO_CONTENT?.forceRescrape(), 1600);
          break;
        }
        case 'side-follow': {
          const item = this.getSelectedSideItem();
          if (!item) break;
          if (window.TO_PARSER?.followSidebarSuggestion(item.id)) {
            this.showToast(item.isFollowing ? '已更新追蹤狀態' : `已將 ${item.username} 加入連絡人`);
            setTimeout(() => window.TO_CONTENT?.forceRescrape(), 600);
          } else {
            this.showToast('找不到原始追蹤按鈕，請重新同步');
          }
          break;
        }
        case 'select-folder':
          this.activeRail = 'mail';
          this.activeFolder = el.dataset.folder;
          this.authorFilter = '';
          this.topicFilter = null;
          if (el.dataset.folder === 'inbox' && !this.bossMode && window.TO_PARSER && !window.TO_PARSER.isOnHomeFeed()) {
            this.goHomeFeed();
            return;
          }
          this.renderAll();
          break;
        case 'select-mail':
          this.selectPost(el.dataset.postId);
          break;
        case 'close-reading':
          if (this.navigatedDetailFromFeed && window.TO_PARSER?.getPostDetailIdFromUrl()) {
            this.navigatedDetailFromFeed = false;
            window.TO_PARSER.navigateBackToFeed();
          }
          if (this.bossMode) this.bossSelectedId = null;
          else this.selectedPostId = null;
          this.renderRibbon();
          this.renderMailList();
          this.renderReadingPane();
          break;
        case 'new-mail':
          this.activeRail = 'compose';
          this.renderReadingPane();
          break;
        case 'new-mail-menu':
          this.openDropdown(el, [
            { label: '開啟偽裝撰寫草稿（工作筆記）', onClick: () => { this.activeRail = 'compose'; this.renderReadingPane(); } },
            { label: '切換至原版 Threads 發文', onClick: () => { window.TO_CONTENT?.setEnabled(false); setTimeout(() => window.TO_PARSER?.triggerNativeCreate(), 200); } }
          ]);
          break;
        case 'quick-steps':
          this.openDropdown(el, [
            { label: '⚡ 立即同步 / 載入更多貼文', onClick: () => this.requestMoreFeedPosts() },
            { label: '🛡️ 立即啟用老闆鍵 (Esc)', onClick: () => this.toggleBossMode(true) },
            { label: '👁️ 切換全部圖片模糊設定', onClick: () => window.TO_CONTENT?.updateOption('blurMedia', !this.settings.blurMedia) },
            { label: '↩️ 暫時關閉 Outlook 模式', onClick: () => window.TO_CONTENT?.setEnabled(false) }
          ]);
          break;
        case 'mark-read-toggle': {
          const sel = this.getSelectedPost();
          if (this.bossMode) {
            this.showToast('已更新讀取狀態');
            return;
          }
          if (sel) {
            if (this.readIds.has(sel.id)) {
              this.readIds.delete(sel.id);
              this.showToast('已標記為未讀取');
            } else {
              this.readIds.add(sel.id);
              this.showToast('已標記為已讀取');
            }
          } else {
            this.getVisiblePosts().forEach((p) => this.readIds.add(p.id));
            this.showToast('已將目前清單全部標記為已讀取');
          }
          this.renderFolders();
          this.renderMailList();
          break;
        }
        case 'delete-selected': {
          const sel = this.getSelectedPost();
          if (!sel || this.bossMode) return;
          if (this.activeFolder === 'deleted') {
            this.deletedIds.delete(sel.id);
            this.showToast('已還原至收件匣');
          } else {
            this.deletedIds.add(sel.id);
            this.selectedPostId = null;
            this.showToast('已移至「已刪除的項目」');
          }
          this.renderAll();
          break;
        }
        case 'flag-selected': {
          const postId = el.dataset.postId || this.selectedPostId;
          if (!postId || this.bossMode) return;
          if (this.flaggedIds.has(postId)) {
            this.flaggedIds.delete(postId);
            this.showToast('已取消星號');
          } else {
            this.flaggedIds.add(postId);
            this.showToast('已加星號');
          }
          this.renderFolders();
          this.renderMailList();
          this.renderReadingPane();
          break;
        }
        case 'toggle-summary': {
          const postId = el.dataset.postId;
          if (this.summaryOpenIds.has(postId)) this.summaryOpenIds.delete(postId);
          else this.summaryOpenIds.add(postId);
          this.renderReadingPane();
          break;
        }
        case 'toggle-reveal-media':
          this.toggleRevealMedia(el.dataset.postId);
          break;
        case 'open-lightbox': {
          const postId = el.dataset.postId;
          const idx = Number(el.dataset.index || 0);
          const post = this.feedPosts.get(postId) ||
            Array.from(this.repliesByPostId.values()).flat().find((r) => r.id === postId);
          if (post && post.images?.length) {
            this.lightbox = { images: post.images, index: idx };
            this.renderModal();
          }
          break;
        }
        case 'lightbox-prev':
          e.stopPropagation();
          this.stepLightbox(-1);
          break;
        case 'lightbox-next':
          e.stopPropagation();
          this.stepLightbox(1);
          break;
        case 'like-post': {
          const postId = el.dataset.postId;
          if (this.bossMode) return;
          const res = window.TO_PARSER?.triggerAction(postId, 'like');
          if (res?.ok) {
            this.showToast('已同步讚狀態至 Threads');
            setTimeout(() => window.TO_CONTENT?.forceRescrape(), 350);
          } else {
            this.showToast('請確認已在 Threads 登入後再互動');
          }
          break;
        }
        case 'repost-post': {
          const postId = el.dataset.postId;
          if (this.bossMode) return;
          const res = window.TO_PARSER?.triggerAction(postId, 'repost');
          if (res?.ok) {
            this.showToast('已觸發 Threads 轉發');
            setTimeout(() => window.TO_CONTENT?.forceRescrape(), 400);
          } else {
            this.showToast('請先開啟原始貼文或登入 Threads');
          }
          break;
        }
        case 'load-replies': {
          const postId = el.dataset.postId;
          const post = this.feedPosts.get(postId);
          if (!post) return;
          if (this.expandedRepliesIds.has(postId) && this.repliesByPostId.has(postId)) {
            this.expandedRepliesIds.delete(postId);
            if (this.navigatedDetailFromFeed && window.TO_PARSER?.getPostDetailIdFromUrl() === postId) {
              this.navigatedDetailFromFeed = false;
              window.TO_PARSER.navigateBackToFeed();
            }
            this.renderReadingPane();
            return;
          }
          this.expandedRepliesIds.add(postId);
          if (window.TO_PARSER?.getPostDetailIdFromUrl() === postId) {
            window.TO_CONTENT?.forceRescrape();
            this.renderReadingPane();
            return;
          }
          this.loadingRepliesId = postId;
          this.navigatedDetailFromFeed = true;
          this.renderReadingPane();
          window.TO_PARSER?.navigateToPostDetail(post);
          setTimeout(() => {
            if (this.loadingRepliesId === postId) {
              this.loadingRepliesId = null;
              window.TO_CONTENT?.forceRescrape();
              this.renderReadingPane();
            }
          }, 4200);
          break;
        }
        case 'filter-author': {
          const author = el.dataset.author;
          this.authorFilter = this.authorFilter === author ? '' : author;
          this.activeRail = 'mail';
          this.renderAll();
          if (this.authorFilter) this.showToast(`僅顯示來自 ${author} 的郵件`);
          break;
        }
        case 'clear-author-filter':
          this.authorFilter = '';
          this.topicFilter = null;
          this.renderMailList();
          break;
        case 'list-refresh':
          this.requestMoreFeedPosts();
          window.TO_CONTENT?.forceRescrape();
          break;
        case 'list-filter':
          this.openDropdown(el, [
            { label: `${this.filterMode === 'all' ? '✓ ' : ''}全部郵件`, onClick: () => { this.filterMode = 'all'; this.renderMailList(); } },
            { label: `${this.filterMode === 'unread' ? '✓ ' : ''}僅顯示未讀取`, onClick: () => { this.filterMode = 'unread'; this.renderMailList(); } },
            { label: `${this.filterMode === 'media' ? '✓ ' : ''}僅顯示含附件 (圖片/影片)`, onClick: () => { this.filterMode = 'media'; this.renderMailList(); } }
          ]);
          break;
        case 'list-sort':
          this.openDropdown(el, [
            { label: `${this.sortMode === 'default' ? '✓ ' : ''}依原始時間順序`, onClick: () => { this.sortMode = 'default'; this.renderMailList(); } },
            { label: `${this.sortMode === 'likes' ? '✓ ' : ''}依熱門度 (讚數)`, onClick: () => { this.sortMode = 'likes'; this.renderMailList(); } },
            { label: `${this.sortMode === 'replies' ? '✓ ' : ''}依討論度 (回覆數)`, onClick: () => { this.sortMode = 'replies'; this.renderMailList(); } }
          ]);
          break;
        case 'toggle-autoload': {
          const on = this.settings.autoLoad === false;
          window.TO_CONTENT?.updateOption('autoLoad', on);
          this.showToast(on ? '已開啟滾輪自動載入' : '已關閉滾輪自動載入');
          break;
        }
        case 'load-more':
          this.requestMoreFeedPosts();
          break;
        case 'expand-sub-replies': {
          const replyId = el.dataset.replyId;
          const res = window.TO_PARSER?.triggerExpandSubReplies(replyId);
          if (res?.ok) {
            this.showToast('正在展開樓中樓回覆…');
            setTimeout(() => window.TO_CONTENT?.forceRescrape(), 450);
            setTimeout(() => window.TO_CONTENT?.forceRescrape(), 1300);
          } else {
            const replyObj = Array.from(this.repliesByPostId.values()).flat().find((r) => r.id === replyId);
            if (replyObj) {
              this.navigatedDetailFromFeed = true;
              this.loadingRepliesId = replyObj.id;
              this.selectedPostId = replyObj.id;
              window.TO_PARSER?.navigateToPostDetail(replyObj);
              this.showToast('正在開啟子討論串…');
            }
          }
          break;
        }
        case 'open-reply-thread': {
          const replyId = el.dataset.replyId;
          const replyObj = Array.from(this.repliesByPostId.values()).flat().find((r) => r.id === replyId);
          if (!replyObj) return;
          const inlineRes = window.TO_PARSER?.triggerExpandSubReplies(replyId);
          if (inlineRes?.ok) {
            this.showToast('正在展開子回覆…');
            setTimeout(() => window.TO_CONTENT?.forceRescrape(), 500);
            setTimeout(() => window.TO_CONTENT?.forceRescrape(), 1300);
            return;
          }
          this.navigatedDetailFromFeed = true;
          this.loadingRepliesId = replyObj.id;
          this.selectedPostId = replyObj.id;
          window.TO_PARSER?.navigateToPostDetail(replyObj);
          this.showToast('正在開啟此留言的子回覆串…');
          break;
        }
        case 'load-more-replies':
          window.TO_PARSER?.loadMoreReplies();
          this.showToast('正在載入更多回覆…');
          setTimeout(() => window.TO_CONTENT?.forceRescrape(), 700);
          setTimeout(() => window.TO_CONTENT?.forceRescrape(), 1700);
          break;
        case 'copy-link': {
          const url = el.dataset.url;
          if (url && navigator.clipboard) {
            navigator.clipboard.writeText(url).then(() => this.showToast('已複製貼文連結')).catch(() => {});
          }
          break;
        }
        case 'discard-compose':
          this.activeRail = 'mail';
          this.renderReadingPane();
          break;
        case 'save-draft':
          this.showToast('已將草稿儲存至「草稿」資料夾');
          break;
      }
    }

    openDropdown(anchorEl, items) {
      const rect = anchorEl.getBoundingClientRect();
      this.dropdown = {
        top: Math.min(window.innerHeight - 160, rect.bottom + 4),
        left: Math.min(window.innerWidth - 220, Math.max(8, rect.left)),
        items
      };
      this.renderDropdown();
    }

    showToast(msg) {
      if (!this.root) return;
      const el = this.root.querySelector('#to-toast');
      if (!el) return;
      el.textContent = msg;
      el.classList.add('show');
      clearTimeout(this.toastTimer);
      this.toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
    }

    renderAll() {
      if (!this.root) return;
      this._lastReadingFp = '';
      this._lastListFp = '';
      const searchInput = this.root.querySelector('.to-search-input');
      if (searchInput) {
        searchInput.placeholder = '搜尋 (/)';
      }
      const avatar = this.root.querySelector('#to-gm-avatar');
      if (avatar) {
        const acct = this.settings.accountEmail || 'work@company.com.tw';
        avatar.textContent = 'W';
        avatar.title = acct;
        const file = this.root.querySelector('#to-xl-file');
        if (file) file.textContent = `${acct}.xlsx - 已儲存`;
      }
      const badge = this.root.querySelector('#to-status-badge');
      if (badge) {
        badge.textContent = this.bossMode ? '工作模式 (Esc 返回)' : '已同步';
        badge.classList.toggle('boss-on', this.bossMode);
      }
      this.renderRail();
      this.renderRibbon();
      this.renderFolders();
      this.renderMailList();
      this.renderReadingPane();
      this.renderModal();
      this.renderDropdown();
    }

    renderRail() {
      const rail = this.root.querySelector('#to-app-rail');
      if (!rail) return;
      if (this.isGmail()) {
        // Gmail's right-hand side panel (Calendar / Keep / Tasks / Contacts).
        setHtml(rail, `
          <button class="to-rail-btn ${this.activeRail === 'calendar' ? 'active' : ''}" data-action="rail-switch" data-rail="calendar" title="日曆">${GM.railCalendar}</button>
          <button class="to-rail-btn" data-action="select-folder" data-folder="hot" title="Keep">${GM.railKeep}</button>
          <button class="to-rail-btn ${this.activeRail === 'todo' ? 'active' : ''}" data-action="rail-switch" data-rail="todo" title="Tasks">${GM.railTasks}</button>
          <button class="to-rail-btn ${this.activeRail === 'contacts' ? 'active' : ''}" data-action="rail-switch" data-rail="contacts" title="聯絡人">${GM.railContacts}</button>
          <div class="to-gm-rail-sep"></div>
          <button class="to-rail-btn" data-action="rail-switch" data-rail="apps" data-has-dropdown="1" title="取得外掛程式">${GM.plus}</button>
        `);
        return;
      }
      setHtml(rail, `
        <button class="to-rail-btn ${this.activeRail === 'mail' ? 'active' : ''}" data-action="rail-switch" data-rail="mail" title="郵件">${ICONS.mailRail}</button>
        <button class="to-rail-btn ${this.activeRail === 'calendar' ? 'active' : ''}" data-action="rail-switch" data-rail="calendar" title="行事曆">${ICONS.calendarRail}</button>
        <button class="to-rail-btn" data-action="rail-switch" data-rail="boss" title="Copilot / 老闆鍵 (Esc)">${ICONS.copilot}</button>
        <button class="to-rail-btn ${this.activeRail === 'contacts' ? 'active' : ''}" data-action="rail-switch" data-rail="contacts" title="連絡人">${ICONS.peopleRail}</button>
        <button class="to-rail-btn ${this.activeRail === 'todo' ? 'active' : ''}" data-action="rail-switch" data-rail="todo" title="To Do (已標記旗標)">${ICONS.todoRail}</button>
        <button class="to-rail-btn" data-action="select-folder" data-folder="hot" title="重點討論">${ICONS.notesRail}</button>
        <button class="to-rail-btn" data-action="select-folder" data-folder="external" title="OneDrive (含附件貼文)">${ICONS.cloudRail}</button>
        <div class="to-rail-spacer"></div>
        <button class="to-rail-btn" data-action="rail-switch" data-rail="apps" data-has-dropdown="1" title="更多應用程式與設定">${ICONS.appsRail}</button>
      `);
    }

    renderRibbon() {
      const row = this.root.querySelector('#to-ribbon-row');
      if (!row) return;
      const sel = this.getSelectedPost();
      const hasSel = Boolean(sel);
      const isFlagged = sel && !this.bossMode && this.flaggedIds.has(sel.id);

      setHtml(row, `
        <div class="to-ribbon">
          <div class="to-new-mail-group">
            <button class="to-new-mail-btn" data-action="new-mail">${ICONS.compose}<span>新郵件</span></button>
            <button class="to-new-mail-caret" data-action="new-mail-menu" data-has-dropdown="1" title="更多選項">${ICONS.caretDown}</button>
          </div>
          <div class="to-ribbon-sep"></div>
          <button class="to-ribbon-btn" data-action="delete-selected" ${hasSel ? '' : 'disabled'} title="${this.activeFolder === 'deleted' ? '還原項目' : '刪除 / 隱藏此貼文'}">${ICONS.trash}</button>
          <button class="to-ribbon-btn" data-action="delete-selected" ${hasSel ? '' : 'disabled'} title="封存">${ICONS.archive}</button>
          <button class="to-ribbon-btn" data-action="mark-read-toggle" title="清理">${ICONS.sweep}</button>
          <div class="to-ribbon-sep"></div>
          <button class="to-ribbon-btn" data-action="load-replies" data-post-id="${sel?.id || ''}" ${hasSel && !this.bossMode ? '' : 'disabled'} title="展開回覆串">${ICONS.reply}</button>
          <button class="to-ribbon-btn" data-action="repost-post" data-post-id="${sel?.id || ''}" ${hasSel && !this.bossMode ? '' : 'disabled'} title="轉寄 / 轉發">${ICONS.forward}</button>
          <div class="to-ribbon-sep"></div>
          <button class="to-ribbon-btn" data-action="quick-steps" data-has-dropdown="1">${ICONS.bolt}<span>快速步驟</span>${ICONS.caretDown}</button>
          <div class="to-ribbon-sep"></div>
          <button class="to-ribbon-btn" data-action="mark-read-toggle">${ICONS.markRead}<span>${hasSel ? '已讀取/未讀取' : '全部標記為已讀取'}</span></button>
          <button class="to-ribbon-btn ${isFlagged ? 'active' : ''}" data-action="flag-selected" data-post-id="${sel?.id || ''}" ${hasSel && !this.bossMode ? '' : 'disabled'} title="標記旗標">${isFlagged ? ICONS.flagFilled : ICONS.flag}</button>
          <div class="to-ribbon-sep"></div>
          <button class="to-ribbon-btn" data-action="list-refresh" title="同步最新郵件">${ICONS.refresh}<span>同步</span></button>
        </div>
        <button class="to-copilot-orb ${this.bossMode ? 'boss-active' : ''}" data-action="boss-toggle" title="Copilot / 老闆鍵 (Esc)">
          ${ICONS.copilot}
        </button>
      `);
    }

    renderFolders() {
      const pane = this.root.querySelector('#to-folder-pane');
      if (!pane) return;
      pane.classList.toggle('collapsed', this.folderCollapsed);

      const allActive = this.feedOrder
        .map((id) => this.feedPosts.get(id))
        .filter((p) => p && !this.deletedIds.has(p.id));

      const unreadCount = this.bossMode
        ? (window.TO_FAKE_EMAILS || []).filter((m) => m.unread).length
        : allActive.filter((p) => !this.readIds.has(p.id)).length;
      const mediaCount = this.bossMode ? 142 : allActive.filter((p) => p.hasMedia || p.linkCards.length > 0).length;
      const hotCount = this.bossMode ? 18 : allActive.filter((p) => this.flaggedIds.has(p.id) || p.likeCountNum >= 100 || p.hasReplyCountNum >= 20).length;
      const delCount = this.bossMode ? 6 : this.deletedIds.size;
      const accountLabel = escapeHtml(this.settings.accountEmail || 'work@company.com.tw');

      if (this.isGmail()) {
        const onMail = this.activeRail === 'mail';
        const nav = (opts) => `
          <button class="to-folder-item ${opts.active ? 'active' : ''} ${opts.bold ? 'bold' : ''}" data-action="${opts.action}" ${opts.attrs || ''}>
            ${opts.icon}
            <span class="to-folder-name">${opts.label}</span>
            <span class="to-folder-count">${opts.count || ''}</span>
          </button>`;
        const folder = (id) => `data-folder="${id}"`;
        setHtml(pane, `
          <button class="to-gm-compose" data-action="new-mail">${GM.pencil}<span>New issue</span></button>
          ${nav({ label: 'Open issues', icon: GM.inbox, action: 'select-folder', attrs: folder('inbox'), active: onMail && this.activeFolder === 'inbox', count: unreadCount, bold: unreadCount > 0 })}
          ${nav({ label: 'Starred', icon: GM.star, action: 'rail-switch', attrs: 'data-rail="todo"', active: this.activeRail === 'todo' })}
          ${nav({ label: 'Popular', icon: GM.clock, action: 'select-folder', attrs: folder('hot'), active: onMail && this.activeFolder === 'hot' })}
          ${nav({ label: 'Created by you', icon: GM.send, action: 'select-folder', attrs: folder('sent'), active: onMail && this.activeFolder === 'sent' })}
          ${nav({ label: 'Drafts', icon: GM.draft, action: 'new-mail', active: this.activeRail === 'compose', count: 1 })}
          ${nav({ label: 'Closed', icon: GM.trash, action: 'select-folder', attrs: folder('deleted'), active: onMail && this.activeFolder === 'deleted', count: delCount })}
          <div class="to-gm-labels-head"><span>Labels</span><button class="to-gm-iconbtn small" data-action="menu-view" data-has-dropdown="1" title="New label">${GM.plus}</button></div>
          ${nav({ label: 'priority: high', icon: GM.labelDot('#f28b82'), action: 'select-folder', attrs: folder('hot'), count: hotCount })}
          ${nav({ label: 'documentation', icon: GM.labelDot('#fdcfe8'), action: 'select-folder', attrs: folder('external'), active: onMail && this.activeFolder === 'external', count: mediaCount })}
          ${this.bossMode ? '' : nav({ label: 'discussion', icon: GM.labelDot('#aecbfa'), action: 'select-folder', attrs: folder('trending'), active: onMail && this.activeFolder === 'trending', count: this.sidebarTrending.length })}
          ${this.bossMode ? '' : nav({ label: 'good first issue', icon: GM.labelDot('#a8dab5'), action: 'select-folder', attrs: folder('suggested'), active: onMail && this.activeFolder === 'suggested', count: this.sidebarSuggested.length })}
          ${nav({ label: 'wontfix', icon: GM.labelDot('#8ab4f8'), action: 'boss-toggle', count: 5 })}
        `);
        return;
      }

      setHtml(pane, `
        <div class="to-folder-section-title">${ICONS.caretDown}<span>我的最愛</span></div>
        <button class="to-folder-item ${this.activeFolder === 'inbox' && this.activeRail === 'mail' ? 'active' : ''}" data-action="select-folder" data-folder="inbox">
          ${ICONS.inbox}
          <span class="to-folder-name">收件匣</span>
          <span class="to-folder-count">${unreadCount || ''}</span>
        </button>
        <button class="to-folder-item ${this.activeFolder === 'sent' ? 'active' : ''}" data-action="select-folder" data-folder="sent">
          ${ICONS.sent}
          <span class="to-folder-name">寄件備份</span>
        </button>
        <button class="to-folder-item ${this.activeFolder === 'deleted' ? 'active' : ''}" data-action="select-folder" data-folder="deleted">
          ${ICONS.trash}
          <span class="to-folder-name">已刪除的項目</span>
          <span class="to-folder-count">${delCount || ''}</span>
        </button>
        <button class="to-folder-item ${this.activeFolder === 'hot' ? 'active' : ''}" data-action="select-folder" data-folder="hot">
          ${ICONS.folder}
          <span class="to-folder-name">01_重點追蹤</span>
          <span class="to-folder-count">${hotCount || ''}</span>
        </button>
        <button class="to-folder-item ${this.activeFolder === 'external' ? 'active' : ''}" data-action="select-folder" data-folder="external">
          ${ICONS.folderPink}
          <span class="to-folder-name">02_專案通知</span>
          <span class="to-folder-count">${mediaCount || ''}</span>
        </button>
        ${this.bossMode ? '' : `
        <button class="to-folder-item ${this.activeFolder === 'trending' ? 'active' : ''}" data-action="select-folder" data-folder="trending">
          ${ICONS.folder}
          <span class="to-folder-name">03_最新趨勢話題</span>
          <span class="to-folder-count">${this.sidebarTrending.length || ''}</span>
        </button>
        <button class="to-folder-item ${this.activeFolder === 'suggested' ? 'active' : ''}" data-action="select-folder" data-folder="suggested">
          ${ICONS.folder}
          <span class="to-folder-name">04_追蹤建議</span>
          <span class="to-folder-count">${this.sidebarSuggested.length || ''}</span>
        </button>`}

        <div class="to-folder-divider"></div>

        <div class="to-folder-section-title">${ICONS.caretDown}<span title="${accountLabel}">${accountLabel}</span></div>
        <button class="to-folder-item ${this.activeFolder === 'inbox' && this.activeRail === 'mail' ? 'active' : ''}" data-action="select-folder" data-folder="inbox">
          ${ICONS.inbox}
          <span class="to-folder-name">收件匣</span>
          <span class="to-folder-count">${unreadCount || ''}</span>
        </button>
        <button class="to-folder-item ${this.activeRail === 'compose' ? 'active' : ''}" data-action="new-mail">
          ${ICONS.draft}
          <span class="to-folder-name">草稿</span>
          <span class="to-folder-count muted">[1]</span>
        </button>
        <button class="to-folder-item ${this.activeFolder === 'sent' ? 'active' : ''}" data-action="select-folder" data-folder="sent">
          ${ICONS.sent}
          <span class="to-folder-name">寄件備份</span>
        </button>
        <button class="to-folder-item ${this.activeFolder === 'deleted' ? 'active' : ''}" data-action="select-folder" data-folder="deleted">
          ${ICONS.trash}
          <span class="to-folder-name">已刪除的項目</span>
          <span class="to-folder-count">${delCount || ''}</span>
        </button>
        <button class="to-folder-item" data-action="boss-toggle">
          ${ICONS.folder}
          <span class="to-folder-name">00_系統公告</span>
          <span class="to-folder-count muted">5</span>
        </button>
      `);
    }

    renderMailList() {
      const header = this.root.querySelector('#to-list-header');
      const scrollEl = this.root.querySelector('#to-list-scroll');
      if (!header || !scrollEl) return;
      this.updateFormulaBar();
      if (this.bossMode) {
        this.bossSelectedId = null;
        setHtml(header, this.buildGmailHeaderHtml());
        setHtml(scrollEl, this.buildBossSheetHtml());
        return;
      }

      const folderTitles = {
        inbox: '收件匣',
        external: '02_專案通知',
        hot: '01_重點追蹤',
        trending: '03_最新趨勢話題',
        suggested: '04_追蹤建議',
        sent: '寄件備份',
        deleted: '已刪除的項目'
      };
      const titleText =
        this.activeRail === 'todo' ? '已標記旗標' :
        this.activeRail === 'contacts' ? '聯絡人清單' :
        this.authorFilter ? `@${this.authorFilter}` :
        this.topicFilter ? `# ${this.topicFilter.label}` :
        folderTitles[this.activeFolder] || '收件匣';

      setHtml(header, this.isGmail() ? this.buildGmailHeaderHtml(titleText) : `
        <div class="to-list-title-wrap">
          <span class="to-list-title">${escapeHtml(titleText)}</span>
          ${ICONS.star}
          ${this.authorFilter || this.topicFilter ? `<button class="to-outline-btn" data-action="clear-author-filter" style="height:22px;font-size:11px">全部</button>` : ''}
        </div>
        <div class="to-list-actions">
          <button class="to-icon-btn" data-action="list-refresh" title="載入最新/更多郵件">${ICONS.refresh}</button>
          <button class="to-icon-btn ${this.filterMode !== 'all' ? 'active' : ''}" data-action="list-filter" data-has-dropdown="1" title="篩選郵件">${ICONS.filter}</button>
          <button class="to-icon-btn ${this.sortMode !== 'default' ? 'active' : ''}" data-action="list-sort" data-has-dropdown="1" title="排序方式">${ICONS.sort}</button>
        </div>
      `);

      if (this.isSideFolder()) {
        const items = this.getSideItems();
        if (!items.length) {
          setHtml(scrollEl, `
            <div class="to-empty-list">
              <div>${this.activeFolder === 'trending' ? '尚未同步到趨勢話題' : '尚未同步到追蹤建議'}</div>
              <div style="margin-top:8px;font-size:12px;color:var(--to-text-muted)">請回到「收件匣」首頁並將視窗放寬，Threads 才會載入右側資訊</div>
            </div>
          `);
          return;
        }
        patchKeyedChildren(scrollEl, items.map((it) => {
          const isSelected = it.id === this.selectedSideId;
          const sender = it.kind === 'trending' ? it.title : it.username;
          const subject = it.kind === 'trending' ? it.summary : (it.displayName || it.username);
          const preview = it.kind === 'trending' ? '' : it.bio;
          const meta = it.kind === 'trending' ? it.countLabel : (it.isFollowing ? '追蹤中' : it.followersLabel);
          return {
            key: it.id,
            html: `
              <div class="to-mail-row ${isSelected ? 'selected' : ''}" data-action="select-side" data-side-id="${escapeHtml(it.id)}">
                <div class="to-mail-chevron">${ICONS.caretRight}</div>
                <div class="to-mail-content">
                  <div class="to-mail-top">
                    <span class="to-mail-sender">${escapeHtml(sender)}</span>
                  </div>
                  <div class="to-mail-mid">
                    <span class="to-mail-subject">${escapeHtml(subject)}</span>
                    <span class="to-mail-time">${escapeHtml(meta)}</span>
                  </div>
                  ${preview ? `<div class="to-mail-preview">${escapeHtml(preview)}</div>` : ''}
                </div>
              </div>
            `
          };
        }));
        return;
      }

      if (this.activeRail === 'contacts' && !this.bossMode) {
        const authors = new Map();
        for (const id of this.feedOrder) {
          const p = this.feedPosts.get(id);
          if (!p) continue;
          authors.set(p.author, (authors.get(p.author) || 0) + 1);
        }
        const entries = Array.from(authors.entries());
        setHtml(scrollEl, entries.length
          ? entries.map(([name, cnt]) => `
              <div class="to-mail-row" data-action="filter-author" data-author="${escapeHtml(name)}">
                <div class="to-reply-avatar" style="background:${this.feedPosts.get(this.feedOrder.find(i => this.feedPosts.get(i)?.author === name))?.avatarColor || '#1b4d7a'}">${escapeHtml((name[0] || 'U').toUpperCase())}</div>
                <div class="to-mail-content">
                  <div class="to-mail-top">
                    <span class="to-mail-sender">${escapeHtml(name)}</span>
                    <span class="to-mail-time">${cnt} 封</span>
                  </div>
                  <div class="to-mail-preview">${escapeHtml(name)}@threads.mail</div>
                </div>
              </div>
            `).join('')
          : `<div class="to-empty-list">尚未同步到任何聯絡人</div>`);
        return;
      }

      const posts = this.getVisiblePosts();
      if (!posts.length) {
        setHtml(scrollEl, `
          <div class="to-empty-list">
            <div>${this.feedOrder.length === 0 ? '正在從伺服器同步郵件中…' : '此資料夾目前沒有符合條件的郵件'}</div>
            <div style="margin-top:12px">
              <button class="to-load-more-btn" data-action="load-more">重新同步 / 載入更多</button>
            </div>
          </div>
        `);
        return;
      }

      const bucketsOrder = ['今天', '昨天', '本週', '更早'];
      const normBucket = (p) => (bucketsOrder.includes(p.bucket) ? p.bucket : '今天');

      // groups: [{ bucket, items }]
      let groups;
      if (!this.bossMode && this.sortMode === 'default') {
        // Feed order ("stack"): Threads' For-you feed isn't chronological, so
        // fixed date buckets would insert newly loaded posts into the top
        // groups and shove the whole list around. Keep feed order and start a
        // new header only when the bucket changes, so new posts append at the end.
        groups = [];
        for (const p of posts) {
          const b = normBucket(p);
          const last = groups[groups.length - 1];
          if (last && last.bucket === b) last.items.push(p);
          else groups.push({ bucket: b, items: [p] });
        }
      } else {
        const grouped = new Map(bucketsOrder.map((b) => [b, []]));
        for (const p of posts) grouped.get(normBucket(p)).push(p);
        groups = bucketsOrder
          .map((b) => ({ bucket: b, items: grouped.get(b) }))
          .filter((g) => g.items.length);
      }

      const selectedId = this.bossMode ? this.bossSelectedId : this.selectedPostId;
      const isOffHome = !this.bossMode && Boolean(window.TO_PARSER && !window.TO_PARSER.isOnHomeFeed());
      const blocks = [];

      if (isOffHome) {
        blocks.push({
          key: 'banner',
          html: `
          <div class="to-subpage-banner">
            <span>目前位於單一討論串／子頁面</span>
            <button class="to-subpage-btn" data-action="go-home-feed">返回收件匣載入全部</button>
          </div>
        `
        });
      }

      const gmail = this.isGmail();
      for (const { bucket: bucketName, items } of groups) {
        // Gmail's inbox has no date group headers.
        if (!gmail) {
          // Keyed by the first post of the group so the header node survives appends.
          blocks.push({
            key: `h:${bucketName}:${items[0].id}`,
            html: `<div class="to-bucket-header">${ICONS.caretDown}<span>${bucketName}</span></div>`
          });
        }

        for (const p of items) {
          if (gmail) {
            blocks.push({ key: `p:${p.id}`, html: this.buildGmailRowHtml(p, p.id === selectedId) });
            continue;
          }
          const isUnread = p.isBossMock ? Boolean(p.unread) : !this.readIds.has(p.id);
          const isSelected = p.id === selectedId;
          const isFlagged = !p.isBossMock && this.flaggedIds.has(p.id);
          const subject = this.formatSubject(p);

          blocks.push({
            key: `p:${p.id}`,
            html: `
            <div class="to-mail-row ${isUnread ? 'unread' : ''} ${isSelected ? 'selected' : ''}" data-action="select-mail" data-post-id="${escapeHtml(p.id)}">
              <div class="to-mail-chevron">${ICONS.caretRight}</div>
              <div class="to-mail-content">
                <div class="to-mail-top">
                  <span class="to-mail-sender">${escapeHtml(p.author)}</span>
                  <span class="to-mail-badges">
                    ${p.hasMedia ? ICONS.clip : ''}
                    ${isFlagged ? ICONS.flagFilled : ''}
                  </span>
                </div>
                <div class="to-mail-mid">
                  <span class="to-mail-subject">${escapeHtml(subject)}</span>
                  <span class="to-mail-time">${escapeHtml(p.timeLabel)}</span>
                </div>
                <div class="to-mail-preview">${escapeHtml(p.preview)}</div>
              </div>
            </div>
          `
          });
        }
      }

      if (!this.bossMode) {
        blocks.push({
          key: 'footer',
          html: `
          <div class="to-list-footer">
            <button class="to-load-more-btn" data-action="${isOffHome ? 'go-home-feed' : 'load-more'}">
              ${
                this.loadingMore
                  ? '正在載入更多列…'
                  : isOffHome
                    ? '返回「收件匣」載入其他郵件'
                    : '載入更多列'
              }
            </button>
          </div>
        `
        });
      }

      // Patch rows in place instead of rewriting innerHTML: appended posts are
      // just inserted at the end, so scroll position / momentum is untouched.
      patchKeyedChildren(scrollEl, blocks);
    }

    renderReadingPane() {
      const pane = this.root.querySelector('#to-reading-pane');
      if (!pane) return;

      if (this.activeRail === 'calendar') {
        const fp = 'rail:calendar';
        if (this._lastReadingFp === fp) return;
        this._lastReadingFp = fp;
        pane.classList.remove('empty-wallpaper');
        const items = window.TO_FAKE_CALENDAR || [];
        pane.innerHTML = `
          <div class="to-reading-card">
            <div class="to-reading-subject-bar">
              <div class="to-reading-subject">今日行事曆排程 — ${new Date().toLocaleDateString('zh-TW', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' })}</div>
            </div>
            <div class="to-calendar-view">
              ${items.map((ev) => `
                <div class="to-cal-item">
                  <div class="to-cal-bar" style="background:${ev.color}"></div>
                  <div>
                    <div style="font-size:12px;color:var(--to-text-muted)">${escapeHtml(ev.time)}</div>
                    <div style="font-size:14.5px;font-weight:600;margin:2px 0">${escapeHtml(ev.title)}</div>
                    <div style="font-size:12.5px;color:var(--to-text-secondary)">${escapeHtml(ev.location)}</div>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        `;
        return;
      }

      if (this.activeRail === 'compose') {
        const fp = 'rail:compose';
        if (this._lastReadingFp === fp) return;
        this._lastReadingFp = fp;
        pane.classList.remove('empty-wallpaper');
        pane.innerHTML = `
          <div class="to-reading-card">
            <div class="to-reading-subject-bar" style="display:flex;justify-content:space-between;align-items:center">
              <div class="to-reading-subject">新郵件草稿</div>
              <div style="display:flex;gap:8px">
                <button class="to-outline-btn" data-action="save-draft">儲存草稿</button>
                <button class="to-outline-btn" data-action="discard-compose">關閉</button>
              </div>
            </div>
            <div class="to-compose-view">
              <div class="to-compose-field"><label>收件者</label><input type="text" placeholder="輸入收件者信箱..." /></div>
              <div class="to-compose-field"><label>副本</label><input type="text" placeholder="選填" /></div>
              <div class="to-compose-field"><label>主旨</label><input type="text" placeholder="新增主旨" /></div>
              <textarea class="to-compose-textarea" placeholder="在此輸入郵件內容或工作筆記..."></textarea>
            </div>
          </div>
        `;
        return;
      }

      if (this.isSideFolder()) {
        const item = this.getSelectedSideItem();
        const fp = item ? `side:${JSON.stringify(item)}` : 'empty';
        if (this._lastReadingFp === fp) return;
        this._lastReadingFp = fp;
        if (!item) {
          pane.classList.add('empty-wallpaper');
          pane.innerHTML = '';
          return;
        }
        pane.classList.remove('empty-wallpaper');
        const isTopic = item.kind === 'trending';
        const name = isTopic ? '趨勢摘要通知' : item.username;
        const letter = isTopic ? '#' : item.avatarLetter;
        const color = isTopic ? '#1e6091' : item.avatarColor;
        const subject = isTopic ? item.title : `連絡人建議：${item.displayName || item.username}`;
        const body = isTopic
          ? `<p>${escapeHtml(item.summary || '（無摘要）')}</p><p style="color:var(--to-text-muted)">${escapeHtml(item.countLabel)}</p>`
          : `<p><b>${escapeHtml(item.displayName || item.username)}</b> (@${escapeHtml(item.username)})</p>
             ${item.bio ? `<p style="white-space:pre-line">${escapeHtml(item.bio)}</p>` : ''}
             ${item.followersLabel ? `<p style="color:var(--to-text-muted)">${escapeHtml(item.followersLabel)}</p>` : ''}`;
        pane.innerHTML = `
          <div class="to-reading-card">
            <div class="to-reading-subject-bar">
              <div class="to-reading-subject-line">
                <span class="to-reading-subject">${escapeHtml(subject)}</span>
              </div>
            </div>
            <div class="to-reading-scroll">
              <div class="to-sender-card">
                <div class="to-sender-header">
                  <div class="to-sender-left">
                    <div class="to-avatar-circle" style="background:${color}">${escapeHtml(letter)}</div>
                    <div class="to-sender-meta">
                      <div class="to-sender-name-row">
                        <span class="to-sender-name">${escapeHtml(name)}</span>
                        ${isTopic ? '' : `<span class="to-sender-email">&lt;${escapeHtml(item.username)}@threads.mail&gt;</span>`}
                      </div>
                    </div>
                  </div>
                </div>
                <div class="to-email-body">
                  ${body}
                  <div style="display:flex;gap:8px;margin-top:16px">
                    <button class="to-outline-btn" data-action="side-open">${isTopic ? '載入相關郵件' : '檢視此寄件者的郵件'}</button>
                    ${isTopic ? '' : `<button class="to-outline-btn" data-action="side-follow">${item.isFollowing ? '追蹤中 ✓' : '加入連絡人 (追蹤)'}</button>`}
                  </div>
                </div>
              </div>
            </div>
          </div>
        `;
        return;
      }

      const post = this.getSelectedPost();
      if (!post) {
        const fp = 'empty';
        if (this._lastReadingFp === fp) return;
        this._lastReadingFp = fp;
        pane.classList.add('empty-wallpaper');
        pane.innerHTML = '';
        return;
      }

      const subject = this.formatSubject(post);
      const recipient = escapeHtml(this.settings.recipientName || '目前使用者');

      if (post.isBossMock) {
        const fp = `boss:${post.id}:${recipient}`;
        if (this._lastReadingFp === fp) return;
        this._lastReadingFp = fp;
        pane.classList.remove('empty-wallpaper');
        pane.innerHTML = `
          <div class="to-reading-card">
            <div class="to-reading-subject-bar">
              <div class="to-reading-subject-line">
                <span class="to-reading-subject">${escapeHtml(subject)}</span>
                <button class="to-summary-pill" data-action="boss-toggle">${ICONS.summary}<span>摘要</span></button>
              </div>
            </div>
            <div class="to-reading-scroll">
              <div class="to-sender-card">
                <div class="to-sender-header">
                  <div class="to-sender-left">
                    <div class="to-avatar-circle" style="background:${post.avatarColor}">${escapeHtml(post.avatarLetter)}</div>
                    <div class="to-sender-meta">
                      <div class="to-sender-name-row">
                        <span class="to-sender-name">${escapeHtml(post.author)}</span>
                        <span class="to-sender-email">&lt;${escapeHtml(post.email)}&gt;</span>
                      </div>
                      <div class="to-recipient-row">
                        <span>收件者:</span>
                        <span class="to-online-dot"></span>
                        <span>${recipient}</span>
                      </div>
                    </div>
                  </div>
                  <div class="to-sender-right">
                    <div class="to-mail-actions-row">
                      <button class="to-action-pill" title="反應">${ICONS.smile}</button>
                      <button class="to-action-pill" title="回覆">${ICONS.reply}</button>
                      <button class="to-action-pill" title="轉寄">${ICONS.forward}</button>
                      <button class="to-action-pill" data-action="close-reading" title="關閉預覽窗格">${ICONS.close}</button>
                    </div>
                    <div class="to-sender-date">${escapeHtml(post.fullTimeLabel)}</div>
                  </div>
                </div>
                ${post.blockedBanner ? `
                  <div class="to-blocked-banner">
                    <div class="to-blocked-banner-left">${ICONS.info}<span>已封鎖影像和指令碼。</span></div>
                    <div class="to-blocked-banner-btns">
                      <button class="to-outline-btn">顯示內容</button>
                      <button class="to-outline-btn">報告 ${ICONS.caretDown}</button>
                    </div>
                  </div>
                ` : ''}
                ${post.bodyHtml}
              </div>
            </div>
          </div>
        `;
        return;
      }

      const isRevealed = !this.settings.blurMedia || this.revealedMediaIds.has(post.id);
      const isSummaryOpen = this.summaryOpenIds.has(post.id);
      const isFlagged = this.flaggedIds.has(post.id);
      const replies = this.repliesByPostId.get(post.id) || [];
      const isRepliesOpen = this.expandedRepliesIds.has(post.id);
      const isLoadingReplies = this.loadingRepliesId === post.id;

      const replySig = isRepliesOpen
        ? replies.map((r) => `${r.id}:${r.replyDepth}:${r.likeCount}:${r.isLiked}:${r.hasExpandReplies}:${r.linkCards?.length || 0}`).join('|')
        : '';
      const readingFp = [
        post.id,
        subject,
        recipient,
        post.bodyText,
        post.images.map((i) => i.src).join(','),
        post.videos.map((v) => v.src).join(','),
        (post.linkCards || []).map((c) => c.url).join(','),
        post.likeCount,
        post.replyCount,
        post.repostCount,
        post.isLiked,
        isRevealed,
        this.settings.hoverPeek,
        isSummaryOpen,
        isFlagged,
        isRepliesOpen,
        isLoadingReplies,
        replySig
      ].join('§');

      if (this._lastReadingFp === readingFp) return;
      this._lastReadingFp = readingFp;
      pane.classList.remove('empty-wallpaper');

      const prevReadingScrollEl = pane.querySelector('.to-reading-scroll');
      const prevReadingScrollTop =
        prevReadingScrollEl && this._lastRenderedReadingId === post.id
          ? prevReadingScrollEl.scrollTop
          : 0;
      this._lastRenderedReadingId = post.id;
      const postHasLinkThumbs = (post.linkCards || []).some((c) => Boolean(c.thumb));
      const repliesHaveVisualMedia = replies.some(
        (r) => r.hasMedia || (r.linkCards || []).some((c) => Boolean(c.thumb))
      );
      const showMediaBanner = post.hasMedia || postHasLinkThumbs || (isRepliesOpen && repliesHaveVisualMedia);

      const mediaSummaryParts = [];
      if (post.images.length) mediaSummaryParts.push(`${post.images.length} 張圖片`);
      if (post.videos.length) mediaSummaryParts.push(`${post.videos.length} 段影片`);
      if (postHasLinkThumbs || (isRepliesOpen && repliesHaveVisualMedia)) {
        mediaSummaryParts.push('外部縮圖／回覆附件');
      }

      pane.innerHTML = `
        <div class="to-reading-card">
          <div class="to-reading-subject-bar">
            <button class="to-xl-back" data-action="close-reading">${XL.comment} 註解 <span>✕</span></button>
            <div class="to-reading-subject-line">
              <span class="to-reading-subject">${escapeHtml(subject)}</span>
              <button class="to-summary-pill" data-action="toggle-summary" data-post-id="${escapeHtml(post.id)}">
                ${ICONS.summary}<span>摘要</span>
              </button>
            </div>
            ${isSummaryOpen ? `
              <div class="to-summary-box">
                <span>👍 讚數：<strong>${escapeHtml(post.likeCount || '0')}</strong></span>
                <span>💬 回覆：<strong>${escapeHtml(post.replyCount || '0')}</strong></span>
                <span>🔁 轉發：<strong>${escapeHtml(post.repostCount || '0')}</strong></span>
                ${post.topicTag ? `<span>🏷️ 分類：<strong>${escapeHtml(post.topicTag)}</strong></span>` : ''}
                <a href="${escapeHtml(post.url)}" target="_blank" rel="noopener noreferrer">開啟原文 ↗</a>
              </div>
            ` : ''}
          </div>

          <div class="to-reading-scroll">
            <div class="to-sender-card">
              <div class="to-sender-header">
                <div class="to-sender-left">
                  <div class="to-avatar-circle" style="background:${post.avatarColor}">${escapeHtml(post.avatarLetter)}</div>
                  <div class="to-sender-meta">
                    <div class="to-sender-name-row">
                      <button class="to-sender-name" data-action="filter-author" data-author="${escapeHtml(post.author)}" title="篩選此作者的貼文">${escapeHtml(post.author)}</button>
                      <span class="to-sender-email">&lt;${escapeHtml(post.email)}&gt;</span>
                    </div>
                    <div class="to-recipient-row">
                      <span>收件者:</span>
                      <span class="to-online-dot"></span>
                      <span>${recipient}</span>
                    </div>
                  </div>
                </div>
                <div class="to-sender-right">
                  <div class="to-mail-actions-row">
                    <button class="to-action-pill ${post.isLiked ? 'liked' : ''}" data-action="like-post" data-post-id="${escapeHtml(post.id)}" title="按讚">
                      ${ICONS.smile}${post.likeCount ? `<span>${escapeHtml(post.likeCount)}</span>` : ''}
                    </button>
                    <button class="to-action-pill" data-action="load-replies" data-post-id="${escapeHtml(post.id)}" title="留言">
                      ${ICONS.reply}${post.replyCount ? `<span>${escapeHtml(post.replyCount)}</span>` : ''}
                    </button>
                    <button class="to-action-pill" data-action="repost-post" data-post-id="${escapeHtml(post.id)}" title="轉發">
                      ${ICONS.forward}${post.repostCount ? `<span>${escapeHtml(post.repostCount)}</span>` : ''}
                    </button>
                    <button class="to-action-pill ${isFlagged ? 'flagged' : ''}" data-action="flag-selected" data-post-id="${escapeHtml(post.id)}" title="標記旗標">
                      ${isFlagged ? ICONS.flagFilled : ICONS.flag}
                    </button>
                    <button class="to-action-pill" data-action="copy-link" data-url="${escapeHtml(post.url)}" title="複製連結">
                      ${ICONS.external}
                    </button>
                    <button class="to-action-pill" data-action="close-reading" title="關閉預覽窗格 (返回桌布)">
                      ${ICONS.close}
                    </button>
                  </div>
                  <div class="to-sender-date">${escapeHtml(post.fullTimeLabel)}</div>
                </div>
              </div>

              ${showMediaBanner ? `
                <div class="to-blocked-banner">
                  <div class="to-blocked-banner-left">
                    ${ICONS.info}
                    <span>${isRevealed ? `已顯示附件內容（${mediaSummaryParts.join('、')}）。` : `已封鎖影像和指令碼。（含 ${mediaSummaryParts.join('、')}，按空白鍵或點擊顯示）`}</span>
                  </div>
                  <div class="to-blocked-banner-btns">
                    <button class="to-outline-btn" data-action="toggle-reveal-media" data-post-id="${escapeHtml(post.id)}">
                      ${isRevealed ? '隱藏內容' : '顯示內容'}
                    </button>
                    ${post.images.length ? `
                      <button class="to-outline-btn" data-action="open-lightbox" data-post-id="${escapeHtml(post.id)}" data-index="0">
                        燈箱檢視
                      </button>
                    ` : ''}
                  </div>
                </div>
              ` : ''}

              <div class="to-email-body">
                ${post.topicTag ? `<div><span class="to-tag-pill"># ${escapeHtml(post.topicTag)}</span></div>` : ''}
                <div class="to-email-text">${post.bodyText ? linkifyText(post.bodyText) : '<span style="color:var(--to-text-muted)">（此貼文無文字內容）</span>'}</div>
                ${this.renderMediaHtml(post, isRevealed, post.id)}
                ${this.renderQuotedHtml(post.quotedPost, isRevealed, post.id)}
                ${this.renderLinkCardsHtml(post.linkCards, isRevealed)}

                <div class="to-thread-controls">
                  <button class="to-thread-btn" data-action="load-replies" data-post-id="${escapeHtml(post.id)}">
                    ${ICONS.reply}
                    <span>${
                      isLoadingReplies
                        ? '正在載入回覆…'
                        : isRepliesOpen && replies.length
                          ? `收合回覆 (${replies.length})`
                          : `顯示回覆${post.replyCount ? ` (${escapeHtml(post.replyCount)})` : ''}`
                    }</span>
                  </button>
                  <a href="${escapeHtml(post.url)}" target="_blank" rel="noopener noreferrer" style="font-size:12px;color:var(--to-text-muted)">開啟原文 ↗</a>
                </div>
              </div>
            </div>

            ${isRepliesOpen ? this.renderRepliesHtml(replies, isLoadingReplies, isRevealed, post.id) : ''}
          </div>
        </div>
      `;

      const nextReadingScrollEl = pane.querySelector('.to-reading-scroll');
      if (nextReadingScrollEl && prevReadingScrollTop > 0) {
        nextReadingScrollEl.scrollTop = prevReadingScrollTop;
      }
    }

    renderMediaHtml(post, isRevealed, revealTargetId) {
      if (!post.images?.length && !post.videos?.length) return '';
      const blurClass = isRevealed ? '' : `blurred ${this.settings.hoverPeek ? 'hover-peek' : ''}`;
      const revealId = revealTargetId || post.id;

      const imgHtml = (post.images || []).map((img, idx) => `
        <div class="to-media-item ${blurClass}"
             data-action="${isRevealed ? 'open-lightbox' : 'toggle-reveal-media'}"
             data-post-id="${escapeHtml(isRevealed ? post.id : revealId)}"
             data-index="${idx}"
             title="${isRevealed ? '點擊放大檢視 (← → 切換)' : '點擊解除模糊'}">
          <img src="${escapeHtml(img.src)}" alt="${escapeHtml(img.alt)}" loading="lazy" />
          ${!isRevealed ? `<div class="to-media-badge"><span>圖片附件 #${idx + 1}（點擊顯示）</span></div>` : ''}
        </div>
      `).join('');

      const vidHtml = (post.videos || []).map((v, idx) => `
        <div class="to-media-item ${blurClass}"
             ${!isRevealed ? `data-action="toggle-reveal-media" data-post-id="${escapeHtml(revealId)}"` : ''}>
          ${v.src
            ? `<video src="${escapeHtml(v.src)}" ${v.poster ? `poster="${escapeHtml(v.poster)}"` : ''} controls muted playsinline preload="metadata"></video>`
            : `<img src="${escapeHtml(v.poster)}" alt="影片縮圖" loading="lazy" />`
          }
          ${!isRevealed ? `<div class="to-media-badge"><span>影片附件 #${idx + 1}（預設靜音）</span></div>` : ''}
        </div>
      `).join('');

      return `<div class="to-media-grid">${imgHtml}${vidHtml}</div>`;
    }

    renderQuotedHtml(quoted, isRevealed, revealTargetId) {
      if (!quoted) return '';
      return `
        <div class="to-quoted-card">
          <div class="to-quoted-meta">
            轉寄自 <strong>${escapeHtml(quoted.author)}</strong> &lt;${escapeHtml(quoted.email)}&gt; · ${escapeHtml(quoted.fullTimeLabel)}
          </div>
          <div class="to-email-text">${linkifyText(quoted.bodyText || '（引用內容）')}</div>
          ${this.renderMediaHtml(quoted, isRevealed, revealTargetId)}
        </div>
      `;
    }

    renderLinkCardsHtml(cards, isRevealed = true) {
      if (!cards?.length) return '';
      const blurClass = isRevealed ? '' : `blurred ${this.settings.hoverPeek ? 'hover-peek' : ''}`;
      return cards.map((c) => `
        <a class="to-link-card" href="${escapeHtml(c.url)}" target="_blank" rel="noopener noreferrer">
          ${c.thumb ? `
            <div class="to-link-card-thumb ${blurClass}">
              <img src="${escapeHtml(c.thumb)}" alt="" loading="lazy" />
            </div>
          ` : ''}
          <div class="to-link-card-info">
            <div class="to-link-card-domain">${escapeHtml(c.domain)}</div>
            <div class="to-link-card-title">${escapeHtml(c.title)}</div>
            ${c.subtitle ? `<div class="to-link-card-sub">${escapeHtml(c.subtitle)}</div>` : ''}
          </div>
        </a>
      `).join('');
    }

    renderRepliesHtml(replies, isLoading, isRevealed, rootPostId) {
      if (isLoading && !replies.length) {
        return `<div class="to-replies-section"><div class="to-reply-card" style="color:var(--to-text-muted)">正在從伺服器擷取郵件回覆串，請稍候…</div></div>`;
      }
      if (!replies.length) {
        return `<div class="to-replies-section"><div class="to-reply-card" style="color:var(--to-text-muted)">目前尚無可顯示的回覆內容。</div></div>`;
      }

      return `
        <div class="to-replies-section">
          ${replies.map((r) => `
            <div class="to-reply-card ${r.replyDepth > 0 ? 'nested' : ''}">
              ${r.replyDepth > 0 && r.parentAuthor ? `
                <div class="to-reply-parent-hint">↳ 回覆 @${escapeHtml(r.parentAuthor)}</div>
              ` : ''}
              <div class="to-reply-header">
                <div class="to-reply-author">
                  <span class="to-reply-avatar" style="background:${r.avatarColor}">${escapeHtml(r.avatarLetter)}</span>
                  <div class="to-reply-author-meta">
                    <span class="to-sender-name" style="font-size:13px">${escapeHtml(r.author)}</span>
                    ${r.isAuthor ? `<span class="to-author-badge">作者</span>` : ''}
                    <span class="to-sender-email" style="font-size:12px">&lt;${escapeHtml(r.email)}&gt;</span>
                    <span class="to-gm-only to-gm-reply-to">寄給 ${escapeHtml(r.parentAuthor || this.feedPosts.get(rootPostId)?.author || this.settings.recipientName)}</span>
                  </div>
                </div>
                <div style="display:flex;align-items:center;gap:6px">
                  <button class="to-action-pill ${r.isLiked ? 'liked' : ''}" data-action="like-post" data-post-id="${escapeHtml(r.id)}" title="按讚">
                    ${ICONS.smile}${r.likeCount ? `<span>${escapeHtml(r.likeCount)}</span>` : ''}
                  </button>
                  ${r.replyCount ? `
                    <button class="to-action-pill" data-action="open-reply-thread" data-reply-id="${escapeHtml(r.id)}" title="查看此留言的子回覆">
                      ${ICONS.reply}<span>${escapeHtml(r.replyCount)}</span>
                    </button>
                  ` : ''}
                  <span class="to-sender-date">${escapeHtml(r.fullTimeLabel)}</span>
                </div>
              </div>
              <div class="to-reply-body">
                <div class="to-email-text">${linkifyText(r.bodyText || '（無文字）')}</div>
                ${this.renderMediaHtml(r, isRevealed, rootPostId)}
                ${this.renderQuotedHtml(r.quotedPost, isRevealed, rootPostId)}
                ${this.renderLinkCardsHtml(r.linkCards, isRevealed)}
                ${r.hasExpandReplies ? `
                  <div class="to-expand-sub-wrap">
                    <button class="to-expand-sub-btn" data-action="expand-sub-replies" data-reply-id="${escapeHtml(r.id)}">
                      ↳ ${escapeHtml(r.expandRepliesLabel || '顯示回覆')}
                    </button>
                  </div>
                ` : ''}
              </div>
            </div>
          `).join('')}
          <div class="to-replies-footer">
            <button class="to-load-more-btn" data-action="load-more-replies">載入更多回覆</button>
          </div>
        </div>
      `;
    }

    renderModal() {
      const slot = this.root.querySelector('#to-modal-slot');
      if (!slot) return;

      if (this.lightbox) {
        const { images, index } = this.lightbox;
        const cur = images[index];
        slot.innerHTML = `
          <div class="to-modal-backdrop" data-action="close-modal">
            <div class="to-lightbox-wrap">
              <img class="to-lightbox-img" src="${escapeHtml(cur.src)}" alt="${escapeHtml(cur.alt)}" />
              <div class="to-lightbox-bar">
                ${images.length > 1 ? `<button class="to-outline-btn" data-action="lightbox-prev">← 上一張</button>` : ''}
                <span>${index + 1} / ${images.length}</span>
                ${images.length > 1 ? `<button class="to-outline-btn" data-action="lightbox-next">下一張 →</button>` : ''}
                <button class="to-outline-btn" data-action="close-modal">關閉 (Esc)</button>
              </div>
            </div>
          </div>
        `;
        return;
      }

      if (this.helpOpen) {
        const group = (title, rows) => `
          <section>
            <h4>${title}</h4>
            ${rows.map(([text, ...keys]) => `<div class="to-shortcut-row"><span>${text}</span><span>${keys.map((k) => `<kbd class="to-kbd">${k}</kbd>`).join(' ')}</span></div>`).join('')}
          </section>`;
        slot.innerHTML = `
          <div class="to-modal-backdrop" data-action="close-modal">
            <div class="to-help-dialog to-xl-help" role="dialog" aria-label="鍵盤快速鍵">
              <h3>鍵盤快速鍵 <button data-action="close-modal" title="關閉 (Esc)">✕</button></h3>
              <div class="to-xl-help-grid">
                ${group('清單與導覽', [['下一則', 'j', '↓'], ['上一則', 'k', '↑'], ['打開註解窗格', 'o', 'Enter'], ['回到清單', 'u'], ['搜尋', '/'], ['載入更多', 'n']])}
                ${group('貼文操作', [['加星號', 's'], ['展開 / 收合留言', 'c'], ['按讚', 'l'], ['開啟原文', 'v'], ['顯示 / 隱藏圖片影片', 'Space'], ['燈箱換圖', '←', '→']])}
                ${group('全域', [['顯示這份說明', '?'], ['老闆鍵 / 關閉視窗', 'Esc'], ['開關 Excel 模式', 'Alt', 'Shift', 'O']])}
              </div>
            </div>
          </div>
        `;
        return;
      }

      slot.innerHTML = '';
    }

    renderDropdown() {
      const slot = this.root.querySelector('#to-dropdown-slot');
      if (!slot) return;
      if (!this.dropdown) {
        slot.innerHTML = '';
        return;
      }
      const { top, left, items } = this.dropdown;
      slot.innerHTML = `
        <div class="to-dropdown-menu" style="top:${top}px;left:${left}px">
          ${items.map((it, i) => `<button class="to-dropdown-item" data-dd-idx="${i}">${escapeHtml(it.label)}</button>`).join('')}
        </div>
      `;
      slot.querySelectorAll('[data-dd-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.ddIdx);
          const item = items[idx];
          this.dropdown = null;
          this.renderDropdown();
          item?.onClick?.();
        });
      });
    }
  }

  window.TO_OUTLOOK_UI = OutlookUI;
})();

;
(() => {
  'use strict';

  const DEFAULT_SETTINGS = {
    enabled: true,
    blurMedia: true,
    hoverPeek: true,
    externalPrefix: true,
    autoLoad: true,
    disguiseTab: true,
    accountEmail: '2026年度預算彙整',
    recipientName: '目前使用者',
    tabTitle: 'Excel',
    theme: 'gmail'
  };

  const OUTLOOK_FAVICON_DATA_URI =
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect x='9' y='5' width='20' height='22' rx='2' fill='%2328a8ea'/%3E%3Cpath d='M9 11l10 7 10-7v14a2 2 0 0 1-2 2H11a2 2 0 0 1-2-2V11z' fill='%231490df'/%3E%3Cpath d='M9 9l10 7.5L29 9' fill='none' stroke='%230c549c' stroke-width='1.5'/%3E%3Crect x='2' y='7' width='18' height='18' rx='2.5' fill='%230f6cbd'/%3E%3Ccircle cx='11' cy='16' r='4.8' fill='none' stroke='%23ffffff' stroke-width='2.6'/%3E%3C/svg%3E";

  const GMAIL_FAVICON_DATA_URI =
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Cpath d='M4 9v15a2 2 0 0 0 2 2h4V14z' fill='%234285f4'/%3E%3Cpath d='M22 26h4a2 2 0 0 0 2-2V9l-6 5z' fill='%2334a853'/%3E%3Cpath d='M22 8v6l6-5V8a3 3 0 0 0-4.8-2.4z' fill='%23fbbc04'/%3E%3Cpath d='M10 14V8l6 4.5L22 8v6l-6 4.5z' fill='%23ea4335'/%3E%3Cpath d='M4 8v1l6 5V8L8.8 5.6A3 3 0 0 0 4 8z' fill='%23c5221f'/%3E%3C/svg%3E";
  const OUTLOOK_DEFAULT_TITLE = '郵件 - Outlook';

  let settings = { ...DEFAULT_SETTINGS };
  let ui = null;
  let observer = null;
  let titleObserver = null;
  let scrapeTimer = null;
  let originalTitle = document.title;
  let originalFaviconHrefs = [];
  let lastUrl = location.href;

  function hasChromeStorage() {
    return typeof chrome !== 'undefined' && Boolean(chrome.storage?.sync);
  }

  function loadSettings() {
    return new Promise((resolve) => {
      if (!hasChromeStorage()) {
        resolve({ ...DEFAULT_SETTINGS });
        return;
      }
      chrome.storage.sync.get(Object.keys(DEFAULT_SETTINGS), (data) => {
        resolve({ ...DEFAULT_SETTINGS, ...(data || {}) });
      });
    });
  }

  function saveSettings(partial) {
    settings = { ...settings, ...partial };
    if (hasChromeStorage()) {
      chrome.storage.sync.set(partial);
    }
    syncBootCache();
  }

  // boot.js (document_start) can't wait for async chrome.storage, so mirror the
  // few settings it needs into synchronous localStorage.
  function syncBootCache() {
    try {
      localStorage.setItem(
        'to-excel-boot',
        JSON.stringify({
          enabled: Boolean(settings.enabled),
          disguiseTab: Boolean(settings.disguiseTab),
          tabTitle: currentTabTitle(),
          theme: isGmail() ? 'gmail' : 'outlook'
        })
      );
    } catch (_) {}
  }

  function isGmail() {
    return true;
  }

  function applyThemeClass(active) {
    document.documentElement.classList.toggle('to-theme-gmail', Boolean(active));
    document.documentElement.classList.toggle('to-theme-excel', Boolean(active));
  }

  function currentTabTitle() {
    const custom = settings.tabTitle || 'Excel';
    return custom === 'Excel' ? `${settings.accountEmail || '2026年度預算彙整'}.xlsx - Excel` : custom;
  }

  const EXCEL_FAVICON_DATA_URI =
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect x='10' y='3' width='19' height='26' rx='2' fill='%2321a366'/%3E%3Crect x='3' y='8' width='16' height='16' rx='2' fill='%23107c41'/%3E%3Cpath d='M7 12l8 8M15 12l-8 8' stroke='%23fff' stroke-width='2.4'/%3E%3C/svg%3E";

  function currentFavicon() {
    return EXCEL_FAVICON_DATA_URI;
  }

  function enforceTabDisguise() {
    const targetTitle = currentTabTitle();
    if (document.title !== targetTitle) {
      if (!originalTitle || originalTitle === targetTitle) {
        originalTitle = 'Threads';
      }
      document.title = targetTitle;
    }

    const fav = currentFavicon();
    const ourIcons = [OUTLOOK_FAVICON_DATA_URI, GMAIL_FAVICON_DATA_URI, EXCEL_FAVICON_DATA_URI];
    const icons = Array.from(document.querySelectorAll('link[rel*="icon"]'));
    for (const el of icons) {
      const href = el.getAttribute('href');
      if (href === fav) continue;
      // Remember the real Threads icon, never one of our own (theme switch).
      if (el.dataset.toDisguise !== '1' && !ourIcons.includes(href) &&
          !originalFaviconHrefs.some((o) => o.el === el)) {
        originalFaviconHrefs.push({ el, href });
      }
      el.setAttribute('href', fav);
    }
    if (!icons.length && document.head) {
      const link = document.createElement('link');
      link.rel = 'icon';
      link.href = fav;
      link.dataset.toDisguise = '1';
      document.head.appendChild(link);
    }
  }

  function applyTabDisguise(active) {
    const shouldDisguise = active && settings.disguiseTab;
    const targetTitle = currentTabTitle();

    if (shouldDisguise) {
      enforceTabDisguise();

      // Watch the whole <head>: Threads (React) replaces the <title> element and
      // re-inserts icon links on SPA navigation, so observing only the original
      // <title> node misses those changes and the real title flashes back.
      if (!titleObserver && document.head) {
        titleObserver = new MutationObserver(() => {
          if (settings.enabled && settings.disguiseTab) enforceTabDisguise();
        });
        titleObserver.observe(document.head, { childList: true, characterData: true, subtree: true });
      }
    } else {
      if (titleObserver) {
        titleObserver.disconnect();
        titleObserver = null;
      }
      if (originalTitle && document.title === targetTitle) {
        document.title = originalTitle;
      }
      if (originalFaviconHrefs.length) {
        originalFaviconHrefs.forEach(({ el, href }) => {
          if (el && href) el.setAttribute('href', href);
        });
      }
      document.querySelectorAll('link[data-to-disguise="1"]').forEach((el) => el.remove());
    }
  }

  function scheduleScrape(delay = 220) {
    if (!settings.enabled || !ui) return;
    clearTimeout(scrapeTimer);
    scrapeTimer = setTimeout(() => {
      if (!settings.enabled || !ui || !window.TO_PARSER) return;
      const scraped = window.TO_PARSER.scrapePage();
      ui.ingestScrapedData(scraped);
    }, delay);
  }

  function startObserver() {
    if (observer) return;
    observer = new MutationObserver((mutations) => {
      if (!settings.enabled) return;
      // React hydration / re-render of <body> can wipe our injected root.
      // Without this the UI silently disappears and Threads shows through.
      if (ui && (!ui.root || !document.contains(ui.root))) {
        ui.root = null;
        ui.mount();
      }
      let relevant = false;
      for (const m of mutations) {
        if (m.target?.closest?.('#to-outlook-root')) continue;
        if (m.addedNodes.length === 0 && m.removedNodes.length === 0) continue;
        relevant = true;
        break;
      }
      if (relevant) scheduleScrape(420);
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  function stopObserver() {
    if (observer) {
      observer.disconnect();
      observer = null;
    }
    clearTimeout(scrapeTimer);
  }

  // 關閉後在角落留一顆低調的按鈕，方便重新開啟
  function showReopen() {
    if (document.getElementById('to-reopen')) return;
    const b = document.createElement('button');
    b.id = 'to-reopen';
    b.type = 'button';
    b.textContent = '開啟 ' + THEME_LABEL + ' 模式';
    b.title = '重新開啟（Alt+Shift+O）';
    b.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:2147483646;padding:6px 12px;'
      + 'font:12px/1.2 system-ui,sans-serif;color:#555;background:#fff;border:1px solid #ccc;'
      + 'border-radius:14px;opacity:.4;cursor:pointer;box-shadow:0 1px 3px rgba(0,0,0,.2)';
    b.addEventListener('mouseenter', () => { b.style.opacity = '1'; });
    b.addEventListener('mouseleave', () => { b.style.opacity = '.4'; });
    b.addEventListener('click', () => window.TO_CONTENT?.setEnabled(true));
    document.documentElement.appendChild(b);
  }

  function hideReopen() {
    document.getElementById('to-reopen')?.remove();
  }

  function activate() {
    hideReopen();
    document.documentElement.classList.add('to-outlook-active');
    document.documentElement.classList.remove('to-outlook-boot');
    applyThemeClass(true);
    if (!ui) {
      ui = new window.TO_OUTLOOK_UI(settings);
    } else {
      ui.updateSettings(settings);
    }
    ui.mount();
    applyTabDisguise(true);
    startObserver();
    scheduleScrape(50);
    // Secondary passes to catch async React hydration
    setTimeout(() => scheduleScrape(0), 900);
    setTimeout(() => scheduleScrape(0), 2200);
  }

  function deactivate() {
    document.documentElement.classList.remove('to-outlook-active', 'to-outlook-boot', 'to-theme-gmail', 'to-theme-excel');
    stopObserver();
    if (ui) {
      ui.unmount();
    }
    applyTabDisguise(false);
    showReopen();
  }

  function applySettings(nextPartial) {
    const prevEnabled = settings.enabled;
    settings = { ...settings, ...nextPartial };
    syncBootCache();

    if (settings.enabled) {
      if (!prevEnabled || !document.documentElement.classList.contains('to-outlook-active')) {
        activate();
      } else {
        applyThemeClass(true);
        ui?.updateSettings(settings);
        applyTabDisguise(true);
      }
    } else if (prevEnabled || document.documentElement.classList.contains('to-outlook-active')) {
      deactivate();
    }
  }

  // Track SPA URL changes on Threads
  setInterval(() => {
    if (location.href !== lastUrl) {
      lastUrl = location.href;
      if (settings.enabled) {
        scheduleScrape(450);
        setTimeout(() => scheduleScrape(0), 1400);
      }
    }
  }, 500);

  if (typeof chrome !== 'undefined' && chrome.runtime?.onMessage) {
    chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
      if (!msg) return;
      if (msg.type === 'SETTINGS_UPDATED') {
        applySettings(msg.settings || {});
        sendResponse?.({ ok: true });
      } else if (msg.type === 'TOGGLE_BOSS_MODE') {
        if (!settings.enabled) {
          saveSettings({ enabled: true });
          activate();
        }
        ui?.toggleBossMode();
        sendResponse?.({ ok: true, bossMode: Boolean(ui?.bossMode) });
      } else if (msg.type === 'GET_STATUS') {
        sendResponse?.({
          enabled: settings.enabled,
          bossMode: Boolean(ui?.bossMode),
          postCount: ui?.feedOrder?.length || 0
        });
      }
    });
  }

  if (typeof chrome !== 'undefined' && chrome.storage?.onChanged) {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== 'sync') return;
      const patch = {};
      for (const [k, v] of Object.entries(changes)) {
        patch[k] = v.newValue;
      }
      applySettings(patch);
    });
  }

  window.TO_CONTENT = {
    setEnabled(val) {
      saveSettings({ enabled: Boolean(val) });
      applySettings({ enabled: Boolean(val) });
    },
    updateOption(key, val) {
      saveSettings({ [key]: val });
      applySettings({ [key]: val });
    },
    forceRescrape() {
      scheduleScrape(30);
    },
    getUI() {
      return ui;
    }
  };

  async function init() {
    settings = await loadSettings();
    syncBootCache();
    if (settings.enabled) {
      activate();
    } else {
      document.documentElement.classList.remove('to-outlook-boot', 'to-theme-gmail', 'to-theme-excel');
          showReopen();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();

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
