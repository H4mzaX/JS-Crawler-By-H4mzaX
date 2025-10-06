/**
 * @fileoverview Simplified H4mzaX Popup Script
 * Non-module version to avoid import issues
 */

let activeTab;
let activeTabId;
let activeTabUrl;

/**
 * Simple isScannable check without imports
 */
async function isScannable(url) {
  if (!url || !url.startsWith('http') ||
    url.startsWith('https://chrome.google.com/webstore') ||
    url.startsWith('https://chromewebstore.google.com/') ||
    url.startsWith('https://addons.mozilla.org')) {
    return false;
  }
  return true;
}

/**
 * Updates the entire popup UI based on whether scanning is enabled or disabled.
 */
async function updateUIVisibility(isEnabled) {
  const mainContent = document.getElementById('main-content');
  const disabledContent = document.getElementById('disabled-content');
  const scanButton = document.getElementById('scan-button');

  if (isEnabled) {
    mainContent.style.display = 'block';
    disabledContent.style.display = 'none';

    const scannable = await isScannable(activeTabUrl);
    if (scanButton) {
      scanButton.disabled = !scannable;
      scanButton.title = scannable ? "" : "This page cannot be scanned.";
    }

    loadAndRenderSecrets(activeTab, scannable);
  } else {
    mainContent.style.display = 'none';
    disabledContent.style.display = 'block';
    if (scanButton) {
      scanButton.disabled = true;
      scanButton.title = "Scanning is turned off.";
    }
  }
}

/**
 * Main initialization function
 */
async function initializePopup() {
  console.log('[H4mzaX] Initializing popup...');
  
  try {
    const scanButton = document.getElementById('scan-button');
    const rescanPassiveButton = document.getElementById('rescan-passive-btn');
    const scanToggle = document.getElementById('scan-toggle');

    [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });

    if (!activeTab || !activeTab.id) {
      console.error("[H4mzaX] Could not get active tab.");
      return;
    }

    const scannable = await isScannable(activeTab.url);

    activeTabId = activeTab.id;
    activeTabUrl = activeTab.url;

    const { isScanningEnabled } = await chrome.storage.sync.get({ isScanningEnabled: true });
    scanToggle.checked = isScanningEnabled;
    await updateUIVisibility(isScanningEnabled);

    scanToggle.addEventListener('change', async (event) => {
      const isEnabled = event.target.checked;
      await chrome.storage.sync.set({ isScanningEnabled: isEnabled });

      chrome.runtime.sendMessage({
        type: 'SCANNING_STATE_CHANGED',
        isEnabled: isEnabled
      });

      await updateUIVisibility(isEnabled);
    });

    if (!scannable) {
      scanButton.disabled = true;
      scanButton.title = "This page cannot be scanned.";
    }

    loadAndRenderSecrets(activeTab, scannable);

    const manifest = chrome.runtime.getManifest();
    const versionDisplay = document.getElementById('version-display');
    if (versionDisplay) {
      versionDisplay.textContent = `v${manifest.version}`;
    }

    scanButton.addEventListener('click', async () => {
      await chrome.runtime.sendMessage({
        type: 'SCAN_PAGE',
        tabId: activeTabId
      });
      window.close();
    });

    rescanPassiveButton.addEventListener('click', () => {
      chrome.runtime.sendMessage({
        type: 'FORCE_PASSIVE_RESCAN',
        tabId: activeTabId
      });

      const findingsList = document.getElementById('findings-list');
      if (findingsList) {
        findingsList.innerHTML = '<div class="no-findings"><span>Rescanning...</span></div>';
      }
    });

    const settingsButton = document.getElementById('settings-btn');
    if (settingsButton) {
      settingsButton.addEventListener('click', () => {
        chrome.runtime.openOptionsPage();
      });
    }
    
    console.log('[H4mzaX] Popup initialized successfully');
    
  } catch (error) {
    console.error('[H4mzaX] Error initializing popup:', error);
  }
}

/**
 * Load and render secrets
 */
