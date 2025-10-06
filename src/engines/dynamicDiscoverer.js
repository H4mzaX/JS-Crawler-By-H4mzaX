/**
 * @fileoverview Dynamic Script Discoverer
 * Discovers JavaScript resources that are loaded dynamically through various methods:
 * - Dynamic script tag injection
 * - Import() statements
 * - Fetch/XHR requests for JS content
 * - Web Workers
 * - Module loading systems (AMD, CommonJS, ES6)
 */

export class DynamicScriptDiscoverer {
  constructor(options = {}) {
    this.options = {
      maxDepth: 3,
      timeout: 15000,
      enableWorkerMonitoring: true,
      enableImportMonitoring: true,
      enableFetchMonitoring: true,
      ...options
    };

    this.discoveredResources = new Map();
    this.monitoringFunctions = new Set();
    this.originalFunctions = new Map();
    this.isMonitoring = false;
  }

  /**
   * Discover dynamic resources
   * @param {Map} staticResources - Already discovered static resources
   * @returns {Promise<Map>} Map of dynamically discovered resources
   */
  async discover(staticResources = new Map()) {
    console.log('[Dynamic Discoverer] Starting dynamic resource discovery...');
    
    try {
      // Phase 1: Setup monitoring
      await this.setupMonitoring();

      // Phase 2: Analyze existing scripts for dynamic patterns
      await this.analyzeStaticScriptsForDynamicPatterns(staticResources);

      // Phase 3: Trigger potential dynamic loading
      await this.triggerDynamicLoading();

      // Phase 4: Wait and collect results
      await new Promise(resolve => setTimeout(resolve, this.options.timeout));

      // Phase 5: Cleanup monitoring
      await this.cleanupMonitoring();

      console.log(`[Dynamic Discoverer] Found ${this.discoveredResources.size} dynamic resources`);
      return this.discoveredResources;

    } catch (error) {
      console.error('[Dynamic Discoverer] Error during discovery:', error);
      await this.cleanupMonitoring();
      return this.discoveredResources;
    }
  }

  /**
   * Setup monitoring for dynamic script loading
   */
  async setupMonitoring() {
    this.isMonitoring = true;

    // Monitor createElement('script')
    this.monitorDocumentCreateElement();

    // Monitor appendChild for script elements
    this.monitorAppendChild();

    // Monitor insertBefore for script elements
    this.monitorInsertBefore();

    // Monitor import() statements
    if (this.options.enableImportMonitoring) {
      this.monitorDynamicImports();
    }

    // Monitor fetch/XHR for JS content
    if (this.options.enableFetchMonitoring) {
      this.monitorFetchAndXHR();
    }

    // Monitor Worker creation
    if (this.options.enableWorkerMonitoring) {
      this.monitorWorkerCreation();
    }

    // Monitor script.src assignments
    this.monitorScriptSrcAssignment();

    // Monitor eval and Function constructor
    this.monitorCodeExecution();
  }

  /**
   * Monitor document.createElement for script elements
   */
  monitorDocumentCreateElement() {
    const original = document.createElement;
    this.originalFunctions.set('createElement', original);

    document.createElement = function(tagName, options) {
      const element = original.call(this, tagName, options);
      
      if (tagName.toLowerCase() === 'script') {
        // Add monitoring to the created script element
        const discoverer = this;
        
        const originalSrcSetter = Object.getOwnPropertyDescriptor(HTMLScriptElement.prototype, 'src')?.set;
        if (originalSrcSetter) {
          Object.defineProperty(element, 'src', {
            set: function(value) {
              discoverer.recordDynamicScript({
                type: 'dynamic-external-script',
                url: value,
                method: 'createElement-src-assignment',
                element: this,
                stackTrace: new Error().stack
              });
              return originalSrcSetter.call(this, value);
            },
            get: function() {
              return this.getAttribute('src');
            }
          });
        }

        // Monitor textContent changes
        const originalTextContentSetter = Object.getOwnPropertyDescriptor(Node.prototype, 'textContent')?.set;
        if (originalTextContentSetter) {
          Object.defineProperty(element, 'textContent', {
            set: function(value) {
              if (value && value.trim()) {
                discoverer.recordDynamicScript({
                  type: 'dynamic-inline-script',
                  content: value,
                  method: 'createElement-textContent',
                  element: this,
                  stackTrace: new Error().stack
                });
              }
              return originalTextContentSetter.call(this, value);
            },
            get: function() {
              return originalTextContentSetter ? this.textContent : null;
            }
          });
        }
      }
      
      return element;
    }.bind(this);
  }

