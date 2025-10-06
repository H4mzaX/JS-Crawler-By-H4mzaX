/**
 * @fileoverview Advanced JavaScript Crawling Engine
 * This engine implements sophisticated crawling methodologies including:
 * - Dynamic script discovery
 * - Service Worker detection and analysis
 * - WebSocket connection monitoring
 * - Modern framework-specific resource discovery
 * - Real-time DOM mutation monitoring
 * - CDN and third-party resource mapping
 */

import { DynamicScriptDiscoverer } from './dynamicDiscoverer.js';
import { ServiceWorkerAnalyzer } from './serviceWorkerAnalyzer.js';
import { WebSocketMonitor } from '../monitors/webSocketMonitor.js';
import { DOMObserver } from '../monitors/domObserver.js';
import { NetworkInterceptor } from '../monitors/networkInterceptor.js';
import { FrameworkDetector } from './frameworkDetector.js';

export class AdvancedCrawlerEngine {
  constructor(options = {}) {
    this.options = {
      enableDynamicDiscovery: true,
      enableServiceWorkerAnalysis: true,
      enableWebSocketMonitoring: true,
      enableDOMObservation: true,
      enableNetworkInterception: true,
      enableFrameworkDetection: true,
      maxDepth: 3,
      timeout: 30000,
      ...options
    };

    this.discoveredResources = new Map();
    this.analysisResults = new Map();
    this.monitors = [];
    this.isRunning = false;
    
    this.initializeComponents();
  }

  /**
   * Initialize all crawling components
   */
  initializeComponents() {
    if (this.options.enableDynamicDiscovery) {
      this.dynamicDiscoverer = new DynamicScriptDiscoverer({
        maxDepth: this.options.maxDepth
      });
    }

    if (this.options.enableServiceWorkerAnalysis) {
      this.serviceWorkerAnalyzer = new ServiceWorkerAnalyzer();
    }

    if (this.options.enableWebSocketMonitoring) {
      this.webSocketMonitor = new WebSocketMonitor();
      this.monitors.push(this.webSocketMonitor);
    }

    if (this.options.enableDOMObservation) {
      this.domObserver = new DOMObserver({
        observeScripts: true,
        observeIframes: true,
        observeImports: true
      });
      this.monitors.push(this.domObserver);
    }

    if (this.options.enableNetworkInterception) {
      this.networkInterceptor = new NetworkInterceptor();
      this.monitors.push(this.networkInterceptor);
    }

    if (this.options.enableFrameworkDetection) {
      this.frameworkDetector = new FrameworkDetector();
    }
  }

  /**
   * Start the comprehensive crawling process
   * @param {Object} context - Crawling context
   * @returns {Promise<Object>} Crawling results
   */
  async startCrawling(context = {}) {
    if (this.isRunning) {
      throw new Error('Crawler is already running');
    }

    this.isRunning = true;
    const startTime = Date.now();

    try {
      console.log('[Advanced Crawler] Starting comprehensive crawl...');

      // Initialize all monitors
      await this.startMonitors();

      // Phase 1: Static Discovery
      const staticResources = await this.discoverStaticResources();
      console.log(`[Advanced Crawler] Found ${staticResources.size} static resources`);

      // Phase 2: Dynamic Discovery
      let dynamicResources = new Map();
      if (this.dynamicDiscoverer) {
        dynamicResources = await this.dynamicDiscoverer.discover(staticResources);
        console.log(`[Advanced Crawler] Found ${dynamicResources.size} dynamic resources`);
      }

      // Phase 3: Service Worker Analysis
      let serviceWorkerResources = new Map();
      if (this.serviceWorkerAnalyzer) {
        serviceWorkerResources = await this.serviceWorkerAnalyzer.analyze();
        console.log(`[Advanced Crawler] Found ${serviceWorkerResources.size} service worker resources`);
      }

      // Phase 4: Framework-specific Discovery
      let frameworkResources = new Map();
      if (this.frameworkDetector) {
        const detectedFrameworks = await this.frameworkDetector.detect();
        frameworkResources = await this.discoverFrameworkResources(detectedFrameworks);
        console.log(`[Advanced Crawler] Found ${frameworkResources.size} framework-specific resources`);
      }

      // Phase 5: Real-time Monitor Results
      const monitorResults = await this.collectMonitorResults();

      // Combine all discovered resources
      const allResources = this.combineResources([
        staticResources,
        dynamicResources,
        serviceWorkerResources,
        frameworkResources,
        monitorResults.resources
      ]);

      // Phase 6: Deep Analysis
      const analysisResults = await this.performDeepAnalysis(allResources);

      const crawlTime = Date.now() - startTime;
      console.log(`[Advanced Crawler] Completed crawl in ${crawlTime}ms`);

      return {
        resources: allResources,
        analysis: analysisResults,
        monitors: monitorResults,
        metadata: {
          crawlTime,
          resourceCount: allResources.size,
          detectedFrameworks: this.frameworkDetector ? 
            await this.frameworkDetector.detect() : [],
          timestamp: new Date().toISOString()
        }
      };

    } catch (error) {
      console.error('[Advanced Crawler] Error during crawl:', error);
      throw error;
    } finally {
      await this.stopMonitors();
      this.isRunning = false;
    }
  }