async function loadAndRenderSecrets(tab, isScannable = true) {
  const findingsList = document.getElementById('findings-list');
  if (!findingsList) return;

  const pageKey = `${tab.id}|${tab.url}`;

  findingsList.innerHTML = '<div class="no-findings"><span>Loading findings...</span></div>';

  try {
    const data = await chrome.storage.local.get(pageKey);
    renderContent(data[pageKey], findingsList, isScannable);
  } catch (error) {
    console.warn("[H4mzaX] Error fetching local data:", error);
    findingsList.innerHTML = '<div class="no-findings"><span>Error loading findings.</span></div>';
  }
}

/**
 * Render content in the findings list
 */
function renderContent(storedData, findingsList, isScannable = true) {
  findingsList.innerHTML = '';
  const rescanButton = document.getElementById('rescan-passive-btn');
  const findingsCountSpan = document.getElementById('findings-count');

  if (!isScannable) {
    findingsList.innerHTML = '<div class="no-findings"><span>This page type cannot be scanned for secrets.</span></div>';
    return;
  }

  if (!storedData || !storedData.status) {
    findingsList.innerHTML = `
      <div class="no-findings">
        This page needs to be reloaded.
        <button id="reload-btn" class="btn-icon">
          <svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960" width="24px" fill="#e3e3e3">
            <path d="M480-160q-134 0-227-93t-93-227q0-134 93-227t227-93q69 0 132 28.5T720-690v-110h80v280H520v-80h168q-32-56-87.5-88T480-720q-100 0-170 70t-70 170q0 100 70 170t170 70q77 0 139-44t87-116h84q-28 106-114 173t-196 67Z"/>
          </svg>
        </button>
      </div>`;
    
    const reloadBtn = document.getElementById('reload-btn');
    if (reloadBtn) {
      reloadBtn.addEventListener('click', () => {
        chrome.tabs.reload(activeTabId);
      });
    }
    return;
  }

  if (storedData.status === 'scanning') {
    findingsCountSpan.innerText = '';
    findingsList.innerHTML = '<div class="no-findings"><span>Secret scanning in progress...</span></div>';
    return;
  }

  const findings = storedData.results;
  const contentMap = storedData.contentMap || {};

  if (rescanButton) {
    rescanButton.style.display = 'inline-flex';
  }

  if (!findings || findings.length === 0) {
    findingsList.innerHTML = '<div class="no-findings"><span>No secrets found.</span></div>';
    return;
  }

  findingsCountSpan.innerText = `(${findings.length})`;

  for (const finding of findings) {
    const card = document.createElement('div');
    card.className = 'finding-card';
    const truncatedSecret = finding.secret.length > 100 ? `${finding.secret.substring(0, 97)}...` : finding.secret;
    let description = finding.description
      ? `<p class="description">About: <span>${finding.description}</span></p>`
      : '';

    let locationHTML = '';
    if (finding.line && finding.column) {
      locationHTML = `<span class="finding-location">:${finding.line}:${finding.column}</span>`;
    }

    let sourceFormatted = '';
    if (finding.source.startsWith('http')) {
      sourceFormatted = `<a target="_blank" href="${finding.source}">${finding.source}</a>${locationHTML}`;
    } else {
      sourceFormatted = `${finding.source}${locationHTML}`;
    }

    card.innerHTML = `
      <h2>${finding.id}</h2>
      ${description}
      <p class="source">Source: <span>${sourceFormatted}</span></p>
      <p class="secret-found"><code>${truncatedSecret}</code></p>
    `;

    const button = document.createElement('button');
    button.className = 'btn btn-primary';
    button.textContent = 'View Source';
    if (finding.isSourceTooLarge || !contentMap[finding.source]) {
      button.disabled = true;
      button.title = 'Source file is too large to be displayed.';
    } else {
      button.onclick = async () => {
        alert(`Found in: ${finding.source}\nSecret: ${finding.secret}`);
      };
    }

    card.appendChild(button);
    findingsList.appendChild(card);
  }
}

/**
 * Storage change listener
 */
function storageChangeListener(changes, areaName) {
  const findingsList = document.getElementById('findings-list');
  if (!activeTab) return;
  const pageKey = `${activeTabId}|${activeTabUrl}`;

  if (areaName === 'local' && changes[pageKey] && findingsList) {
    const updatedData = changes[pageKey].newValue;
    renderContent(updatedData, findingsList, true);
  }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', initializePopup);

// Listen for storage changes
chrome.storage.onChanged.addListener(storageChangeListener);