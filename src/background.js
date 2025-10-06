/**
 * @fileoverview H4mzaX Background Service Worker
 * Based on original JS Crawler By H4mzaX with domain-focused scanning
 */

import { secretRules } from './utils/rules.js';
import { isScannable, isScanningGloballyEnabled } from './utils/coreUtils.js';

const MAX_CONTENT_SIZE_BYTES = 5 * 1024 * 1024;

/**
 * @description A map to keep track of which URLs have already been scanned.
 * @type {Map<string, {findingsCount: number}>}
 */
const scannedPages = new Map();

/**
 * @description A map to track scan promises currently in progress for each tab.
 * @type {Map<number, Promise<void>>}
 */
const scansInProgress = new Map();

/**
 * @description A set of tab IDs that have been closed while a scan was in progress.
 * @type {Set<number>}
 */
const removedTabs = new Set();

/**
 * @description A queue to hold pending network requests.
 * @type {Array<{url: string, resolve: Function}>}
 */
const fetchQueue = [];

/**
 * @description A counter for the number of currently active fetch requests.
 * @type {number}
 */
let activeFetches = 0;

/**
 * @description The maximum number of network requests allowed to run concurrently.
 * @type {number}
 */
const MAX_CONCURRENT_FETCHES = 3;

/**
 * Checks which browser the extension is running in.
 * @returns {Promise<'firefox'|'chrome'>}
 */
async function checkBrowser() {
  if (typeof browser !== 'undefined' && typeof browser.runtime?.getBrowserInfo === 'function') {
    const info = await browser.runtime.getBrowserInfo();
    if (info.name === "Firefox") {
      return 'firefox';
    }
  }
  return 'chrome';
}

/**
 * Sets the extension icon to a neutral/disabled state for a specific tab.
 * @param {number} tabId The ID of the tab to update.
 */
async function setDisabledIconForTab(tabId) {
  if (!(await isValidTab(tabId))) return;

  const browserName = await checkBrowser();
  let iconsPath = 'icons';
  if (browserName === 'firefox') {
    iconsPath = 'src/icons';
  }

  try {
    chrome.action.setIcon({ tabId, path: `${iconsPath}/icon-scanning-128.png` });
    chrome.action.setBadgeText({ tabId, text: 'OFF' });
    chrome.action.setBadgeBackgroundColor({ tabId, color: '#949494ff' });
    chrome.action.setTitle({ tabId, title: 'Scanning is turned off' });
  } catch (error) {
    if (!error.message.includes('No tab with id')) {
      console.warn(`[H4mzaX] Could not set disabled icon for tab ${tabId}:`, error.message);
    }
  }
}

/**
 * A throttled fetch function that uses a queue to limit concurrent network requests.
 * Only fetches scripts from the same domain to focus scanning.
 * @param {string} url The URL to fetch.
 * @param {string} currentDomain The current page domain to compare against.
 * @returns {Promise<string|null>} A promise that resolves with the content text or null on error.
 */
async function throttledFetch(url, currentDomain) {
  // Enhanced domain filtering - only fetch from exact domain match or direct subdomains
  try {
    const urlDomain = new URL(url).hostname.toLowerCase();
    const currentDomainLower = currentDomain.toLowerCase();
    
    // Exact domain match
    if (urlDomain === currentDomainLower) {
      console.log(`[H4mzaX] Fetching from same domain: ${urlDomain}`);
    }
    // Direct subdomain (e.g., api.example.com when current is example.com)
    else if (urlDomain.endsWith('.' + currentDomainLower)) {
      console.log(`[H4mzaX] Fetching from subdomain: ${urlDomain}`);
    }
    // Reject everything else including CDNs and third-party domains
    else {
      console.log(`[H4mzaX] Skipping external domain: ${urlDomain} (current: ${currentDomainLower})`);
      return null;
    }
  } catch (e) {
    console.warn(`[H4mzaX] Invalid URL: ${url}`);
    return null;
  }

  return new Promise((resolve) => {
    fetchQueue.push({ url, resolve });
    processFetchQueue();
  });
}

/**
 * Processes the fetch queue, ensuring the number of active fetches
 * does not exceed MAX_CONCURRENT_FETCHES.
 */
