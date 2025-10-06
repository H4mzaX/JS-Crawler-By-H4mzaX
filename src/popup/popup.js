// H4mzaX - Modern JavaScript Security Scanner
// Enhanced popup script with Apple-style animations

class H4mzaXPopup {
    constructor() {
        this.extensionEnabled = true;
        this.currentDomain = '';
        this.findings = [];
        this.isScanning = false;
        this.activeTab = null;
        this.activeTabId = null;
        this.activeTabUrl = '';
        
        // Animation state
        this.isAnimating = false;
        this.animationQueue = [];
        this.prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        
        this.init();
    }

    async init() {
        console.log('[H4mzaX] Initializing modern popup...');
        
        // Check if extension context is valid
        try {
            chrome.runtime.getURL('test'); // Test if extension context is valid
        } catch (error) {
            console.error('[H4mzaX] Extension context invalidated. Please reload the extension.');
            this.showExtensionError();
            return;
        }
        
        try {
            // Initialize UI elements
            this.initializeElements();
            
            // Set up event listeners
            this.setupEventListeners();
            
            // Initialize animation system
            this.initializeAnimations();
            
            // Load saved state
            await this.loadExtensionState();
            
            // Get current tab info
            await this.getCurrentTabInfo();
            
            // Check if page is scannable
            await this.checkScannability();
            
            // Update UI based on state with animation
            await this.updateUI();
            
            // Auto-load findings if available
            this.loadStoredFindings();
            
            // Set version display
            this.setVersionDisplay();
            
            console.log('[H4mzaX] Modern popup initialized successfully');
        } catch (error) {
            console.error('[H4mzaX] Error initializing popup:', error);
            this.showExtensionError(error.message);
        }
    }
    