  /**
   * Discover static JavaScript resources
   * @returns {Promise<Map>} Map of static resources
   */
  async discoverStaticResources() {
    const resources = new Map();

    try {
      // Get all script elements
      const scripts = document.querySelectorAll('script');
      
      scripts.forEach((script, index) => {
        const resourceId = `static-script-${index}`;
        
        if (script.src) {
          // External script
          resources.set(resourceId, {
            type: 'external-script',
            url: script.src,
            element: script,
            attributes: this.extractAttributes(script),
            loadingStrategy: this.determineLoadingStrategy(script),
            crossOrigin: script.crossOrigin,
            integrity: script.integrity,
            defer: script.defer,
            async: script.async,
            module: script.type === 'module'
          });
        } else if (script.textContent?.trim()) {
          // Inline script
          resources.set(resourceId, {
            type: 'inline-script',
            content: script.textContent,
            element: script,
            attributes: this.extractAttributes(script),
            nonce: script.nonce,
            module: script.type === 'module'
          });
        }
      });

      // Discover additional resources from various sources
      await this.discoverFromAttributes(resources);
      await this.discoverFromComments(resources);
      await this.discoverFromInlineHandlers(resources);
      await this.discoverFromCSSReferences(resources);

    } catch (error) {
      console.error('[Advanced Crawler] Error discovering static resources:', error);
    }

    return resources;
  }

  /**
   * Discover resources from HTML attributes
   */
  async discoverFromAttributes(resources) {
    // Look for data attributes that might contain JS references
    const elementsWithData = document.querySelectorAll('[data-*]');
    
    elementsWithData.forEach((element, index) => {
      const dataAttrs = Array.from(element.attributes)
        .filter(attr => attr.name.startsWith('data-'))
        .filter(attr => this.looksLikeJSReference(attr.value));

      dataAttrs.forEach(attr => {
        const resourceId = `data-attr-${index}-${attr.name}`;
        resources.set(resourceId, {
          type: 'data-attribute-reference',
          source: attr.value,
          element: element,
          attributeName: attr.name,
          context: 'html-attribute'
        });
      });
    });

    // Look for onclick and other event handlers
    const elementsWithHandlers = document.querySelectorAll('[onclick], [onload], [onerror], [onchange]');
    
    elementsWithHandlers.forEach((element, index) => {
      ['onclick', 'onload', 'onerror', 'onchange', 'onsubmit'].forEach(eventType => {
        const handler = element.getAttribute(eventType);
        if (handler) {
          const resourceId = `inline-handler-${index}-${eventType}`;
          resources.set(resourceId, {
            type: 'inline-event-handler',
            content: handler,
            element: element,
            eventType: eventType,
            context: 'event-handler'
          });
        }
      });
    });
  }

