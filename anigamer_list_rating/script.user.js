// ==UserScript==
// @name         動畫瘋列表顯示巴哈作品評分
// @namespace    https://ani.gamer.com.tw/
// @version      1.3.0
// @description  在所有動畫與觀看紀錄顯示巴哈作品評分，七天快取與請求止損
// @match        https://ani.gamer.com.tw/animeList.php*
// @match        https://ani.gamer.com.tw/viewList.php*
// @connect      acg.gamer.com.tw
// @connect      ani.gamer.com.tw
// @grant        GM_xmlhttpRequest
// @grant        GM_getValue
// @grant        GM_setValue
// @run-at       document-idle
// @license      MIT
// @downloadURL https://update.greasyfork.org/scripts/605276/%E5%8B%95%E7%95%AB%E7%98%8B%E5%88%97%E8%A1%A8%E9%A1%AF%E7%A4%BA%E5%B7%B4%E5%93%88%E4%BD%9C%E5%93%81%E8%A9%95%E5%88%86.user.js
// @updateURL https://update.greasyfork.org/scripts/605276/%E5%8B%95%E7%95%AB%E7%98%8B%E5%88%97%E8%A1%A8%E9%A1%AF%E7%A4%BA%E5%B7%B4%E5%93%88%E4%BD%9C%E5%93%81%E8%A9%95%E5%88%86.meta.js
// ==/UserScript==