    initializeAnimations() {
        // Add performance optimizations for animations
        document.documentElement.style.setProperty('--reduce-motion', 
            this.prefersReducedMotion ? '1' : '0');
            
        // Add GPU acceleration classes to animated elements
        const animatedElements = document.querySelectorAll(
            '.btn, .finding-card, .header, .footer-container'
        );
        
        animatedElements.forEach(el => {
            el.classList.add('gpu-accelerate');
        });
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
            // Check extension context before accessing storage
            if (!chrome.runtime?.id) {
                throw new Error('Extension context invalidated');
            }
            
            // Use the existing storage key from background script
            const result = await chrome.storage.sync.get(['isScanningEnabled']);
            this.extensionEnabled = result.isScanningEnabled !== false;
            
            if (this.extensionToggle) {
                this.extensionToggle.checked = this.extensionEnabled;
            }
        } catch (error) {
            console.error('Error loading extension state:', error);
            this.extensionEnabled = true;
            
            if (error.message.includes('invalidated')) {
                this.showExtensionError('Extension needs to be reloaded');
            }
        }
    }

    async getCurrentTabInfo() {
        try {
            // Check extension context
            if (!chrome.runtime?.id) {
                throw new Error('Extension context invalidated');
            }
            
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
            
            if (error.message.includes('invalidated')) {
                this.showExtensionError('Extension context invalidated');
            }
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

    async updateUI() {
        if (!this.extensionEnabled) {
            await this.showDisabledState();
        } else {
            await this.showEnabledState();
        }
    }

    async showDisabledState() {
        await this.animateStateTransition(this.mainContent, this.disabledContent);
    }

    async showEnabledState() {
        await this.animateStateTransition(this.disabledContent, this.mainContent);
    }
    
    async animateStateTransition(hideElement, showElement) {
        if (this.prefersReducedMotion) {
            // Skip animations for reduced motion preference
            if (hideElement) hideElement.style.display = 'none';
            if (showElement) showElement.style.display = 'block';
            return;
        }
        
        if (this.isAnimating) return;
        this.isAnimating = true;
        
        try {
            // Animate out current element
            if (hideElement && hideElement.style.display !== 'none') {
                hideElement.style.animation = 'slideDownFadeOut 200ms cubic-bezier(0.55, 0.055, 0.675, 0.19) forwards';
                await this.waitForAnimation(hideElement);
                hideElement.style.display = 'none';
            }
            
            // Animate in new element
            if (showElement) {
                showElement.style.display = hideElement === this.disabledContent ? 'block' : 'flex';
                showElement.style.animation = 'slideUpFadeIn 300ms cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards';
                await this.waitForAnimation(showElement);
            }
        } finally {
            this.isAnimating = false;
        }
    }

    async toggleExtension(enabled) {
        if (this.isAnimating) return;
        
        this.extensionEnabled = enabled;
        
        // Add haptic feedback simulation
        this.triggerHapticFeedback();
        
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
            
            await this.updateUI();
            
            if (!enabled) {
                // Clear findings when disabling with animation
                await this.clearFindings();
            }
        } catch (error) {
            console.error('Error toggling extension:', error);
        }
    }

    async startScan() {
        if (!this.extensionEnabled || this.isScanning || !this.isScannable || this.isAnimating) return;
        
        this.isScanning = true;
        
        // Add button press animation
        await this.animateButtonPress(this.startScanBtn);
        await this.showLoadingState();
        
        try {
            // Use the existing background script message format to trigger overlay
            const response = await chrome.runtime.sendMessage({
                type: 'SCAN_PAGE',
                tabId: this.activeTabId
            });
            
            if (response && response.status === 'ok') {
                // Animate out before closing
                await this.animatePopupClose();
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

    async showLoadingState() {
        if (this.prefersReducedMotion) {
            // Immediate state change for reduced motion
            if (this.loadingState) this.loadingState.style.display = 'block';
            if (this.noFindings) this.noFindings.style.display = 'none';
            if (this.startScanBtn) {
                this.startScanBtn.disabled = true;
                this.startScanBtn.innerHTML = '<span>Scanning...</span>';
            }
            return;
        }
        
        // Animate loading state
        if (this.loadingState) {
            this.loadingState.style.display = 'block';
            this.loadingState.classList.add('animate-scale-in');
        }
        
        if (this.noFindings) {
            await this.animateOut(this.noFindings);
            this.noFindings.style.display = 'none';
        }
        
        if (this.startScanBtn) {
            this.startScanBtn.disabled = true;
            this.startScanBtn.style.transform = 'scale(0.95)';
            
            // Animate button text change
            await this.animateTextChange(this.startScanBtn, 
                '<span class="animate-fade-in">Scanning...</span>');
            
            setTimeout(() => {
                if (this.startScanBtn) {
                    this.startScanBtn.style.transform = '';
                }
            }, 150);
        }
    }

    async hideLoadingState() {
        if (this.prefersReducedMotion) {
            // Immediate state change for reduced motion
            if (this.loadingState) this.loadingState.style.display = 'none';
            if (this.startScanBtn) {
                this.startScanBtn.disabled = false;
                this.startScanBtn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M9.5 13a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zm0-5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zm4.5 5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zm0-5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zm4.5 5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zm0-5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0z"/></svg><span>Open Overlay</span>';
            }
            this.isScanning = false;
            return;
        }
        
        // Animate out loading state
        if (this.loadingState) {
            await this.animateOut(this.loadingState);
            this.loadingState.style.display = 'none';
        }
        
        if (this.startScanBtn) {
            this.startScanBtn.disabled = false;
            
            // Animate button text change back
            await this.animateTextChange(this.startScanBtn, 
                '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M9.5 13a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zm0-5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zm4.5 5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zm0-5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zm4.5 5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zm0-5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0z"/></svg><span class="animate-fade-in">Open Overlay</span>');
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

    async displayFindings() {
        if (!this.findingsList || !this.findings) return;
        
        // Clear existing findings with animation
        await this.clearFindingsAnimated();
        
        // Hide no findings message
        if (this.noFindings) {
            await this.animateOut(this.noFindings);
            this.noFindings.style.display = 'none';
        }
        
        // Create and animate in findings
        if (!this.prefersReducedMotion) {
            await this.animateFindingsIn();
        } else {
            // Immediate display for reduced motion
            this.findings.forEach((finding, index) => {
                const findingCard = this.createFindingCard(finding, index);
                this.findingsList.appendChild(findingCard);
            });
        }
        
        // Animate count update
        await this.animateCountUpdate();
    }
    
    async animateFindingsIn() {
        this.findingsList.classList.add('stagger-children');
        
        this.findings.forEach((finding, index) => {
            setTimeout(() => {
                const findingCard = this.createFindingCard(finding, index);
                findingCard.classList.add('card-entrance');
                this.findingsList.appendChild(findingCard);
            }, index * 100);
        });
        
        // Wait for all animations to complete
        await new Promise(resolve => 
            setTimeout(resolve, this.findings.length * 100 + 300)
        );
    }
    
    async animateCountUpdate() {
        if (!this.findingsCount) return;
        
        const currentCount = parseInt(this.findingsCount.textContent) || 0;
        const targetCount = this.findings.length;
        
        if (this.prefersReducedMotion || currentCount === targetCount) {
            this.findingsCount.textContent = targetCount.toString();
            return;
        }
        
        // Animate count change
        this.findingsCount.style.transform = 'scale(1.2)';
        this.findingsCount.style.transition = 'all 200ms cubic-bezier(0.175, 0.885, 0.32, 1.275)';
        
        setTimeout(() => {
            this.findingsCount.textContent = targetCount.toString();
            this.findingsCount.style.transform = 'scale(1)';
        }, 100);
    }

    createFindingCard(finding, index) {
        const card = document.createElement('div');
        card.className = 'finding-card hover-lift press-scale';
        
        if (!this.prefersReducedMotion) {
            card.style.animationDelay = `${index * 100}ms`;
            card.classList.add('gpu-accelerate', 'will-change-transform');
        }
        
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
        
        // Add click handler with animation feedback
        card.addEventListener('click', () => {
            this.animateCardInteraction(card);
        });
        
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

    async showNoFindings() {
        this.findings = [];
        
        // Clear findings list with animation
        await this.clearFindingsAnimated();
        
        // Animate in no findings message
        if (this.noFindings) {
            this.noFindings.style.display = 'block';
            if (!this.prefersReducedMotion) {
                this.noFindings.classList.add('animate-bounce-in');
            }
        }
        
        // Animate count to 0
        await this.animateCountUpdate();
    }

    async clearFindings() {
        this.findings = [];
        
        // Animate out findings
        await this.clearFindingsAnimated();
        
        // Animate count to 0
        await this.animateCountUpdate();
        
        if (this.noFindings) {
            this.noFindings.style.display = 'none';
        }
        
        // Clear stored findings
        this.clearStoredFindings();
    }
    
    async clearFindingsAnimated() {
        if (!this.findingsList || this.prefersReducedMotion) {
            this.findingsList.innerHTML = '';
            return;
        }
        
        const cards = this.findingsList.querySelectorAll('.finding-card');
        if (cards.length === 0) return;
        
        // Animate out all cards simultaneously
        const animations = Array.from(cards).map((card, index) => {
            return new Promise(resolve => {
                setTimeout(() => {
                    card.style.animation = 'slideDownFadeOut 200ms cubic-bezier(0.55, 0.055, 0.675, 0.19) forwards';
                    card.addEventListener('animationend', resolve, { once: true });
                }, index * 50);
            });
        });
        
        await Promise.all(animations);
        this.findingsList.innerHTML = '';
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
    
    // Animation utility methods
    async waitForAnimation(element) {
        return new Promise(resolve => {
            const handler = () => {
                element.removeEventListener('animationend', handler);
                resolve();
            };
            element.addEventListener('animationend', handler);
        });
    }
    
    async animateOut(element) {
        if (this.prefersReducedMotion || !element) return;
        
        element.style.animation = 'slideDownFadeOut 200ms cubic-bezier(0.55, 0.055, 0.675, 0.19) forwards';
        await this.waitForAnimation(element);
    }
    
    async animateIn(element) {
        if (this.prefersReducedMotion || !element) return;
        
        element.style.animation = 'slideUpFadeIn 300ms cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards';
        await this.waitForAnimation(element);
    }
    
    async animateButtonPress(button) {
        if (this.prefersReducedMotion || !button) return;
        
        button.style.transform = 'scale(0.95)';
        button.style.transition = 'transform 100ms cubic-bezier(0.4, 0, 0.6, 1)';
        
        setTimeout(() => {
            button.style.transform = '';
        }, 100);
    }
    
    async animateTextChange(element, newHTML) {
        if (this.prefersReducedMotion || !element) {
            element.innerHTML = newHTML;
            return;
        }
        
        element.style.opacity = '0.7';
        element.style.transform = 'scale(0.95)';
        element.style.transition = 'all 150ms cubic-bezier(0.4, 0, 0.6, 1)';
        
        setTimeout(() => {
            element.innerHTML = newHTML;
            element.style.opacity = '1';
            element.style.transform = 'scale(1)';
        }, 150);
    }
    
    async animateCardInteraction(card) {
        if (this.prefersReducedMotion || !card) return;
        
        card.style.transform = 'translateY(-2px) scale(1.02)';
        card.style.transition = 'transform 150ms cubic-bezier(0.175, 0.885, 0.32, 1.275)';
        
        setTimeout(() => {
            card.style.transform = '';
        }, 150);
    }
    
    async animatePopupClose() {
        if (this.prefersReducedMotion) return;
        
        document.body.style.animation = 'slideDownFadeOut 200ms cubic-bezier(0.55, 0.055, 0.675, 0.19) forwards';
        await new Promise(resolve => setTimeout(resolve, 200));
    }
    
    triggerHapticFeedback() {
        // Simulate haptic feedback with subtle visual feedback
        if (this.prefersReducedMotion) return;
        
        const toggle = this.extensionToggle;
        if (toggle) {
            toggle.style.filter = 'brightness(1.1)';
            setTimeout(() => {
                toggle.style.filter = '';
            }, 100);
        }
    }
    
    showExtensionError(message = 'Extension error occurred') {
        // Show error state in popup
        const container = document.querySelector('.container');
        if (container) {
            container.innerHTML = `
                <div style="
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    min-height: 400px;
                    padding: 40px 20px;
                    text-align: center;
                    color: #e53e3e;
                "> 
                    <svg width="64" height="64" viewBox="0 0 24 24" fill="currentColor" style="margin-bottom: 16px; opacity: 0.7;">
                        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
                    </svg>
                    <h2 style="margin: 0 0 16px 0; color: #2d3748;">H4mzaX Extension Error</h2>
                    <p style="margin: 0 0 24px 0; color: #718096; font-size: 14px;">${this.escapeHtml(message)}</p>
                    <button onclick="window.close()" style="
                        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                        color: white;
                        border: none;
                        padding: 12px 24px;
                        border-radius: 8px;
                        cursor: pointer;
                        font-weight: 600;
                        font-size: 14px;
                    ">Close</button>
                </div>
            `;
        }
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
