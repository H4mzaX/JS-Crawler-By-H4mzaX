/**
 * @fileoverview H4mzaX Background Service Worker
 * Based on original JS Crawler By H4mzaX with advanced features
 */

import { secretRules } from '../utils/rules.js';
import { isScannable, isScanningGloballyEnabled } from '../utils/coreUtils.js';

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

class AdvancedBackgroundService {
  constructor() {
    this.initializeServiceWorker();
  }

  /**
   * Initialize the service worker with enhanced capabilities
   */
  initializeServiceWorker() {
    console.log('[Advanced Background] Service worker initialized');

    // Listen for extension icon clicks
    chrome.action.onClicked.addListener(async (tab) => {
      await this.handleIconClick(tab);
    });

    // Listen for messages from content scripts and popup
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      this.handleMessage(message, sender, sendResponse);
      return true; // Keep message channel open for async responses
    });

    // Listen for tab updates with intelligent tracking
    chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
      this.handleTabUpdate(tabId, changeInfo, tab);
    });

    // Periodic cleanup and optimization
    setInterval(() => {
      this.performMaintenance();
    }, 5 * 60 * 1000); // Every 5 minutes

    // Monitor memory usage
    setInterval(() => {
      this.monitorMemoryUsage();
    }, 30 * 1000); // Every 30 seconds
  }

  /**
   * Handle extension icon click
   */
  async handleIconClick(tab) {
    if (!this.isValidUrl(tab.url)) {
      console.log('[Advanced Background] Invalid URL for scanning:', tab.url);
      return;
    }

    try {
      // Inject advanced overlay
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ['src/overlay/advancedOverlay.js']
      });

      // Inject CSS
      await chrome.scripting.insertCSS({
        target: { tabId: tab.id },
        files: ['src/overlay/advanced-overlay.css']
      });

    } catch (error) {
      console.error('[Advanced Background] Failed to inject overlay:', error);
    }
  }

  /**
   * Handle messages with advanced routing
   */
  async handleMessage(message, sender, sendResponse) {
    const startTime = Date.now();

    try {
      switch (message.type) {
        case 'ADVANCED_SCAN':
          await this.handleAdvancedScan(message, sender, sendResponse);
          break;

        case 'GET_CACHED_RESULTS':
          await this.handleGetCachedResults(message, sender, sendResponse);
          break;

        case 'CLEAR_CACHE':
          await this.handleClearCache(message, sender, sendResponse);
          break;

        case 'GET_PERFORMANCE_METRICS':
          sendResponse(this.performanceMetrics);
          break;

        case 'OPTIMIZE_MEMORY':
          await this.optimizeMemory();
          sendResponse({ success: true });
          break;

        default:
          console.warn('[Advanced Background] Unknown message type:', message.type);
      }

    } catch (error) {
      console.error('[Advanced Background] Message handling error:', error);
      sendResponse({ error: error.message });
    } finally {
      // Update performance metrics
      const processingTime = Date.now() - startTime;
      this.updatePerformanceMetrics(processingTime);
    }
  }

  /**
   * Handle advanced scanning requests
   */
  async handleAdvancedScan(message, sender, sendResponse) {
    const tabId = sender.tab?.id;
    if (!tabId) {
      sendResponse({ error: 'No tab ID available' });
      return;
    }

    const cacheKey = this.generateCacheKey(sender.tab.url, message.options);
    
    // Check cache first
    if (this.scanCache.has(cacheKey) && !message.forceRefresh) {
      const cachedResult = this.scanCache.get(cacheKey);
      if (this.isCacheValid(cachedResult)) {
        console.log('[Advanced Background] Returning cached results');
        this.performanceMetrics.cacheHitRate++;
        sendResponse(cachedResult.data);
        return;
      }
    }

    try {
      // Perform advanced analysis
      const crawler = new AdvancedCrawlerEngine(message.options);
      const results = await crawler.startCrawling();

      // Cache results with metadata
      const cacheEntry = {
        data: results,
        timestamp: Date.now(),
        url: sender.tab.url,
        tabId: tabId
      };
      
      this.scanCache.set(cacheKey, cacheEntry);
      this.performanceMetrics.totalScans++;

      sendResponse(results);

    } catch (error) {
      console.error('[Advanced Background] Advanced scan failed:', error);
      sendResponse({ error: error.message });
    }
  }

  /**
   * Handle cached results requests
   */
  async handleGetCachedResults(message, sender, sendResponse) {
    const cacheKey = this.generateCacheKey(message.url, message.options);
    
    if (this.scanCache.has(cacheKey)) {
      const cachedResult = this.scanCache.get(cacheKey);
      if (this.isCacheValid(cachedResult)) {
        sendResponse(cachedResult.data);
        return;
      }
    }

    sendResponse({ error: 'No cached results available' });
  }

  /**
   * Handle cache clearing requests
   */
  async handleClearCache(message, sender, sendResponse) {
    if (message.specific && message.url) {
      // Clear specific cache entry
      const keysToDelete = [];
      for (const [key, value] of this.scanCache.entries()) {
        if (value.url === message.url) {
          keysToDelete.push(key);
        }
      }
      keysToDelete.forEach(key => this.scanCache.delete(key));
    } else {
      // Clear all cache
      this.scanCache.clear();
    }

    sendResponse({ success: true });
  }

  /**
   * Handle tab updates with intelligent tracking
   */
  handleTabUpdate(tabId, changeInfo, tab) {
    // Invalidate cache for the tab if URL changes
    if (changeInfo.url) {
      this.invalidateTabCache(tabId, changeInfo.url);
    }

    // Update icon based on analysis status
    this.updateTabIcon(tabId, tab);
  }

  /**
   * Perform periodic maintenance
   */
  performMaintenance() {
    console.log('[Advanced Background] Performing maintenance...');

    // Clean expired cache entries
    this.cleanExpiredCache();

    // Optimize memory usage
    this.optimizeMemory();

    // Update performance metrics
    this.calculateAverageMetrics();

    console.log('[Advanced Background] Maintenance complete');
  }

  /**
   * Clean expired cache entries
   */
  cleanExpiredCache() {
    const now = Date.now();
    const maxAge = 30 * 60 * 1000; // 30 minutes
    
    const keysToDelete = [];
    for (const [key, value] of this.scanCache.entries()) {
      if (now - value.timestamp > maxAge) {
        keysToDelete.push(key);
      }
    }

    keysToDelete.forEach(key => {
      this.scanCache.delete(key);
    });

    if (keysToDelete.length > 0) {
      console.log(`[Advanced Background] Cleaned ${keysToDelete.length} expired cache entries`);
    }
  }

  /**
   * Optimize memory usage
   */
  async optimizeMemory() {
    // Force garbage collection if available
    if (typeof gc === 'function') {
      gc();
    }

    // Clear large objects from cache if memory pressure is high
    if (this.scanCache.size > 100) {
      const entriesToRemove = Array.from(this.scanCache.entries())
        .sort(([, a], [, b]) => a.timestamp - b.timestamp)
        .slice(0, this.scanCache.size - 50); // Keep 50 most recent

      entriesToRemove.forEach(([key]) => {
        this.scanCache.delete(key);
      });
    }
  }

  /**
   * Monitor memory usage
   */
  async monitorMemoryUsage() {
    if (typeof performance !== 'undefined' && performance.memory) {
      const memoryInfo = performance.memory;
      this.performanceMetrics.memoryUsage = {
        used: memoryInfo.usedJSHeapSize,
        total: memoryInfo.totalJSHeapSize,
        limit: memoryInfo.jsHeapSizeLimit
      };

      // Trigger optimization if memory usage is high
      const usageRatio = memoryInfo.usedJSHeapSize / memoryInfo.jsHeapSizeLimit;
      if (usageRatio > 0.8) {
        console.warn('[Advanced Background] High memory usage detected, optimizing...');
        await this.optimizeMemory();
      }
    }
  }

  /**
   * Generate cache key for consistent caching
   */
  generateCacheKey(url, options = {}) {
    const optionsHash = this.hashObject(options);
    return `${url}_${optionsHash}`;
  }

  /**
   * Check if cached result is still valid
   */
  isCacheValid(cachedResult) {
    const maxAge = 15 * 60 * 1000; // 15 minutes
    return Date.now() - cachedResult.timestamp < maxAge;
  }

  /**
   * Invalidate cache entries for a specific tab
   */
  invalidateTabCache(tabId, newUrl) {
    const keysToDelete = [];
    for (const [key, value] of this.scanCache.entries()) {
      if (value.tabId === tabId || value.url !== newUrl) {
        keysToDelete.push(key);
      }
    }
    keysToDelete.forEach(key => this.scanCache.delete(key));
  }

  /**
   * Update tab icon based on analysis status
   */
  async updateTabIcon(tabId, tab) {
    if (!this.isValidUrl(tab.url)) {
      await this.setIcon(tabId, 'disabled');
      return;
    }

    // Check if we have cached analysis results
    const hasResults = Array.from(this.scanCache.values())
      .some(entry => entry.tabId === tabId);

    if (hasResults) {
      await this.setIcon(tabId, 'analyzed');
    } else {
      await this.setIcon(tabId, 'ready');
    }
  }

  /**
   * Set extension icon for a tab
   */
  async setIcon(tabId, status) {
    const iconPaths = {
      ready: 'src/icons/icon-ready-128.png',
      analyzing: 'src/icons/icon-analyzing-128.png',
      analyzed: 'src/icons/icon-analyzed-128.png',
      disabled: 'src/icons/icon-disabled-128.png'
    };

    try {
      await chrome.action.setIcon({
        tabId: tabId,
        path: iconPaths[status] || iconPaths.ready
      });
    } catch (error) {
      // Ignore errors for closed tabs
      if (!error.message.includes('No tab with id')) {
        console.warn('[Advanced Background] Failed to set icon:', error);
      }
    }
  }

  /**
   * Check if URL is valid for analysis
   */
  isValidUrl(url) {
    return url && 
           url.startsWith('http') && 
           !url.includes('chrome-extension://') &&
           !url.includes('moz-extension://');
  }

  /**
   * Calculate average performance metrics
   */
  calculateAverageMetrics() {
    // Implementation for calculating averages over time
    // This would typically involve storing historical data
  }

  /**
   * Update performance metrics
   */
  updatePerformanceMetrics(processingTime) {
    // Update average processing time
    if (this.performanceMetrics.totalScans === 0) {
      this.performanceMetrics.averageScanTime = processingTime;
    } else {
      this.performanceMetrics.averageScanTime = 
        (this.performanceMetrics.averageScanTime + processingTime) / 2;
    }
  }

  /**
   * Create a simple hash of an object for caching
   */
  hashObject(obj) {
    const str = JSON.stringify(obj, Object.keys(obj).sort());
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return hash.toString(36);
  }
}

/**
 * Resource Manager for optimizing extension performance
 */
class ResourceManager {
  constructor() {
    this.activeConnections = new Set();
    this.resourceLimits = {
      maxConcurrentScans: 3,
      maxCacheSize: 100,
      maxMemoryUsage: 200 * 1024 * 1024 // 200MB
    };
  }

  /**
   * Check if resource limits allow new operation
   */
  canStartOperation() {
    return this.activeConnections.size < this.resourceLimits.maxConcurrentScans;
  }

  /**
   * Register new operation
   */
  registerOperation(operationId) {
    this.activeConnections.add(operationId);
  }

  /**
   * Unregister completed operation
   */
  unregisterOperation(operationId) {
    this.activeConnections.delete(operationId);
  }
}

// Initialize the advanced background service
const backgroundService = new AdvancedBackgroundService();

// Export for testing
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { AdvancedBackgroundService, ResourceManager };
}