  /**
   * Monitor appendChild for script elements
   */
  monitorAppendChild() {
    const original = Node.prototype.appendChild;
    this.originalFunctions.set('appendChild', original);

    const discoverer = this;
    Node.prototype.appendChild = function(child) {
      if (child.tagName && child.tagName.toLowerCase() === 'script') {
        if (child.src) {
          discoverer.recordDynamicScript({
            type: 'dynamic-external-script',
            url: child.src,
            method: 'appendChild',
            element: child,
            parent: this,
            stackTrace: new Error().stack
          });
        } else if (child.textContent && child.textContent.trim()) {
          discoverer.recordDynamicScript({
            type: 'dynamic-inline-script',
            content: child.textContent,
            method: 'appendChild',
            element: child,
            parent: this,
            stackTrace: new Error().stack
          });
        }
      }
      
      return original.call(this, child);
    };
  }

  /**
   * Monitor insertBefore for script elements
   */
  monitorInsertBefore() {
    const original = Node.prototype.insertBefore;
    this.originalFunctions.set('insertBefore', original);

    const discoverer = this;
    Node.prototype.insertBefore = function(newNode, referenceNode) {
      if (newNode.tagName && newNode.tagName.toLowerCase() === 'script') {
        if (newNode.src) {
          discoverer.recordDynamicScript({
            type: 'dynamic-external-script',
            url: newNode.src,
            method: 'insertBefore',
            element: newNode,
            parent: this,
            stackTrace: new Error().stack
          });
        } else if (newNode.textContent && newNode.textContent.trim()) {
          discoverer.recordDynamicScript({
            type: 'dynamic-inline-script',
            content: newNode.textContent,
            method: 'insertBefore',
            element: newNode,
            parent: this,
            stackTrace: new Error().stack
          });
        }
      }
      
      return original.call(this, newNode, referenceNode);
    };
  }

  /**
   * Monitor dynamic imports
   */
  monitorDynamicImports() {
    // Note: import() is harder to intercept directly, so we monitor it through other means
    // We'll look for it in static analysis and try to trigger it
    
    // Monitor for importScripts in Workers (if in worker context)
    if (typeof importScripts !== 'undefined') {
      const original = importScripts;
      this.originalFunctions.set('importScripts', original);

      const discoverer = this;
      window.importScripts = function(...urls) {
        urls.forEach(url => {
          discoverer.recordDynamicScript({
            type: 'worker-import-script',
            url: url,
            method: 'importScripts',
            stackTrace: new Error().stack
          });
        });
        
        return original.apply(this, urls);
      };
    }
  }