function processFetchQueue() {
  if (activeFetches >= MAX_CONCURRENT_FETCHES || fetchQueue.length === 0) {
    return;
  }

  activeFetches++;
  const { url, resolve } = fetchQueue.shift();

  fetch(url)
    .then(res => {
      if (!res.ok) {
        return resolve(null);
      }
      return res.text();
    })
    .then(text => resolve(text))
    .catch(err => {
      console.warn(`[H4mzaX] Fetch error for ${url}:`, err.message);
      resolve(null);
    })
    .finally(() => {
      activeFetches--;
      processFetchQueue();
    });
}

/**
 * Listens for tab updates to trigger the initial scanning process status.
 */
chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (tab && !(await isScanningGloballyEnabled())) {
    return setDisabledIconForTab(tabId);
  }
  if (!tab || !(await isScannable(tab.url))) {
    return;
  }
  if (changeInfo.status === 'loading') {
    setInitialLoadingState(tabId);
  }
});

/**
 * Listens for the successful completion of a page's main document navigation.
 */
chrome.webNavigation.onCompleted.addListener(async (details) => {
  if (!(await isScanningGloballyEnabled())) return;

  if (!details || !(await isScannable(details.url))) {
    return;
  }
  if (details.frameId === 0) {
    triggerPassiveScan(details.tabId);
  }
});

/**
 * Listens for when the active tab changes.
 */
chrome.tabs.onActivated.addListener(async (activeInfo) => {
  if (!(await isScanningGloballyEnabled())) return;
  triggerPassiveScan(activeInfo.tabId);
});

/**
 * Listens for client-side navigations in Single Page Applications.
 */
chrome.webNavigation.onHistoryStateUpdated.addListener(async (details) => {
  if (!(await isScanningGloballyEnabled())) return;

  if (!details || !(await isScannable(details.url))) {
    return;
  }
  if (details.frameId === 0) {
    triggerPassiveScan(details.tabId);
  }
});

/**
 * Cleans up when a tab is closed.
 */
chrome.tabs.onRemoved.addListener((tabId) => {
  for (const [key, value] of scannedPages) {
    if (key.startsWith(`${tabId}|`)) {
      scannedPages.delete(key);
      chrome.storage.local.remove(key).catch(e => console.warn(e));
    }
  }
  scansInProgress.delete(tabId);
  removedTabs.add(tabId);
});

/**
 * Handles incoming messages from other parts of the extension.
 */
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('[H4mzaX] Received message:', request.type, sender.tab?.id ? `from tab ${sender.tab.id}` : 'from extension');
  
  (async () => {
    try {
      if (request.type === "SCAN_PAGE" || request.type === 'FORCE_PASSIVE_RESCAN') {
        if (!(await isScanningGloballyEnabled())) {
          sendResponse({ status: "disabled" });
          return;
        }
      }

      if (request.type === "SCAN_PAGE") {
        const targetTabId = request.tabId;
        try {
          await chrome.scripting.insertCSS({
            target: { tabId: targetTabId },
            files: ["src/overlay/overlay-modern.css"],
          });
          await chrome.scripting.executeScript({
            target: { tabId: targetTabId },
            files: ["src/overlay/overlay.js"],
          });
          sendResponse({ status: "ok" });
        } catch (error) {
          console.error('[H4mzaX] Error injecting overlay:', error);
          sendResponse({ status: "error", error: error.message });
        }
        return;
      }

      if (request.type === "FETCH_SCRIPTS") {
        const fetchPromises = request.urls.map((url) =>
          fetch(url)
            .then((res) => (res.ok ? res.text() : Promise.reject()))
            .then((code) => ({ source: url, code }))
            .catch(() => null),
        );
        Promise.all(fetchPromises).then((results) => sendResponse(results));
        return true; // Keep async for this one
      }

      if (request.type === 'FORCE_PASSIVE_RESCAN') {
        const { tabId } = request;
        for (const key of scannedPages.keys()) {
          if (key.startsWith(`${tabId}|`)) {
            scannedPages.delete(key);
          }
        }
        triggerPassiveScan(tabId, true);
        sendResponse({ status: "ok" });
        return;
      }

      if (request.type === 'CLEAR_STALE_CACHE') {
        if (typeof request.cacheKeyPrefix === 'string' && typeof request.maxCacheAge === 'number') {
          clearStaleLocalCache(request.cacheKeyPrefix, request.maxCacheAge);
        }
        sendResponse({ status: "ok" });
        return;
      }

      if (request.type === 'SCANNING_STATE_CHANGED') {
        const tabs = await chrome.tabs.query({});
        for (const tab of tabs) {
          if (request.isEnabled) {
            triggerPassiveScan(tab.id);
          } else {
            await setDisabledIconForTab(tab.id);
          }
        }
        sendResponse({ status: "ok" });
        return;
      }

      // Unknown message type
      console.log('[H4mzaX] Unknown message type:', request.type);
      sendResponse({ status: "unknown_type" });
    } catch (error) {
      console.warn(`[H4mzaX] Error in onMessage listener:`, error);
      sendResponse({ status: "error", error: error.message });
    }
  })();
  
  // Only return true for FETCH_SCRIPTS which truly needs async response
  const needsAsync = request.type === "FETCH_SCRIPTS";
  console.log('[H4mzaX] Message handler returning async:', needsAsync);
  return needsAsync;
});