  /**
   * Discover resources from HTML comments
   */
  async discoverFromComments(resources) {
    const walker = document.createTreeWalker(
      document.documentElement,
      NodeFilter.SHOW_COMMENT
    );

    let commentNode;
    let index = 0;
    
    while (commentNode = walker.nextNode()) {
      const comment = commentNode.textContent;
      
      // Look for source maps, build info, or script references in comments
      if (this.looksLikeJSReference(comment) || 
          comment.includes('sourceMappingURL') ||
          comment.includes('.js') ||
          comment.includes('webpack') ||
          comment.includes('build')) {
        
        const resourceId = `comment-reference-${index}`;
        resources.set(resourceId, {
          type: 'comment-reference',
          content: comment,
          node: commentNode,
          context: 'html-comment'
        });
      }
      index++;
    }
  }

  /**
   * Discover resources from inline event handlers
   */
  async discoverFromInlineHandlers(resources) {
    // This is handled in discoverFromAttributes, but we can add more sophisticated detection here
    const allElements = document.querySelectorAll('*');
    
    allElements.forEach((element, index) => {
      // Check for any attribute that starts with 'on' (event handlers)
      Array.from(element.attributes).forEach(attr => {
        if (attr.name.toLowerCase().startsWith('on') && attr.value.trim()) {
          const resourceId = `discovered-handler-${index}-${attr.name}`;
          if (!resources.has(resourceId)) {
            resources.set(resourceId, {
              type: 'discovered-event-handler',
              content: attr.value,
              element: element,
              eventType: attr.name,
              context: 'discovered-handler'
            });
          }
        }
      });
    });
  }