  /**
   * Monitor fetch and XHR for JavaScript content
   */
  monitorFetchAndXHR() {
    // Monitor fetch
    const originalFetch = window.fetch;
    this.originalFunctions.set('fetch', originalFetch);

    const discoverer = this;
    window.fetch = function(url, options = {}) {
      const promise = originalFetch.call(this, url, options);
      
      promise.then(response => {
        const contentType = response.headers.get('content-type');
        if (contentType && 
            (contentType.includes('javascript') || 
             contentType.includes('application/json') ||
             (typeof url === 'string' && url.includes('.js')))) {
          
          discoverer.recordDynamicScript({
            type: 'fetch-js-content',
            url: typeof url === 'string' ? url : url.url,
            method: 'fetch',
            contentType: contentType,
            stackTrace: new Error().stack
          });
        }
      }).catch(() => {
        // Ignore fetch errors for monitoring purposes
      });
      
      return promise;
    };

    // Monitor XMLHttpRequest
    const originalXHROpen = XMLHttpRequest.prototype.open;
    this.originalFunctions.set('XMLHttpRequest.open', originalXHROpen);

    XMLHttpRequest.prototype.open = function(method, url, async, user, password) {
      this._monitoredUrl = url;
      
      const originalOnLoad = this.onload;
      this.onload = function(event) {
        if (this._monitoredUrl && 
            (this._monitoredUrl.includes('.js') || 
             this.getResponseHeader('content-type')?.includes('javascript'))) {
          
          discoverer.recordDynamicScript({
            type: 'xhr-js-content',
            url: this._monitoredUrl,
            method: 'XMLHttpRequest',
            response: this.responseText,
            stackTrace: new Error().stack
          });
        }
        
        if (originalOnLoad) {
          originalOnLoad.call(this, event);
        }
      };
      
      return originalXHROpen.call(this, method, url, async, user, password);
    };
  }

  /**
   * Monitor Worker creation
   */
  monitorWorkerCreation() {
    // Monitor Worker constructor
    const originalWorker = window.Worker;
    this.originalFunctions.set('Worker', originalWorker);

    const discoverer = this;
    window.Worker = function(scriptURL, options) {
      discoverer.recordDynamicScript({
        type: 'web-worker',
        url: scriptURL,
        method: 'Worker-constructor',
        options: options,
        stackTrace: new Error().stack
      });
      
      return new originalWorker(scriptURL, options);
    };

    // Monitor SharedWorker constructor
    if (window.SharedWorker) {
      const originalSharedWorker = window.SharedWorker;
      this.originalFunctions.set('SharedWorker', originalSharedWorker);

      window.SharedWorker = function(scriptURL, options) {
        discoverer.recordDynamicScript({
          type: 'shared-worker',
          url: scriptURL,
          method: 'SharedWorker-constructor',
          options: options,
          stackTrace: new Error().stack
        });
        
        return new originalSharedWorker(scriptURL, options);
      };
    }
  }

  /**
   * Monitor script.src assignments
   */
  monitorScriptSrcAssignment() {
    // This is handled in monitorDocumentCreateElement for newly created elements
    // Here we monitor existing script elements
    const existingScripts = document.querySelectorAll('script');
    const discoverer = this;

    existingScripts.forEach(script => {
      const originalSrcDescriptor = Object.getOwnPropertyDescriptor(script, 'src') ||
                                   Object.getOwnPropertyDescriptor(HTMLScriptElement.prototype, 'src');
      
      if (originalSrcDescriptor && originalSrcDescriptor.set) {
        Object.defineProperty(script, 'src', {
          set: function(value) {
            if (value) {
              discoverer.recordDynamicScript({
                type: 'dynamic-src-assignment',
                url: value,
                method: 'src-property-assignment',
                element: this,
                stackTrace: new Error().stack
              });
            }
            return originalSrcDescriptor.set.call(this, value);
          },
          get: originalSrcDescriptor.get
        });
      }
    });
  }

  /**
   * Monitor eval and Function constructor for dynamic code execution
   */
  monitorCodeExecution() {
    // Monitor eval
    const originalEval = window.eval;
    this.originalFunctions.set('eval', originalEval);

    const discoverer = this;
    window.eval = function(code) {
      if (typeof code === 'string' && code.length > 10) {
        discoverer.recordDynamicScript({
          type: 'eval-execution',
          content: code,
          method: 'eval',
          stackTrace: new Error().stack
        });
      }
      
      return originalEval.call(this, code);
    };

    // Monitor Function constructor
    const originalFunction = window.Function;
    this.originalFunctions.set('Function', originalFunction);

    window.Function = function(...args) {
      const code = args[args.length - 1];
      if (typeof code === 'string' && code.length > 10) {
        discoverer.recordDynamicScript({
          type: 'function-constructor',
          content: code,
          method: 'Function-constructor',
          args: args,
          stackTrace: new Error().stack
        });
      }
      
      return new originalFunction(...args);
    };
  }