(function () {
  'use strict';

  const RATING_CACHE_PREFIX = 'bahamut-acg-rating-v1:'; // 沿用舊版快取
  const VIDEO_ID_CACHE_PREFIX = 'bahamut-acg-video-id-v1:';
  const CIRCUIT_KEY = 'bahamut-acg-fetch-guard-v2'; // 舊版逐集查詢造成的失敗紀錄不沿用
  const NEXT_REQUEST_KEY = 'bahamut-acg-next-request-v1';
  const CACHE_AGE_MS = 7 * 24 * 60 * 60 * 1000;
  const FAILURE_LIMIT = 5; // 一小時內第六次失敗時暫停
  const FAILURE_WINDOW_MS = 60 * 60 * 1000;
  const PAUSE_MS = 60 * 60 * 1000;
  const MIN_REQUEST_GAP_MS = 4000;
  const MAX_REQUEST_GAP_MS = 7000;
  const isHistoryPage = location.pathname === '/viewList.php';
  const badgesById = new Map();
  const ratingRequests = new Map();
  const videoIdRequests = new Map();
  const visitedCards = new WeakSet();
  const queue = [];
  let requestActive = false;
  let requestTimer = null;
  let nextLocalRequestAt = 0;
  let circuitFallback = { failures: 0, windowStartedAt: 0, pausedUntil: 0 };
  let scanScheduled = false;

  const style = document.createElement('style');
  style.textContent = `
    .tm-acg-rating {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      column-gap: 4px;
      position: absolute;
      z-index: 2;
      top: 6px;
      left: 6px;
      max-width: calc(100% - 42px);
      padding: 3px 6px;
      border-radius: 4px;
      background: rgba(0, 0, 0, .78);
      color: #ffd36d;
      font-size: 12px;
      line-height: 1.35;
    }
    .tm-acg-rating__count { color: #f3f3f3; font-size: 11px; white-space: nowrap; }
    .tm-acg-rating--muted { color: #f3f3f3; }
    .tm-acg-rating--history {
      position: static;
      display: inline-flex;
      width: fit-content;
      max-width: 100%;
      margin: 4px 0;
    }
  `;
  document.head.appendChild(style);

  function requestText(url) {
    return new Promise((resolve, reject) => {
      GM_xmlhttpRequest({
        method: 'GET',
        url,
        timeout: 15000,
        onload(response) {
          response.status === 200
            ? resolve(response.responseText)
            : reject(new Error(`HTTP ${response.status}`));
        },
        onerror: reject,
        ontimeout: reject,
      });
    });
  }

  function readCircuit() {
    let saved;
    try { saved = GM_getValue(CIRCUIT_KEY, circuitFallback); }
    catch { saved = circuitFallback; }
    const pausedUntil = Math.max(Number(saved?.pausedUntil) || 0, circuitFallback.pausedUntil);
    const failures = Math.max(Number(saved?.failures) || 0, circuitFallback.failures);
    const windowStartedAt = Math.max(Number(saved?.windowStartedAt) || 0, circuitFallback.windowStartedAt);
    if (pausedUntil > Date.now()) return { failures, windowStartedAt, pausedUntil };
    if (pausedUntil || !windowStartedAt || Date.now() - windowStartedAt >= FAILURE_WINDOW_MS) {
      return { failures: 0, windowStartedAt: 0, pausedUntil: 0 };
    }
    return { failures, windowStartedAt, pausedUntil: 0 };
  }

  function isPaused() {
    return readCircuit().pausedUntil > 0;
  }

  function pausedError() {
    const error = new Error('連續讀取失敗，已暫停抓取');
    error.paused = true;
    return error;
  }

  function recordFailure() {
    const state = readCircuit();
    if (state.pausedUntil) return;
    if (!state.windowStartedAt) state.windowStartedAt = Date.now();
    state.failures += 1;
    if (state.failures > FAILURE_LIMIT) {
      state.pausedUntil = Date.now() + PAUSE_MS;
      console.warn('[動畫瘋評分] 一小時內六次讀取失敗，暫停抓取一小時');
    }
    circuitFallback = state;
    try { GM_setValue(CIRCUIT_KEY, state); }
    catch (error) { console.warn('[動畫瘋評分] 無法儲存停抓狀態', error); }
  }

  function enqueue(task) {
    return new Promise((resolve, reject) => {
      if (isPaused()) {
        reject(pausedError());
        return;
      }
      queue.push({ task, resolve, reject });
      pumpQueue();
    });
  }

  function pumpQueue() {
    if (requestActive || requestTimer || !queue.length) return;
    if (isPaused()) {
      while (queue.length) queue.shift().reject(pausedError());
      return;
    }
    let nextStoredRequestAt = 0;
    try { nextStoredRequestAt = Number(GM_getValue(NEXT_REQUEST_KEY, 0)) || 0; }
    catch (error) { console.warn('[動畫瘋評分] 無法讀取請求間隔', error); }
    const nextAllowedAt = Math.max(nextLocalRequestAt, nextStoredRequestAt);
    const delay = Math.max(0, nextAllowedAt - Date.now());
    if (delay) {
      requestTimer = setTimeout(() => {
        requestTimer = null;
        pumpQueue();
      }, delay);
      return;
    }

    const { task, resolve, reject } = queue.shift();
    requestActive = true;
    const gap = MIN_REQUEST_GAP_MS + Math.floor(Math.random() * (MAX_REQUEST_GAP_MS - MIN_REQUEST_GAP_MS + 1));
    try { GM_setValue(NEXT_REQUEST_KEY, Date.now() + gap); }
    catch (error) { console.warn('[動畫瘋評分] 無法儲存請求間隔', error); }
    Promise.resolve().then(task).then(
      (value) => {
        resolve(value);
      },
      (error) => {
        recordFailure();
        reject(error);
      },
    ).finally(() => {
      requestActive = false;
      nextLocalRequestAt = Date.now() + gap;
      pumpQueue();
    });
  }

  function getAcgId(card) {
    const favorite = card.querySelector('.btn-favorite[onclick]');
    const fromFavorite = favorite?.getAttribute('onclick')?.match(/toggleGather\(\s*(\d+)/);
    if (fromFavorite) return fromFavorite[1];

    const acgLink = card.querySelector('a[href*="acgDetail.php?s="]');
    if (acgLink) {
      const id = new URL(acgLink.href).searchParams.get('s');
      if (/^\d+$/.test(id || '')) return id;
    }

    for (const element of card.querySelectorAll('img, [style*="ACG"]')) {
      const imageUrl = element.getAttribute('data-src') || element.getAttribute('src') ||
        element.getAttribute('style') || '';
      const match = imageUrl.match(/\/ACG\/[^/]+\/\d+\/0*(\d+)\.(?:jpe?g|png|webp)/i);
      if (match) return match[1];
    }
    return null;
  }

  function getVideoSn(card) {
    try {
      const url = new URL(card.href, location.href);
      return url.pathname === '/animeVideo.php' && /^\d+$/.test(url.searchParams.get('sn') || '')
        ? url.searchParams.get('sn') : null;
    } catch {
      return null;
    }
  }

  function resolveVideoAcgId(videoSn) {
    const saved = GM_getValue(VIDEO_ID_CACHE_PREFIX + videoSn, null);
    if (/^\d+$/.test(String(saved || ''))) return Promise.resolve(String(saved));
    if (videoIdRequests.has(videoSn)) return videoIdRequests.get(videoSn);

    const pending = enqueue(async () => {
      const html = await requestText(`https://ani.gamer.com.tw/animeVideo.php?sn=${videoSn}`);
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const link = doc.querySelector('a[href*="acg.gamer.com.tw/acgDetail.php?s="]');
      const id = link && new URL(link.getAttribute('href'), 'https://ani.gamer.com.tw').searchParams.get('s');
      if (!/^\d+$/.test(id || '')) throw new Error('單集頁找不到作品編號');
      try { GM_setValue(VIDEO_ID_CACHE_PREFIX + videoSn, id); }
      catch (error) { console.warn(`[動畫瘋評分] 單集 ${videoSn} 無法寫入編號快取`, error); }
      return id;
    }).finally(() => videoIdRequests.delete(videoSn));
    videoIdRequests.set(videoSn, pending);
    return pending;
  }

  function readRatingCache(id) {
    const saved = GM_getValue(RATING_CACHE_PREFIX + id, null);
    if (!saved || !saved.rating || !Number.isFinite(saved.savedAt)) return null;
    const age = Date.now() - saved.savedAt;
    if (age < 0) return null;
    return { rating: saved.rating, fresh: age < CACHE_AGE_MS };
  }

  function showRating(id, rating, status = '') {
    const badges = badgesById.get(id);
    if (!badges) return;
    for (const badge of badges) {
      if (!badge.isConnected) {
        badges.delete(badge);
        continue;
      }
      badge.replaceChildren();
      badge.classList.toggle('tm-acg-rating--muted', !!status || !rating?.score);
      if (status && !rating) {
        badge.textContent = status === 'paused' ? '抓取已暫停' : '評分讀取失敗';
      } else if (!rating?.score) {
        badge.textContent = '尚無評分';
      } else {
        const score = document.createElement('span');
        score.textContent = `★ ${rating.score} / 5`;
        const count = document.createElement('span');
        count.className = 'tm-acg-rating__count';
        count.textContent = rating.count ? `(${rating.count} 人評價)` : '';
        badge.append(score, count);
      }
      badge.title = status && rating
        ? `巴哈作品評分：${badge.textContent.trim()}（快取；${status === 'paused' ? '更新暫停一小時' : '更新失敗'}）`
        : `巴哈作品評分：${badge.textContent.trim()}`;
    }
  }

  function refreshRating(id, previousRating) {
    if (ratingRequests.has(id)) return;
    const pending = enqueue(async () => {
      const html = await requestText(`https://acg.gamer.com.tw/acgDetail.php?s=${id}`);
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const review = doc.querySelector('#acg_review');
      if (!review) throw new Error('找不到網友評價區塊');
      const score = review.querySelector('.score-overall-number')?.textContent?.trim() || '';
      const people = review.querySelector('.score-overall-people')?.textContent?.trim() || '';
      const rating = {
        score: /^(?:[0-4](?:\.\d)?|5(?:\.0)?)$/.test(score) ? score : '',
        count: people.match(/[\d,]+/)?.[0] || '',
      };
      try { GM_setValue(RATING_CACHE_PREFIX + id, { savedAt: Date.now(), rating }); }
      catch (error) { console.warn(`[動畫瘋評分] 作品 ${id} 無法寫入快取`, error); }
      showRating(id, rating);
    }).catch((error) => {
      console.warn(`[動畫瘋評分] 作品 ${id} 讀取失敗`, error);
      showRating(id, previousRating, isPaused() || error.paused ? 'paused' : 'error');
    }).finally(() => ratingRequests.delete(id));
    ratingRequests.set(id, pending);
  }

  function attachRating(id, badge) {
    if (!badgesById.has(id)) badgesById.set(id, new Set());
    badgesById.get(id).add(badge);
    const cached = readRatingCache(id);
    if (cached) showRating(id, cached.rating);
    if (!cached?.fresh) refreshRating(id, cached?.rating || null);
  }

  function makeBadge(history) {
    const badge = document.createElement('div');
    badge.className = `tm-acg-rating tm-acg-rating--muted${history ? ' tm-acg-rating--history' : ''}`;
    badge.textContent = '評分載入中…';
    return badge;
  }

  function scanCards() {
    if (isHistoryPage) {
      // 觀看紀錄的作品卡片含 ACG 封面；展開的單集清單不需要各自查詢。
      for (const card of document.querySelectorAll('.history .user-watch-list .anime-card')) {
        if (visitedCards.has(card)) continue;
        const title = card.querySelector('.anime-info .history-anime-title');
        if (!title) continue;
        const id = getAcgId(card);
        const videoLink = card.querySelector('a.click-area[href*="animeVideo.php"]');
        const videoSn = id ? null : videoLink && getVideoSn(videoLink);
        if (!id && !videoSn) continue;
        visitedCards.add(card);
        const badge = makeBadge(true);
        title.insertAdjacentElement('afterend', badge);
        if (id) attachRating(id, badge);
        else resolveVideoAcgId(videoSn)
          .then((resolvedId) => attachRating(resolvedId, badge))
          .catch((error) => {
            console.warn(`[動畫瘋評分] 單集 ${videoSn} 找不到作品`, error);
            if (badge.isConnected) badge.textContent = isPaused() || error.paused ? '抓取已暫停' : '評分讀取失敗';
          });
      }
    } else {
      for (const card of document.querySelectorAll('a.theme-list-main[href*="animeRef.php"]')) {
        if (visitedCards.has(card)) continue;
        const id = getAcgId(card);
        const imageBlock = card.querySelector('.theme-img-block');
        if (!id || !imageBlock) continue;
        visitedCards.add(card);
        const badge = makeBadge(false);
        imageBlock.appendChild(badge);
        attachRating(id, badge);
      }
    }
  }

  scanCards();
  new MutationObserver(() => {
    if (scanScheduled) return;
    scanScheduled = true;
    queueMicrotask(() => {
      scanScheduled = false;
      scanCards();
    });
  }).observe(document.body, { childList: true, subtree: true });
})();
