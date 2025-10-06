// H4mzaX - Modern JavaScript Security Scanner
// Enhanced popup script with n8n-inspired UI

class H4mzaXPopup {
    constructor() {
        this.extensionEnabled = true;
        this.currentDomain = '';
        this.findings = [];
        this.isScanning = false;
        this.activeTab = null;
        this.activeTabId = null;
        this.activeTabUrl = '';
        
        this.init();
    }

    async init() {
        console.log('[H4mzaX] Initializing modern popup...');
        
        // Initialize UI elements
        this.initializeElements();
        
        // Set up event listeners
        this.setupEventListeners();
        
        // Load saved state
        await this.loadExtensionState();
        
        // Get current tab info
        await this.getCurrentTabInfo();
        
        // Check if page is scannable
        await this.checkScannability();
        
        // Update UI based on state
        this.updateUI();
        
        // Auto-load findings if available
        this.loadStoredFindings();
        
        // Set version display
        this.setVersionDisplay();
        
        console.log('[H4mzaX] Modern popup initialized successfully');
    }

    initializeElements() {
        // Core UI elements
        this.extensionToggle = document.getElementById('extensionToggle');
        this.mainContent = document.getElementById('main-content');
        this.disabledContent = document.getElementById('disabled-content');
        this.startScanBtn = document.getElementById('startScan');
        this.findingsCount = document.getElementById('findings-count');
        this.findingsList = document.getElementById('findings-list');
        this.noFindings = document.getElementById('no-findings');
        this.loadingState = document.getElementById('loading-state');
        this.versionDisplay = document.getElementById('version-display');
        this.settingsBtn = document.getElementById('settings-btn');
        this.exportBtn = document.getElementById('export-btn');
        this.rescanBtn = document.getElementById('rescan-btn');
    }

