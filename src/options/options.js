/**
 * @fileoverview Options page script for JS Crawler By H4mzaX Advanced
 * Handles settings management and user preferences
 */

class OptionsController {
  constructor() {
    this.defaultSettings = {
      enableSecretScanning: true,
      enableASTAnalysis: true,
      enableFrameworkDetection: true,
      enableDependencyAnalysis: true,
      maxConcurrentScans: 3,
      cacheExpiration: 15,
      enableOffscreenProcessing: true,
      overlayPosition: 'top-right',
      overlayOpacity: 95,
      enableAnimations: true,
      secretSensitivity: 'medium',
      validateSecrets: true,
      enableEntropyCheck: true,
      autoExport: false,
      exportFormat: 'json'
    };

    this.currentSettings = { ...this.defaultSettings };
    this.initialize();
  }

  /**
   * Initialize the options page
   */
  async initialize() {
    try {
      await this.loadSettings();
      this.setupEventListeners();
      this.updateUI();
      console.log('[Options] Initialized successfully');
    } catch (error) {
      console.error('[Options] Initialization failed:', error);
      this.showStatus('Failed to initialize settings', 'error');
    }
  }

  /**
   * Setup event listeners for all controls
   */
  setupEventListeners() {
    // Save settings button
    document.getElementById('saveSettings').addEventListener('click', () => {
      this.saveSettings();
    });

    // Reset settings button
    document.getElementById('resetSettings').addEventListener('click', () => {
      this.resetSettings();
    });

    // Clear all data button
    document.getElementById('clearAllData').addEventListener('click', () => {
      this.clearAllData();
    });

    // Range sliders with value updates
    this.setupRangeSlider('maxConcurrentScans', 'concurrentScansValue');
    this.setupRangeSlider('cacheExpiration', 'cacheExpirationValue', 'min');
    this.setupRangeSlider('overlayOpacity', 'overlayOpacityValue', '%');

    // Checkbox change handlers
    const checkboxes = [
      'enableSecretScanning',
      'enableASTAnalysis',
      'enableFrameworkDetection',
      'enableDependencyAnalysis',
      'enableOffscreenProcessing',
      'enableAnimations',
      'validateSecrets',
      'enableEntropyCheck',
      'autoExport'
    ];

    checkboxes.forEach(id => {
      document.getElementById(id).addEventListener('change', () => {
        this.currentSettings[id] = document.getElementById(id).checked;
      });
    });

    // Select change handlers
    const selects = ['overlayPosition', 'secretSensitivity', 'exportFormat'];
    selects.forEach(id => {
      document.getElementById(id).addEventListener('change', () => {
        this.currentSettings[id] = document.getElementById(id).value;
      });
    });

    // Auto-save on changes (optional)
    document.addEventListener('change', (e) => {
      if (e.target.matches('input, select')) {
        // Add a small delay to batch changes
        clearTimeout(this.autoSaveTimeout);
        this.autoSaveTimeout = setTimeout(() => {
          this.saveSettings(true); // Silent save
        }, 1000);
      }
    });
  }

  /**
   * Setup range slider with value display
   */
  setupRangeSlider(sliderId, valueId, suffix = '') {
    const slider = document.getElementById(sliderId);
    const valueDisplay = document.getElementById(valueId);

    const updateValue = () => {
      const value = slider.value;
      valueDisplay.textContent = value + suffix;
      this.currentSettings[sliderId] = parseInt(value);
    };

    slider.addEventListener('input', updateValue);
    slider.addEventListener('change', updateValue);

    // Initialize value
    updateValue();
  }

  /**
   * Load settings from storage
   */
  async loadSettings() {
    try {
      const result = await chrome.storage.sync.get(['jsReconSettings']);
      if (result.jsReconSettings) {
        this.currentSettings = { ...this.defaultSettings, ...result.jsReconSettings };
      }
    } catch (error) {
      console.error('[Options] Failed to load settings:', error);
      // Use default settings if loading fails
      this.currentSettings = { ...this.defaultSettings };
    }
  }

  /**
   * Save settings to storage
   */
  async saveSettings(silent = false) {
    try {
      await chrome.storage.sync.set({ jsReconSettings: this.currentSettings });
      
      if (!silent) {
        this.showStatus('Settings saved successfully!', 'success');
      }
      
      // Notify background script of settings change
      try {
        await chrome.runtime.sendMessage({
          type: 'SETTINGS_UPDATED',
          settings: this.currentSettings
        });
      } catch (error) {
        // Background script might not be ready, ignore
        console.log('[Options] Background script not available for settings notification');
      }

    } catch (error) {
      console.error('[Options] Failed to save settings:', error);
      this.showStatus('Failed to save settings', 'error');
    }
  }