/**
 * Iterates over local storage to find and remove stale cache entries.
 */
async function clearStaleLocalCache(cacheKeyPrefix, maxCacheAge) {
  const now = Date.now();

  try {
    const allItems = await chrome.storage.local.get(null);
    const keysToRemove = [];

    for (const key in allItems) {
      if (key.startsWith(cacheKeyPrefix)) {
        const item = allItems[key];
        if (item && typeof item.timestamp === 'number' && (now - item.timestamp > maxCacheAge)) {
          keysToRemove.push(key);
        } else if (item && maxCacheAge === -1) {
          keysToRemove.push(key);
        }
      }
    }

    if (keysToRemove.length > 0) {
      await chrome.storage.local.remove(keysToRemove);
    }
  } catch (error) {
    console.warn('[H4mzaX] Error while clearing stale local cache:', error);
  }
}

/**
 * Checks if a tab with the given ID is still open and accessible.
 */
async function isValidTab(tabId) {
  try {
    await chrome.tabs.get(tabId);
    return true;
  } catch (error) {
    return false;
  }
}

/**
 * Manages the initial UI and state of a tab as it begins to load.
 */
async function setInitialLoadingState(tabId) {
  try {
    const tab = await chrome.tabs.get(tabId);
    if (!tab || !(await isScannable(tab.url))) {
      return;
    }

    const pageKey = `${tabId}|${tab.url}`;

    const dataWrapper = await chrome.storage.local.get(pageKey);
    const storedData = dataWrapper[pageKey];

    if (storedData && storedData.status === 'complete') {
      const findingsCount = storedData.results ? storedData.results.length : 0;
      await new Promise(r => setTimeout(r, 400));
      await updateActionUI(tabId, findingsCount);
      scannedPages.set(pageKey, { findingsCount });
      if (findingsCount == 0) {
        storedData.contentMap = {};
        try {
          await chrome.storage.local.set({ [pageKey]: storedData });
        } catch (error) { }
      }
      return;
    }

    const browserName = await checkBrowser();
    let iconsPath = 'icons'
    if (browserName === 'firefox') {
      iconsPath = 'src/icons'
    }

    chrome.action.setIcon({ tabId, path: `${iconsPath}/icon-scanning-128.png` });
    chrome.action.setBadgeText({ tabId, text: '...' });
    chrome.action.setBadgeBackgroundColor({ tabId, color: '#FDB813' });
    chrome.action.setTitle({ tabId, title: 'Page loading, preparing to scan...' });
    await chrome.storage.local.set({ [pageKey]: { status: 'scanning' } });

  } catch (error) {
    if (error.message.includes('No tab with id')) return;
    console.warn(`[H4mzaX] Error setting initial loading state for tab ${tabId}:`, error);
  }
}

/**
 * Main function to trigger a passive scan on a tab if necessary.
 */