    setupEventListeners() {
        // Extension toggle
        this.extensionToggle?.addEventListener('change', (e) => {
            this.toggleExtension(e.target.checked);
        });

        // Start scan button
        this.startScanBtn?.addEventListener('click', () => {
            this.startScan();
        });

        // Settings button
        this.settingsBtn?.addEventListener('click', () => {
            this.openSettings();
        });

        // Export button  
        this.exportBtn?.addEventListener('click', () => {
            this.exportFindings();
        });
        
        // Rescan button
        this.rescanBtn?.addEventListener('click', () => {
            this.forceRescan();
        });

        // Listen for storage changes (existing background script behavior)
        chrome.storage.onChanged.addListener((changes, areaName) => {
            if (areaName === 'local' && this.activeTabId && this.activeTabUrl) {
                const pageKey = `${this.activeTabId}|${this.activeTabUrl}`;
                if (changes[pageKey]) {
                    const updatedData = changes[pageKey].newValue;
                    this.renderStoredContent(updatedData);
                }
            }
        });
        
        // Listen for messages from background script
        chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
            if (request.action === 'scanComplete') {
                this.handleScanResults(request.results);
                sendResponse({ received: true });
            } else if (request.action === 'scanProgress') {
                this.updateScanProgress(request.progress);
                sendResponse({ received: true });
            }
            // Don't return true unless we actually need async response
        });
    }

    async loadExtensionState() {
        try {
            // Use the existing storage key from background script
            const result = await chrome.storage.sync.get(['isScanningEnabled']);
            this.extensionEnabled = result.isScanningEnabled !== false;
            
            if (this.extensionToggle) {
                this.extensionToggle.checked = this.extensionEnabled;
            }
        } catch (error) {
            console.error('Error loading extension state:', error);
            this.extensionEnabled = true;
        }
    }

    async getCurrentTabInfo() {
        try {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            if (tab) {
                this.activeTab = tab;
                this.activeTabId = tab.id;
                this.activeTabUrl = tab.url;
                
                const url = new URL(tab.url);
                this.currentDomain = url.hostname;
            }
        } catch (error) {
            console.error('Error getting current tab:', error);
        }
    }

    async checkScannability() {
        if (!this.activeTabUrl) return;
        
        try {
            // Use the same logic as background script
            this.isScannable = this.activeTabUrl.startsWith('http') &&
                !this.activeTabUrl.startsWith('https://chrome.google.com/webstore') &&
                !this.activeTabUrl.startsWith('https://chromewebstore.google.com/') &&
                !this.activeTabUrl.startsWith('https://addons.mozilla.org');
                
            if (this.startScanBtn && !this.isScannable) {
                this.startScanBtn.disabled = true;
                this.startScanBtn.title = 'This page cannot be scanned.';
            }
        } catch (error) {
            console.error('Error checking scannability:', error);
            this.isScannable = false;
        }
    }

    updateUI() {
        if (!this.extensionEnabled) {
            this.showDisabledState();
        } else {
            this.showEnabledState();
        }
    }

    showDisabledState() {
        if (this.mainContent) this.mainContent.style.display = 'none';
        if (this.disabledContent) this.disabledContent.style.display = 'flex';
    }

    showEnabledState() {
        if (this.mainContent) this.mainContent.style.display = 'block';
        if (this.disabledContent) this.disabledContent.style.display = 'none';
    }

    async toggleExtension(enabled) {
        this.extensionEnabled = enabled;
        
        try {
            // Use the existing storage key and message format
            await chrome.storage.sync.set({ isScanningEnabled: enabled });
            
            // Send message using existing background script format
            const response = await chrome.runtime.sendMessage({
                type: 'SCANNING_STATE_CHANGED',
                isEnabled: enabled
            });
            
            if (chrome.runtime.lastError) {
                console.error('Chrome runtime error:', chrome.runtime.lastError);
            }
            
            this.updateUI();
            
            if (!enabled) {
                // Clear findings when disabling
                this.clearFindings();
            }
        } catch (error) {
            console.error('Error toggling extension:', error);
        }
    }

    async startScan() {
        if (!this.extensionEnabled || this.isScanning || !this.isScannable) return;
        
        this.isScanning = true;
        this.showLoadingState();
        
        try {
            // Use the existing background script message format to trigger overlay
            const response = await chrome.runtime.sendMessage({
                type: 'SCAN_PAGE',
                tabId: this.activeTabId
            });
            
            if (response && response.status === 'ok') {
                // Close popup after starting scan (like original behavior)
                window.close();
            } else if (response && response.status === 'disabled') {
                this.handleScanError('Scanning is disabled. Please enable it first.');
            } else {
                this.handleScanError('Failed to start scan. Please try again.');
            }
        } catch (error) {
            console.error('Error starting scan:', error);
            this.handleScanError('Failed to start scan. Please try again.');
        }
    }
    
    async forceRescan() {
        if (!this.extensionEnabled || !this.activeTabId) return;
        
        this.showLoadingState();
        
        try {
            // Use existing background script message format for force rescan
            const response = await chrome.runtime.sendMessage({
                type: 'FORCE_PASSIVE_RESCAN',
                tabId: this.activeTabId
            });
            
            if (chrome.runtime.lastError) {
                console.error('Chrome runtime error:', chrome.runtime.lastError);
                this.handleScanError('Failed to rescan. Please try again.');
                return;
            }
            
            // Show scanning state immediately
            if (this.findingsList) {
                this.findingsList.innerHTML = '<div class="no-findings">Rescanning...</div>';
            }
        } catch (error) {
            console.error('Error forcing rescan:', error);
            this.handleScanError('Failed to rescan. Please try again.');
        }
    }

    async getScanSettings() {
        try {
            const result = await chrome.storage.sync.get(['scanSettings']);
            return result.scanSettings || {
                scanDepth: 'medium',
                includeSubdomains: false,
                scanTimeout: 30000,
                enableAdvancedPatterns: true
            };
        } catch (error) {
            console.error('Error getting scan settings:', error);
            return {
                scanDepth: 'medium',
                includeSubdomains: false,
                scanTimeout: 30000,
                enableAdvancedPatterns: true
            };
        }
    }

    showLoadingState() {
        if (this.loadingState) this.loadingState.style.display = 'block';
        if (this.noFindings) this.noFindings.style.display = 'none';
        if (this.startScanBtn) {
            this.startScanBtn.disabled = true;
            this.startScanBtn.textContent = 'Scanning...';
        }
    }

    hideLoadingState() {
        if (this.loadingState) this.loadingState.style.display = 'none';
        if (this.startScanBtn) {
            this.startScanBtn.disabled = false;
            this.startScanBtn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M9.5 13a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zm0-5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zm4.5 5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zm0-5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zm4.5 5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zm0-5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0z"/></svg><span>Scan Current Page</span>';
        }
        this.isScanning = false;
    }

    handleScanResults(results) {
        this.hideLoadingState();
        
        if (results && results.findings && results.findings.length > 0) {
            this.findings = results.findings;
            this.displayFindings();
            this.storeFindings();
        } else {
            this.showNoFindings();
        }
    }

    handleScanError(message) {
        this.hideLoadingState();
        
        // Show error in findings area
        if (this.findingsList) {
            this.findingsList.innerHTML = `
                <div class="finding-card" style="border-left-color: #f56565;">
                    <h2 style="color: #e53e3e;">Scan Error</h2>
                    <p class="source">${message}</p>
                </div>
            `;
        }
        
        if (this.findingsCount) {
            this.findingsCount.textContent = '0';
        }
    }

    displayFindings() {
        if (!this.findingsList || !this.findings) return;
        
        this.findingsList.innerHTML = '';
        
        this.findings.forEach((finding, index) => {
            const findingCard = this.createFindingCard(finding, index);
            this.findingsList.appendChild(findingCard);
        });
        
        // Update findings count
        if (this.findingsCount) {
            this.findingsCount.textContent = this.findings.length.toString();
        }
        
        // Hide no findings message
        if (this.noFindings) {
            this.noFindings.style.display = 'none';
        }
    }

    createFindingCard(finding, index) {
        const card = document.createElement('div');
        card.className = 'finding-card';
        card.style.animationDelay = `${index * 0.1}s`;
        
        const severityColor = this.getSeverityColor(finding.severity);
        card.style.setProperty('--accent-color', severityColor);
        
        card.innerHTML = `
            <h2>${this.escapeHtml(finding.type || 'Security Issue')}</h2>
            <p class="source">
                <strong>Source:</strong> ${this.escapeHtml(finding.source || 'Unknown')}
            </p>
            ${finding.secret ? `
                <div class="secret-found">
                    <strong>Found Secret:</strong>
                    <code>${this.escapeHtml(finding.secret)}</code>
                </div>
            ` : ''}
            ${finding.description ? `
                <p class="description">${this.escapeHtml(finding.description)}</p>
            ` : ''}
        `;
        
        return card;
    }

    getSeverityColor(severity) {
        switch (severity?.toLowerCase()) {
            case 'high': return '#e53e3e';
            case 'medium': return '#d69e2e';
            case 'low': return '#38a169';
            default: return '#667eea';
        }
    }

    showNoFindings() {
        if (this.noFindings) {
            this.noFindings.style.display = 'block';
        }
        
        if (this.findingsCount) {
            this.findingsCount.textContent = '0';
        }
        
        if (this.findingsList) {
            this.findingsList.innerHTML = '';
        }
        
        this.findings = [];
    }

    clearFindings() {
        this.findings = [];
        if (this.findingsList) {
            this.findingsList.innerHTML = '';
        }
        if (this.findingsCount) {
            this.findingsCount.textContent = '0';
        }
        if (this.noFindings) {
            this.noFindings.style.display = 'none';
        }
        
        // Clear stored findings
        this.clearStoredFindings();
    }

    async storeFindings() {
        if (!this.currentDomain || !this.findings) return;
        
        try {
            const key = `findings_${this.currentDomain}`;
            await chrome.storage.local.set({
                [key]: {
                    findings: this.findings,
                    timestamp: Date.now(),
                    domain: this.currentDomain
                }
            });
        } catch (error) {
            console.error('Error storing findings:', error);
        }
    }

    async loadStoredFindings() {
        if (!this.activeTab || !this.activeTabId || !this.activeTabUrl) return;
        
        try {
            // Use the same storage format as background script
            const pageKey = `${this.activeTabId}|${this.activeTabUrl}`;
            const result = await chrome.storage.local.get([pageKey]);
            
            const storedData = result[pageKey];
            this.renderStoredContent(storedData);
            
        } catch (error) {
            console.error('Error loading stored findings:', error);
            this.showNoFindings();
        }
    }
    
    renderStoredContent(storedData) {
        const findingsList = this.findingsList;
        if (!findingsList) return;
        
        // Hide rescan button by default
        if (this.rescanBtn) {
            this.rescanBtn.style.display = 'none';
        }
        
        if (!this.isScannable) {
            findingsList.innerHTML = '<div class="no-findings">This page type cannot be scanned for secrets.</div>';
            return;
        }
        
        if (!storedData || !storedData.status) {
            findingsList.innerHTML = '<div class="no-findings">This page needs to be reloaded to start scanning.</div>';
            return;
        }
        
        if (storedData.status === 'scanning') {
            this.showLoadingState();
            return;
        }
        
        // Show rescan button when we have completed data
        if (this.rescanBtn && storedData.status === 'complete') {
            this.rescanBtn.style.display = 'inline-flex';
        }
        
        const findings = storedData.results;
        if (!findings || findings.length === 0) {
            this.showNoFindings();
            return;
        }
        
        // Convert to our format and display
        this.findings = findings.map(finding => ({
            type: finding.id || 'Security Issue',
            source: finding.source || 'Unknown',
            secret: finding.secret || '',
            description: finding.description || '',
            severity: 'medium' // Default severity
        }));
        
        this.displayFindings();
    }

    async clearStoredFindings() {
        if (!this.currentDomain) return;
        
        try {
            const key = `findings_${this.currentDomain}`;
            await chrome.storage.local.remove([key]);
        } catch (error) {
            console.error('Error clearing stored findings:', error);
        }
    }

    openSettings() {
        // Open options page
        chrome.runtime.openOptionsPage();
    }

    exportFindings() {
        if (!this.findings || this.findings.length === 0) {
            return;
        }
        
        const exportData = {
            domain: this.currentDomain,
            scanDate: new Date().toISOString(),
            findingsCount: this.findings.length,
            findings: this.findings,
            exportedBy: 'H4mzaX v2.0.0'
        };
        
        const blob = new Blob([JSON.stringify(exportData, null, 2)], {
            type: 'application/json'
        });
        
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `h4mzax-findings-${this.currentDomain}-${Date.now()}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    updateScanProgress(progress) {
        // Update loading state with progress if needed
        const loadingText = document.querySelector('#loading-state p');
        if (loadingText && progress) {
            loadingText.textContent = `Scanning... ${progress.current}/${progress.total}`;
        }
    }

    setVersionDisplay() {
        if (this.versionDisplay) {
            const manifest = chrome.runtime.getManifest();
            this.versionDisplay.textContent = `v${manifest.version}`;
        }
    }
    
    escapeHtml(unsafe) {
        if (!unsafe) return '';
        return unsafe
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }
}

// Initialize popup when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new H4mzaXPopup();
});

// Handle popup close
window.addEventListener('beforeunload', () => {
    // Clean up any resources if needed
});