  /**
   * Reset settings to defaults
   */
  resetSettings() {
    if (confirm('Are you sure you want to reset all settings to defaults?')) {
      this.currentSettings = { ...this.defaultSettings };
      this.updateUI();
      this.saveSettings();
    }
  }

  /**
   * Clear all extension data
   */
  async clearAllData() {
    if (confirm('This will clear all cached data and reset settings. Are you sure?')) {
      try {
        // Clear storage
        await chrome.storage.sync.clear();
        await chrome.storage.local.clear();

        // Reset to defaults
        this.currentSettings = { ...this.defaultSettings };
        this.updateUI();

        // Clear cache via background script
        try {
          await chrome.runtime.sendMessage({ type: 'CLEAR_CACHE' });
        } catch (error) {
          console.log('[Options] Background script not available for cache clearing');
        }

        this.showStatus('All data cleared successfully!', 'success');

      } catch (error) {
        console.error('[Options] Failed to clear data:', error);
        this.showStatus('Failed to clear data', 'error');
      }
    }
  }

  /**
   * Update UI elements with current settings
   */
  updateUI() {
    // Update checkboxes
    Object.keys(this.currentSettings).forEach(key => {
      const element = document.getElementById(key);
      if (element && element.type === 'checkbox') {
        element.checked = this.currentSettings[key];
      }
    });

    // Update selects
    ['overlayPosition', 'secretSensitivity', 'exportFormat'].forEach(id => {
      const element = document.getElementById(id);
      if (element) {
        element.value = this.currentSettings[id];
      }
    });

    // Update range sliders
    const sliders = [
      { id: 'maxConcurrentScans', valueId: 'concurrentScansValue', suffix: '' },
      { id: 'cacheExpiration', valueId: 'cacheExpirationValue', suffix: ' min' },
      { id: 'overlayOpacity', valueId: 'overlayOpacityValue', suffix: '%' }
    ];

    sliders.forEach(({ id, valueId, suffix }) => {
      const slider = document.getElementById(id);
      const valueDisplay = document.getElementById(valueId);
      
      if (slider && valueDisplay) {
        slider.value = this.currentSettings[id];
        valueDisplay.textContent = this.currentSettings[id] + suffix;
      }
    });
  }

  /**
   * Show status message
   */
  showStatus(message, type) {
    const statusElement = document.getElementById('statusMessage');
    statusElement.textContent = message;
    statusElement.className = `status-message ${type} show`;

    // Hide after 3 seconds
    setTimeout(() => {
      statusElement.classList.remove('show');
    }, 3000);
  }

  /**
   * Export current settings
   */
  exportSettings() {
    const dataStr = JSON.stringify(this.currentSettings, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });

    const link = document.createElement('a');
    link.href = URL.createObjectURL(dataBlob);
    link.download = 'jsrecon-buddy-settings.json';
    link.click();

    this.showStatus('Settings exported successfully!', 'success');
  }

  /**
   * Import settings from file
   */
  importSettings() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    
    input.onchange = (event) => {
      const file = event.target.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (e) => {
          try {
            const importedSettings = JSON.parse(e.target.result);
            
            // Validate imported settings
            if (this.validateSettings(importedSettings)) {
              this.currentSettings = { ...this.defaultSettings, ...importedSettings };
              this.updateUI();
              this.saveSettings();
              this.showStatus('Settings imported successfully!', 'success');
            } else {
              this.showStatus('Invalid settings file', 'error');
            }
          } catch (error) {
            console.error('[Options] Import failed:', error);
            this.showStatus('Failed to import settings', 'error');
          }
        };
        reader.readAsText(file);
      }
    };
    
    input.click();
  }

  /**
   * Validate imported settings
   */
  validateSettings(settings) {
    const requiredKeys = Object.keys(this.defaultSettings);
    const importedKeys = Object.keys(settings);

    // Check if at least some required keys exist
    return requiredKeys.some(key => importedKeys.includes(key));
  }
}

// Initialize options controller when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  new OptionsController();
});

// Add export/import buttons functionality (if needed in the future)
document.addEventListener('keydown', (e) => {
  // Ctrl+E for export, Ctrl+I for import
  if (e.ctrlKey && e.key === 'e') {
    e.preventDefault();
    if (window.optionsController) {
      window.optionsController.exportSettings();
    }
  } else if (e.ctrlKey && e.key === 'i') {
    e.preventDefault();
    if (window.optionsController) {
      window.optionsController.importSettings();
    }
  }
});