async function triggerPassiveScan(tabId, force = false) {
  try {
    if (scansInProgress.has(tabId) && !force) {
      return;
    }
    const tab = await chrome.tabs.get(tabId);
    if (!tab || !(await isScannable(tab.url))) {
      return;
    }

    const pageKey = `${tab.id}|${tab.url}`;
    if (scannedPages.has(pageKey) && !force) {
      const cachedScan = scannedPages.get(pageKey);
      await updateActionUI(tab.id, cachedScan.findingsCount);
      return;
    }

    const dataWrapper = await chrome.storage.local.get(pageKey);
    const storedData = dataWrapper[pageKey];

    if (storedData && storedData.status === 'complete' && !force) {
      const findingsCount = storedData.results ? storedData.results.length : 0;
      if (findingsCount == 0) {
        storedData.contentMap = {};
        try {
          await chrome.storage.local.set({ [pageKey]: storedData });
        } catch (error) { }
      }
      await updateActionUI(tab.id, findingsCount);
      scannedPages.set(pageKey, { findingsCount });
      return;
    }

    const scanPromise = (async () => {
      await setIconAndState(tabId, 'scanning');

      const injectionResults = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: scrapePageContent,
      });

      if (injectionResults && injectionResults[0] && injectionResults[0].result) {
        await runPassiveScan(injectionResults[0].result, tab.id, pageKey, tab.url);
      } else {
        await setIconAndState(tabId, 'idle');
      }
    })();

    scansInProgress.set(tabId, scanPromise);

    scanPromise.catch(error => {
      if (error && error.message && error.message.includes('Missing host permission for the tab')) {
        console.warn(`[H4mzaX] Firefox's error for tab ${tabId} was thrown`, error);
        return
      } else if (error && error.message && !error.message.includes('No tab with id')) {
        console.warn(`[H4mzaX] An unexpected error occurred during the scan for tab ${tabId}:`, error);
      }
    }).finally(() => {
      scansInProgress.delete(tabId);
    });

  } catch (error) {
    scansInProgress.delete(tabId);
    if (error.message.includes('No tab with id')) {
      return;
    }
    console.error(`[H4mzaX] Error triggering scan on tab ${tabId}:`, error);
  }
}

/**
 * A global promise that acts as a mutex to prevent race conditions during the
 * creation of the offscreen document.
 */
let creating;

/**
 * Ensures a single offscreen document exists, creating it only if necessary.
 */
async function getOrCreateOffscreenDocument() {
  const existingContexts = await chrome.runtime.getContexts({
    contextTypes: ['OFFSCREEN_DOCUMENT']
  });
  if (existingContexts.length > 0) {
    return;
  }

  if (creating) {
    await creating;
  } else {
    try {
      creating = chrome.offscreen.createDocument({
        url: 'src/offscreen/offscreen.html',
        reasons: ['WORKERS'],
        justification: 'Perform CPU-intensive secret scanning via regex.',
      });
      await creating;
    } catch (error) {
      console.warn('[H4mzaX] An error has occurred creating an offscreen document within the extension', error);
    } finally {
      creating = null;
    }
  }
}

/**
 * Coordinates the passive scan for a given page with domain filtering.
 */