  /**
   * Analyze static scripts for patterns that might lead to dynamic loading
   */
  async analyzeStaticScriptsForDynamicPatterns(staticResources) {
    for (const [resourceId, resource] of staticResources) {
      if (resource.type === 'inline-script' && resource.content) {
        await this.analyzeScriptForDynamicPatterns(resource.content, resourceId);
      }
    }
  }

  /**
   * Analyze script content for dynamic loading patterns
   */
  async analyzeScriptForDynamicPatterns(content, resourceId) {
    const patterns = [
      {
        type: 'createElement-script',
        pattern: /createElement\s*\(\s*['"']["'´`]script['"']["'´`]\s*\)/gi,
        description: 'Dynamic script element creation'
      },
      {
        type: 'dynamic-import',
        pattern: /import\s*\(\s*['"`][^'"`]+['"`]\s*\)/gi,
        description: 'Dynamic ES6 import'
      },
      {
        type: 'script-src-assignment',
        pattern: /\.src\s*=\s*['"`][^'"`]+\.js['"`]/gi,
        description: 'Dynamic script src assignment'
      },
      {
        type: 'fetch-js',
        pattern: /fetch\s*\(\s*['"`][^'"`]+\.js['"`]/gi,
        description: 'Fetch request for JS file'
      },
      {
        type: 'xhr-js',
        pattern: /\.open\s*\(\s*['"`]GET['"`]\s*,\s*['"`][^'"`]+\.js['"`]/gi,
        description: 'XHR request for JS file'
      },
      {
        type: 'worker-creation',
        pattern: /new\s+(?:Worker|SharedWorker)\s*\(\s*['"`][^'"`]+['"`]/gi,
        description: 'Web Worker creation'
      },
      {
        type: 'require-call',
        pattern: /require\s*\(\s*['"`][^'"`]+['"`]\s*\)/gi,
        description: 'CommonJS require call'
      },
      {
        type: 'define-call',
        pattern: /define\s*\(\s*(?:\[.*?\]\s*,)?\s*function/gi,
        description: 'AMD define call'
      }
    ];

    patterns.forEach(({ type, pattern, description }) => {
      const matches = content.match(pattern);
      if (matches) {
        matches.forEach((match, index) => {
          const discoveredId = `pattern-${resourceId}-${type}-${index}`;
          this.discoveredResources.set(discoveredId, {
            type: 'static-dynamic-pattern',
            pattern: type,
            description: description,
            match: match,
            sourceResource: resourceId,
            method: 'static-analysis'
          });
        });
      }
    });

    // Extract potential URLs from the script
    await this.extractPotentialURLs(content, resourceId);
  }

  /**
   * Extract potential URLs that might be loaded dynamically
   */
  async extractPotentialURLs(content, resourceId) {
    const urlPatterns = [
      /(['"`])([^'"`]*\.js(?:\?[^'"`]*)?)\1/gi,
      /(['"`])([^'"`]*\/[^'"`]*\.js(?:\?[^'"`]*)?)\1/gi,
      /url\s*\(\s*(['"`]?)([^'"`\)]*\.js(?:\?[^'"`\)]*)?)\1\s*\)/gi
    ];

    urlPatterns.forEach(pattern => {
      let match;
      while ((match = pattern.exec(content)) !== null) {
        const url = match[2];
        if (url && !url.includes('{{') && !url.includes('${')) { // Skip template variables
          const discoveredId = `url-${resourceId}-${this.discoveredResources.size}`;
          this.discoveredResources.set(discoveredId, {
            type: 'potential-js-url',
            url: url,
            sourceResource: resourceId,
            method: 'url-extraction',
            context: match[0]
          });
        }
      }
    });
  }

  /**
   * Trigger potential dynamic loading by simulating user interactions
   */
  async triggerDynamicLoading() {
    // Simulate common events that might trigger dynamic loading
    const events = ['scroll', 'click', 'mouseover', 'resize', 'load'];
    
    for (const eventType of events) {
      try {
        const event = new Event(eventType, { bubbles: true });
        
        // Dispatch to document
        document.dispatchEvent(event);
        
        // Dispatch to body
        if (document.body) {
          document.body.dispatchEvent(event);
        }
        
        // Dispatch to interactive elements
        const interactiveElements = document.querySelectorAll('button, a, [onclick], [data-*]');
        interactiveElements.forEach(element => {
          try {
            element.dispatchEvent(event);
          } catch (e) {
            // Ignore errors from individual elements
          }
        });

        // Small delay between events
        await new Promise(resolve => setTimeout(resolve, 100));
        
      } catch (error) {
        // Ignore errors from event dispatching
      }
    }

    // Trigger scroll events at different positions
    const scrollPositions = [100, 500, 1000];
    scrollPositions.forEach(position => {
      window.scrollTo(0, position);
    });

    // Wait for potential lazy loading
    await new Promise(resolve => setTimeout(resolve, 2000));
  }

  /**
   * Record a dynamically discovered script
   */
  recordDynamicScript(scriptInfo) {
    if (!this.isMonitoring) return;

    const resourceId = `dynamic-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    // Add timestamp and discovery metadata
    const enrichedInfo = {
      ...scriptInfo,
      timestamp: new Date().toISOString(),
      discoveryMethod: 'dynamic-monitoring',
      resourceId: resourceId
    };

    this.discoveredResources.set(resourceId, enrichedInfo);
    
    console.log(`[Dynamic Discoverer] Found ${scriptInfo.type}:`, 
                scriptInfo.url || scriptInfo.content?.substring(0, 100) + '...');
  }

  /**
   * Cleanup monitoring by restoring original functions
   */
  async cleanupMonitoring() {
    this.isMonitoring = false;

    // Restore original functions
    for (const [name, originalFunction] of this.originalFunctions) {
      try {
        switch (name) {
          case 'createElement':
            document.createElement = originalFunction;
            break;
          case 'appendChild':
            Node.prototype.appendChild = originalFunction;
            break;
          case 'insertBefore':
            Node.prototype.insertBefore = originalFunction;
            break;
          case 'fetch':
            window.fetch = originalFunction;
            break;
          case 'XMLHttpRequest.open':
            XMLHttpRequest.prototype.open = originalFunction;
            break;
          case 'Worker':
            window.Worker = originalFunction;
            break;
          case 'SharedWorker':
            window.SharedWorker = originalFunction;
            break;
          case 'eval':
            window.eval = originalFunction;
            break;
          case 'Function':
            window.Function = originalFunction;
            break;
          case 'importScripts':
            if (typeof importScripts !== 'undefined') {
              window.importScripts = originalFunction;
            }
            break;
        }
      } catch (error) {
        console.warn(`[Dynamic Discoverer] Could not restore ${name}:`, error);
      }
    }

    this.originalFunctions.clear();
  }

  /**
   * Get discovery statistics
   */
  getStats() {
    const stats = {
      totalResources: this.discoveredResources.size,
      byType: {},
      byMethod: {}
    };

    for (const [id, resource] of this.discoveredResources) {
      // Count by type
      if (!stats.byType[resource.type]) {
        stats.byType[resource.type] = 0;
      }
      stats.byType[resource.type]++;

      // Count by method
      if (!stats.byMethod[resource.method]) {
        stats.byMethod[resource.method] = 0;
      }
      stats.byMethod[resource.method]++;
    }

    return stats;
  }
}