  /**
   * Discover JS references from CSS (rare but possible)
   */
  async discoverFromCSSReferences(resources) {
    const stylesheets = document.querySelectorAll('style, link[rel="stylesheet"]');
    
    for (let i = 0; i < stylesheets.length; i++) {
      const stylesheet = stylesheets[i];
      try {
        let cssText = '';
        
        if (stylesheet.tagName === 'STYLE') {
          cssText = stylesheet.textContent;
        } else if (stylesheet.sheet && stylesheet.sheet.cssRules) {
          cssText = Array.from(stylesheet.sheet.cssRules)
            .map(rule => rule.cssText)
            .join('\n');
        }

        // Look for JavaScript references in CSS (like in content properties)
        const jsReferences = cssText.match(/url\(['"]?[^'"]*\.js[^'"]*['"]?\)/gi);
        
        if (jsReferences) {
          jsReferences.forEach((ref, refIndex) => {
            const resourceId = `css-js-reference-${i}-${refIndex}`;
            resources.set(resourceId, {
              type: 'css-js-reference',
              reference: ref,
              stylesheet: stylesheet,
              context: 'css-content'
            });
          });
        }
      } catch (error) {
        // Ignore CORS errors for external stylesheets
      }
    }
  }

  /**
   * Check if a string looks like a JavaScript reference
   */
  looksLikeJSReference(str) {
    return str.includes('.js') || 
           str.includes('javascript:') ||
           str.includes('function') ||
           str.includes('=>') ||
           /\b(var|let|const|function|class|import|export)\b/.test(str);
  }

  /**
   * Extract all attributes from an element
   */
  extractAttributes(element) {
    const attrs = {};
    Array.from(element.attributes).forEach(attr => {
      attrs[attr.name] = attr.value;
    });
    return attrs;
  }

  /**
   * Determine the loading strategy of a script
   */
  determineLoadingStrategy(script) {
    if (script.async) return 'async';
    if (script.defer) return 'defer';
    if (script.type === 'module') return 'module';
    return 'blocking';
  }

  /**
   * Discover framework-specific resources
   */
  async discoverFrameworkResources(frameworks) {
    const resources = new Map();

    for (const framework of frameworks) {
      switch (framework.name.toLowerCase()) {
        case 'react':
          await this.discoverReactResources(resources, framework);
          break;
        case 'vue':
          await this.discoverVueResources(resources, framework);
          break;
        case 'angular':
          await this.discoverAngularResources(resources, framework);
          break;
        case 'next.js':
          await this.discoverNextJSResources(resources, framework);
          break;
        case 'webpack':
          await this.discoverWebpackResources(resources, framework);
          break;
      }
    }

    return resources;
  }

  /**
   * React-specific resource discovery
   */
  async discoverReactResources(resources, framework) {
    // Look for React DevTools, hot reloading, chunk files
    const reactPatterns = [
      /_next\/static\/chunks\/.*\.js$/,
      /react-dom.*\.js$/,
      /react-hot-loader.*\.js$/,
      /__webpack_hmr$/
    ];

    // Scan existing script sources
    document.querySelectorAll('script[src]').forEach((script, index) => {
      if (reactPatterns.some(pattern => pattern.test(script.src))) {
        resources.set(`react-resource-${index}`, {
          type: 'react-resource',
          url: script.src,
          framework: 'React',
          element: script
        });
      }
    });
  }

  /**
   * Vue-specific resource discovery
   */
  async discoverVueResources(resources, framework) {
    // Look for Vue-specific resources
    const vuePatterns = [
      /vue.*\.js$/,
      /vue-router.*\.js$/,
      /vuex.*\.js$/,
      /_nuxt\/.*\.js$/
    ];

    document.querySelectorAll('script[src]').forEach((script, index) => {
      if (vuePatterns.some(pattern => pattern.test(script.src))) {
        resources.set(`vue-resource-${index}`, {
          type: 'vue-resource',
          url: script.src,
          framework: 'Vue',
          element: script
        });
      }
    });
  }

  /**
   * Angular-specific resource discovery
   */
  async discoverAngularResources(resources, framework) {
    const angularPatterns = [
      /@angular.*\.js$/,
      /angular.*\.js$/,
      /zone\.js$/,
      /polyfills.*\.js$/,
      /main.*\.js$/,
      /runtime.*\.js$/
    ];

    document.querySelectorAll('script[src]').forEach((script, index) => {
      if (angularPatterns.some(pattern => pattern.test(script.src))) {
        resources.set(`angular-resource-${index}`, {
          type: 'angular-resource',
          url: script.src,
          framework: 'Angular',
          element: script
        });
      }
    });
  }

  /**
   * Next.js-specific resource discovery
   */
  async discoverNextJSResources(resources, framework) {
    const nextPatterns = [
      /_next\/static\/.*\.js$/,
      /_next\/webpack-runtime.*\.js$/,
      /_buildManifest\.js$/,
      /_ssgManifest\.js$/
    ];

    document.querySelectorAll('script[src]').forEach((script, index) => {
      if (nextPatterns.some(pattern => pattern.test(script.src))) {
        resources.set(`nextjs-resource-${index}`, {
          type: 'nextjs-resource',
          url: script.src,
          framework: 'Next.js',
          element: script
        });
      }
    });
  }

  /**
   * Webpack-specific resource discovery
   */
  async discoverWebpackResources(resources, framework) {
    // Look for webpack runtime, chunks, and hot module replacement
    const webpackPatterns = [
      /webpack.*\.js$/,
      /chunk.*\.js$/,
      /runtime.*\.js$/,
      /hot-update.*\.js$/
    ];

    document.querySelectorAll('script[src]').forEach((script, index) => {
      if (webpackPatterns.some(pattern => pattern.test(script.src))) {
        resources.set(`webpack-resource-${index}`, {
          type: 'webpack-resource',
          url: script.src,
          framework: 'Webpack',
          element: script
        });
      }
    });
  }

  /**
   * Start all monitoring components
   */
  async startMonitors() {
    for (const monitor of this.monitors) {
      if (monitor && typeof monitor.start === 'function') {
        await monitor.start();
      }
    }
  }

  /**
   * Stop all monitoring components
   */
  async stopMonitors() {
    for (const monitor of this.monitors) {
      if (monitor && typeof monitor.stop === 'function') {
        await monitor.stop();
      }
    }
  }

  /**
   * Collect results from all monitors
   */
  async collectMonitorResults() {
    const results = {
      resources: new Map(),
      events: [],
      network: [],
      dom: []
    };

    for (const monitor of this.monitors) {
      if (monitor && typeof monitor.getResults === 'function') {
        const monitorResults = await monitor.getResults();
        
        // Merge resources
        if (monitorResults.resources) {
          monitorResults.resources.forEach((value, key) => {
            results.resources.set(`${monitor.constructor.name}-${key}`, value);
          });
        }

        // Collect other data
        if (monitorResults.events) results.events.push(...monitorResults.events);
        if (monitorResults.network) results.network.push(...monitorResults.network);
        if (monitorResults.dom) results.dom.push(...monitorResults.dom);
      }
    }

    return results;
  }

  /**
   * Combine multiple resource maps
   */
  combineResources(resourceMaps) {
    const combined = new Map();
    
    resourceMaps.forEach(resourceMap => {
      if (resourceMap instanceof Map) {
        resourceMap.forEach((value, key) => {
          combined.set(key, value);
        });
      }
    });

    return combined;
  }

  /**
   * Perform deep analysis on all discovered resources
   */
  async performDeepAnalysis(resources) {
    const analysis = {
      summary: {
        totalResources: resources.size,
        byType: {},
        bySource: {},
        security: {
          potentialVulnerabilities: [],
          insecureReferences: [],
          mixedContent: []
        }
      },
      details: new Map()
    };

    // Analyze each resource
    for (const [resourceId, resource] of resources) {
      const resourceAnalysis = await this.analyzeResource(resource);
      analysis.details.set(resourceId, resourceAnalysis);

      // Update summary
      if (!analysis.summary.byType[resource.type]) {
        analysis.summary.byType[resource.type] = 0;
      }
      analysis.summary.byType[resource.type]++;

      // Check for security issues
      if (resourceAnalysis.security) {
        if (resourceAnalysis.security.vulnerabilities) {
          analysis.summary.security.potentialVulnerabilities.push(...resourceAnalysis.security.vulnerabilities);
        }
        if (resourceAnalysis.security.insecure) {
          analysis.summary.security.insecureReferences.push(resourceId);
        }
        if (resourceAnalysis.security.mixedContent) {
          analysis.summary.security.mixedContent.push(resourceId);
        }
      }
    }

    return analysis;
  }

  /**
   * Analyze an individual resource
   */
  async analyzeResource(resource) {
    const analysis = {
      type: resource.type,
      size: null,
      complexity: null,
      dependencies: [],
      security: {
        insecure: false,
        mixedContent: false,
        vulnerabilities: []
      },
      metadata: {}
    };

    try {
      // Analyze based on resource type
      switch (resource.type) {
        case 'external-script':
          await this.analyzeExternalScript(resource, analysis);
          break;
        case 'inline-script':
          await this.analyzeInlineScript(resource, analysis);
          break;
        case 'inline-event-handler':
          await this.analyzeEventHandler(resource, analysis);
          break;
        default:
          // Basic analysis for other types
          analysis.metadata.analyzed = false;
      }

    } catch (error) {
      analysis.error = error.message;
    }

    return analysis;
  }

  /**
   * Analyze external script
   */
  async analyzeExternalScript(resource, analysis) {
    // Check URL security
    const url = new URL(resource.url);
    analysis.security.insecure = url.protocol === 'http:';
    analysis.security.mixedContent = url.protocol === 'http:' && location.protocol === 'https:';

    // Analyze loading strategy
    analysis.metadata.loadingStrategy = resource.loadingStrategy;
    analysis.metadata.crossOrigin = resource.crossOrigin;
    analysis.metadata.hasIntegrity = !!resource.integrity;

    // Check for common vulnerability patterns in URL
    const suspiciousPatterns = [
      /eval/i,
      /function.*constructor/i,
      /document\.write/i,
      /innerHTML/i
    ];

    // Note: We can't analyze external script content due to CORS,
    // but we can analyze the URL and attributes
    analysis.metadata.analyzed = 'partial';
  }

  /**
   * Analyze inline script
   */
  async analyzeInlineScript(resource, analysis) {
    const content = resource.content;
    analysis.size = content.length;

    // Basic complexity analysis
    const lines = content.split('\n').length;
    const functions = (content.match(/function\s+\w+/g) || []).length;
    const classes = (content.match(/class\s+\w+/g) || []).length;
    
    analysis.complexity = {
      lines,
      functions,
      classes,
      cyclomaticComplexity: this.calculateCyclomaticComplexity(content)
    };

    // Security analysis
    analysis.security.vulnerabilities = this.detectVulnerabilities(content);
    
    analysis.metadata.analyzed = 'complete';
  }

  /**
   * Analyze event handler
   */
  async analyzeEventHandler(resource, analysis) {
    const content = resource.content;
    analysis.size = content.length;
    
    // Check for dangerous patterns in event handlers
    analysis.security.vulnerabilities = this.detectVulnerabilities(content);
    analysis.metadata.eventType = resource.eventType;
    analysis.metadata.analyzed = 'complete';
  }

  /**
   * Calculate cyclomatic complexity (simplified)
   */
  calculateCyclomaticComplexity(code) {
    const patterns = [
      /if\s*\(/g,
      /else\s*if\s*\(/g,
      /while\s*\(/g,
      /for\s*\(/g,
      /catch\s*\(/g,
      /case\s+.*:/g,
      /\?\s*.*:/g // ternary operator
    ];

    let complexity = 1; // Base complexity
    patterns.forEach(pattern => {
      const matches = code.match(pattern);
      if (matches) complexity += matches.length;
    });

    return complexity;
  }

  /**
   * Detect potential vulnerabilities in code
   */
  detectVulnerabilities(code) {
    const vulnerabilities = [];
    
    const patterns = [
      {
        name: 'eval-usage',
        pattern: /\beval\s*\(/gi,
        description: 'Use of eval() function can lead to code injection'
      },
      {
        name: 'function-constructor',
        pattern: /new\s+Function\s*\(/gi,
        description: 'Function constructor can execute arbitrary code'
      },
      {
        name: 'innerHTML-assignment',
        pattern: /\.innerHTML\s*=/gi,
        description: 'innerHTML assignment can lead to XSS vulnerabilities'
      },
      {
        name: 'document-write',
        pattern: /document\.write\s*\(/gi,
        description: 'document.write can be exploited for XSS'
      },
      {
        name: 'script-src-assignment',
        pattern: /\.src\s*=.*javascript:/gi,
        description: 'JavaScript protocol in src can execute code'
      },
      {
        name: 'postMessage-usage',
        pattern: /postMessage\s*\(/gi,
        description: 'postMessage without origin validation can be dangerous'
      }
    ];

    patterns.forEach(({ name, pattern, description }) => {
      const matches = code.match(pattern);
      if (matches) {
        vulnerabilities.push({
          type: name,
          description,
          occurrences: matches.length,
          pattern: pattern.source
        });
      }
    });

    return vulnerabilities;
  }

  /**
   * Stop the crawler and cleanup
   */
  async stop() {
    if (this.isRunning) {
      await this.stopMonitors();
      this.isRunning = false;
    }
  }

  /**
   * Get current crawling status
   */
  getStatus() {
    return {
      isRunning: this.isRunning,
      resourceCount: this.discoveredResources.size,
      monitorsActive: this.monitors.filter(m => m.isActive).length
    };
  }
}