async function runPassiveScan(pageData, tabId, pageKey, currentUrl) {
  if (!tabId) {
    return;
  }

  // Get current domain for filtering
  let currentDomain = '';
  try {
    currentDomain = new URL(currentUrl).hostname;
  } catch (e) {
    console.warn(`[H4mzaX] Could not parse domain from ${currentUrl}`);
    return;
  }

  const allContentSources = [
    { source: 'HTML Document', content: pageData.html, isTooLarge: false },
    ...pageData.inlineScripts.map((script, i) => ({
      source: `Inline Script #${i + 1}`,
      content: script,
      isTooLarge: false
    })),
  ];

  // Only fetch external scripts from the same domain
  const externalScriptPromises = pageData.externalScripts.map(url =>
    throttledFetch(url, currentDomain).then(content => {
      if (content) {
        return { source: url, content, isTooLarge: false };
      }
      return null;
    })
  );

  const fetchedScripts = await Promise.all(externalScriptPromises);

  fetchedScripts.forEach(script => {
    if (script) {
      allContentSources.push(script);
    }
  });

  const contentMap = {};
  const sourcesForOffscreen = allContentSources
    .filter(s => s.content)
    .map(s => {
      const contentSize = new Blob([s.content]).size;
      const isTooLarge = contentSize > MAX_CONTENT_SIZE_BYTES;
      if (!isTooLarge) {
        contentMap[s.source] = s.content;
      }
      return { source: s.source, content: s.content, isTooLarge: isTooLarge };
    });

  const serializableRules = secretRules.map(rule => ({
    ...rule,
    regex: {
      source: rule.regex.source,
      flags: rule.regex.flags
    }
  }));

  const browserName = await checkBrowser();

  if (browserName === 'chrome') {
    await getOrCreateOffscreenDocument();

    try {
      await chrome.runtime.sendMessage({ type: 'ping', target: 'offscreen' });
    } catch (e) {
      console.warn(`[H4mzaX] Offscreen document not responsive for tab ${tabId}.`, e);
    }

    const response = await chrome.runtime.sendMessage({
      type: 'scanContent',
      target: 'offscreen',
      allContentSources: sourcesForOffscreen,
      serializableRules: serializableRules
    });

    if (response && response.status === 'success') {
      if (removedTabs.has(tabId)) {
        console.log(`[H4mzaX] Scan for closed tab ${tabId} was canceled. Discarding results.`);
        removedTabs.delete(tabId);
        clearStaleLocalCache(`source-viewer-${tabId}`, -1);
        chrome.storage.local.get(null, (allItems) => {
          const keysToRemove = Object.keys(allItems).filter(key => key.startsWith(`${tabId}|`));
          if (keysToRemove.length > 0) {
            chrome.storage.local.remove(keysToRemove);
          }
        });
        return;
      }
      const findings = response.data;
      const findingsCount = findings.length;
      scannedPages.set(pageKey, { findingsCount: findingsCount });

      try {
        if (findingsCount == 0) {
          await chrome.storage.local.set({
            [pageKey]: {
              status: 'complete',
              results: findings,
              contentMap: {},
            }
          });
        } else {
          await chrome.storage.local.set({
            [pageKey]: {
              status: 'complete',
              results: findings,
              contentMap: contentMap,
            }
          });
        }
      } catch (error) {
        if (error.message.toLowerCase().includes('quota')) {
          await chrome.storage.local.set({
            [pageKey]: { status: 'complete', results: findings, contentMap: {} }
          });
        }
      }

      await updateActionUI(tabId, findings.length);

    } else {
      console.warn(`[H4mzaX] Offscreen scan failed for tab ${tabId}:`, response ? response.message : "No response received");
      await updateActionUI(tabId, 0);
      scannedPages.delete(pageKey);
      await chrome.storage.local.remove(pageKey);
    }

  } else {
    // Firefox handling remains the same but with H4mzaX branding
    const scanWorker = new Worker(
      browser.runtime.getURL("src/offscreen/firefox-scan-worker.js"),
      { type: 'module' }
    );

    scanWorker.onmessage = async (event) => {
      const response = event.data;
      if (response && response.status === 'success') {
        if (removedTabs.has(tabId)) {
          console.log(`[H4mzaX] Scan for closed tab ${tabId} was canceled. Discarding results.`);
          removedTabs.delete(tabId);
          clearStaleLocalCache(`source-viewer-${tabId}`, -1);
          browser.storage.local.get(null, (allItems) => {
            const keysToRemove = Object.keys(allItems).filter(key => key.startsWith(`${tabId}|`));
            if (keysToRemove.length > 0) {
              browser.storage.local.remove(keysToRemove);
            }
          });
          return;
        }
        const findings = response.data;
        const findingsCount = findings.length;
        scannedPages.set(pageKey, { findingsCount: findingsCount });

        try {
          if (findingsCount == 0) {
            await chrome.storage.local.set({
              [pageKey]: { status: 'complete', results: findings, contentMap: {} }
            });
          } else {
            await chrome.storage.local.set({
              [pageKey]: { status: 'complete', results: findings, contentMap: contentMap }
            });
          }
        } catch (error) {
          if (error.message.toLowerCase().includes('quota')) {
            await chrome.storage.local.set({
              [pageKey]: { status: 'complete', results: findings, contentMap: {} }
            });
          }
        }
        await updateActionUI(tabId, findings.length);
      } else {
        console.warn(`[H4mzaX] Worker scan failed for tab ${tabId}:`, response ? response.message : "No response received");
        await updateActionUI(tabId, 0);
        scannedPages.delete(pageKey);
        await browser.storage.local.remove(pageKey);
      }
      scanWorker.terminate();
    };

    scanWorker.onerror = async (error) => {
      console.warn(`[H4mzaX] Worker scan failed for tab ${tabId}:`, error);
      await updateActionUI(tabId, 0);
      scannedPages.delete(pageKey);
      await browser.storage.local.remove(pageKey);
      scanWorker.terminate();
    };

    scanWorker.postMessage({ allContentSources: sourcesForOffscreen, serializableRules: serializableRules });
  }
}

/**
 * Centralized function to set the action icon and the storage state.
 */
async function setIconAndState(tabId, state) {
  if (!(await isValidTab(tabId))) {
    return;
  }
  const browserName = await checkBrowser();
  let iconsPath = 'icons'
  if (browserName === 'firefox') {
    iconsPath = 'src/icons'
  }
  try {
    if (state === 'scanning') {
      chrome.action.setIcon({ tabId, path: `${iconsPath}/icon-scanning-128.png` });
      chrome.action.setTitle({ tabId, title: 'Passive scanning in progress...' });
      chrome.action.setBadgeText({ tabId, text: '...' });
      chrome.action.setBadgeBackgroundColor({ tabId, color: '#FDB813' });

      const tab = await chrome.tabs.get(tabId);
      if (tab && tab.url) {
        const pageKey = `${tabId}|${tab.url}`;
        await chrome.storage.local.set({ [pageKey]: { status: 'scanning' } });
      }
    } else {
      chrome.action.setIcon({ tabId, path: `${iconsPath}/icon-notfound-128.png` });
      chrome.action.setTitle({ tabId, title: '' });
      chrome.action.setBadgeText({ tabId, text: '' });
    }
  } catch (error) {
    if (error.message.includes('No tab with id')) return;
    console.warn(`[H4mzaX] Error in setIconAndState for tab ${tabId}:`, error);
  }
}

/**
 * Updates the title of a specific tab to reflect the number of findings.
 */
async function updateTabTitle(tabId, findingsCount) {
  if (!(await isValidTab(tabId))) {
    return;
  }
  try {
    await chrome.scripting.executeScript({
      target: { tabId: tabId },
      func: (count) => {
        const oldPrefixRegex = /^\[H4mzaX \(\d+\)\] /;
        const originalTitle = document.title.replace(oldPrefixRegex, '');

        if (count > 0) {
          document.title = `[H4mzaX (${count})] ${originalTitle}`;
        } else {
          document.title = originalTitle;
        }
      },
      args: [findingsCount],
    });
  } catch (error) {
    if (error.message.includes("Cannot access a chrome:// URL")) return;
    console.warn(`[H4mzaX] Could not update title for tab ${tabId}:`, error.message);
  }
}

/**
 * Updates the extension's action icon and badge based on the number of findings.
 */
async function updateActionUI(tabId, findingsCount) {
  if (!(await isValidTab(tabId))) {
    return;
  }

  const browserName = await checkBrowser();
  let iconsPath = 'icons'
  if (browserName === 'firefox') {
    iconsPath = 'src/icons'
  }

  try {
    if (findingsCount > 0) {
      chrome.action.setIcon({ tabId, path: `${iconsPath}/icon-found-128.png` });
      chrome.action.setBadgeText({ tabId, text: findingsCount.toString() });
      chrome.action.setTitle({ tabId, title: `Found ${findingsCount} potential secrets` })
      chrome.action.setBadgeBackgroundColor({ tabId, color: '#D92A2A' });
    } else {
      chrome.action.setIcon({ tabId, path: `${iconsPath}/icon-notfound-128.png` });
      chrome.action.setBadgeText({ tabId, text: '' });
      chrome.action.setTitle({ tabId, title: '' });
    }

    const { showTitleNotification } = await chrome.storage.sync.get({ showTitleNotification: true });
    if (showTitleNotification) {
      await updateTabTitle(tabId, findingsCount);
    } else {
      await updateTabTitle(tabId, 0);
    }
  } catch (error) {
    if (error.message.includes('No tab with id')) {
      console.warn("[H4mzaX] The tab that we were working on was prematurely closed")
      return;
    } else {
      console.warn("[H4mzaX] There was an uncaught error when updating the tab icon: ", error)
    }
  }
}

/**
 * Scrapes the initial content from the active web page.
 */
function scrapePageContent() {
  const scripts = Array.from(document.scripts);
  const inlineScripts = scripts
    .filter(script => !script.src)
    .map(script => script.textContent);
  const externalScripts = scripts
    .filter(script => script.src)
    .map(script => script.src);
  return {
    html: document.documentElement.outerHTML,
    inlineScripts,
    externalScripts,
  };
}