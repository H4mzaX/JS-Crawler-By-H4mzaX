/**
 * @fileoverview Framework Detector
 * Detects JavaScript frameworks, libraries, and build tools present on a page
 * Provides detailed information about versions, configurations, and dependencies
 */

export class FrameworkDetector {
  constructor(options = {}) {
    this.options = {
      enableVersionDetection: true,
      enableConfigAnalysis: true,
      enableDependencyMapping: true,
      ...options
    };

    this.detectedFrameworks = [];
    this.frameworkSignatures = this.initializeSignatures();
  }

  /**
   * Initialize framework detection signatures
   */
  initializeSignatures() {
    return {
      // Frontend Frameworks
      react: {
        name: 'React',
        type: 'frontend-framework',
        detectionMethods: [
          { type: 'global', property: 'React' },
          { type: 'global', property: 'ReactDOM' },
          { type: 'element', selector: '[data-reactroot]' },
          { type: 'element', selector: '[data-react-checksum]' },
          { type: 'script', pattern: /react(-dom)?(-[0-9.]+)?(\.min)?\.js/i },
          { type: 'text', pattern: /__REACT_DEVTOOLS_GLOBAL_HOOK__/i },
          { type: 'text', pattern: /React\.createElement/i }
        ],
        versionDetection: [
          { type: 'global', path: 'React.version' },
          { type: 'script', pattern: /react@([0-9.]+)/i }
        ]
      },

      vue: {
        name: 'Vue.js',
        type: 'frontend-framework',
        detectionMethods: [
          { type: 'global', property: 'Vue' },
          { type: 'element', selector: '[data-server-rendered="true"]' },
          { type: 'element', selector: '[v-cloak]' },
          { type: 'script', pattern: /vue(-[0-9.]+)?(\.min)?\.js/i },
          { type: 'text', pattern: /Vue\.config/i },
          { type: 'text', pattern: /__VUE__/i }
        ],
        versionDetection: [
          { type: 'global', path: 'Vue.version' },
          { type: 'script', pattern: /vue@([0-9.]+)/i }
        ]
      },

      angular: {
        name: 'Angular',
        type: 'frontend-framework',
        detectionMethods: [
          { type: 'global', property: 'ng' },
          { type: 'global', property: 'angular' },
          { type: 'element', selector: '[ng-app]' },
          { type: 'element', selector: '[ng-controller]' },
          { type: 'element', selector: 'ng-component' },
          { type: 'script', pattern: /angular(-[0-9.]+)?(\.min)?\.js/i },
          { type: 'text', pattern: /angular\.module/i }
        ],
        versionDetection: [
          { type: 'global', path: 'angular.version.full' },
          { type: 'global', path: 'ng.version.full' }
        ]
      },

      svelte: {
        name: 'Svelte',
        type: 'frontend-framework',
        detectionMethods: [
          { type: 'text', pattern: /svelte-[a-z0-9]+/i },
          { type: 'script', pattern: /svelte/i },
          { type: 'element', selector: '.svelte-*' }
        ]
      },

      // JavaScript Libraries
      jquery: {
        name: 'jQuery',
        type: 'library',
        detectionMethods: [
          { type: 'global', property: 'jQuery' },
          { type: 'global', property: '$' },
          { type: 'script', pattern: /jquery(-[0-9.]+)?(\.min)?\.js/i }
        ],
        versionDetection: [
          { type: 'global', path: 'jQuery.fn.jquery' },
          { type: 'global', path: '$.fn.jquery' }
        ]
      },

      lodash: {
        name: 'Lodash',
        type: 'utility-library',
        detectionMethods: [
          { type: 'global', property: '_' },
          { type: 'script', pattern: /lodash(-[0-9.]+)?(\.min)?\.js/i }
        ],
        versionDetection: [
          { type: 'global', path: '_.VERSION' }
        ]
      },

      moment: {
        name: 'Moment.js',
        type: 'utility-library',
        detectionMethods: [
          { type: 'global', property: 'moment' },
          { type: 'script', pattern: /moment(-[0-9.]+)?(\.min)?\.js/i }
        ],
        versionDetection: [
          { type: 'global', path: 'moment.version' }
        ]
      },

      // Build Tools & Bundlers
      webpack: {
        name: 'Webpack',
        type: 'build-tool',
        detectionMethods: [
          { type: 'global', property: '__webpack_require__' },
          { type: 'global', property: 'webpackJsonp' },
          { type: 'text', pattern: /__webpack_require__/i },
          { type: 'text', pattern: /webpackBootstrap/i },
          { type: 'script', pattern: /webpack-runtime/i }
        ],
        versionDetection: [
          { type: 'text', pattern: /webpack (\d+\.\d+\.\d+)/i }
        ]
      },

      parcel: {
        name: 'Parcel',
        type: 'build-tool',
        detectionMethods: [
          { type: 'global', property: 'parcelRequire' },
          { type: 'text', pattern: /parcelRequire/i }
        ]
      },

      rollup: {
        name: 'Rollup',
        type: 'build-tool',
        detectionMethods: [
          { type: 'text', pattern: /rollup/i },
          { type: 'comment', pattern: /rollup/i }
        ]
      },

      // Meta Frameworks
      nextjs: {
        name: 'Next.js',
        type: 'meta-framework',
        detectionMethods: [
          { type: 'global', property: '__NEXT_DATA__' },
          { type: 'global', property: '__next' },
          { type: 'script', pattern: /_next\/static\//i },
          { type: 'element', selector: '#__next' },
          { type: 'text', pattern: /__NEXT_DATA__/i }
        ],
        versionDetection: [
          { type: 'global', path: '__NEXT_DATA__.buildId' }
        ]
      },

      nuxtjs: {
        name: 'Nuxt.js',
        type: 'meta-framework',
        detectionMethods: [
          { type: 'global', property: '__NUXT__' },
          { type: 'element', selector: '#__nuxt' },
          { type: 'script', pattern: /_nuxt\//i },
          { type: 'text', pattern: /__NUXT__/i }
        ]
      },

      gatsby: {
        name: 'Gatsby',
        type: 'static-site-generator',
        detectionMethods: [
          { type: 'global', property: '___gatsby' },
          { type: 'element', selector: '#___gatsby' },
          { type: 'text', pattern: /___gatsby/i }
        ]
      },

      // State Management
      redux: {
        name: 'Redux',
        type: 'state-management',
        detectionMethods: [
          { type: 'global', property: 'Redux' },
          { type: 'global', property: '__REDUX_DEVTOOLS_EXTENSION__' },
          { type: 'text', pattern: /__REDUX_DEVTOOLS_EXTENSION__/i }
        ]
      },

      mobx: {
        name: 'MobX',
        type: 'state-management',
        detectionMethods: [
          { type: 'global', property: 'mobx' },
          { type: 'global', property: '__mobxDidRunLazyInitializers' }
        ]
      },

      // Testing Frameworks
      jest: {
        name: 'Jest',
        type: 'testing-framework',
        detectionMethods: [
          { type: 'global', property: 'jest' },
          { type: 'text', pattern: /jest/i }
        ]
      },

      // Analytics & Tracking
      googleAnalytics: {
        name: 'Google Analytics',
        type: 'analytics',
        detectionMethods: [
          { type: 'global', property: 'ga' },
          { type: 'global', property: 'gtag' },
          { type: 'script', pattern: /google-analytics\.com\/analytics\.js/i },
          { type: 'script', pattern: /googletagmanager\.com\/gtag\/js/i }
        ]
      },

      // CDNs
      unpkg: {
        name: 'UNPKG CDN',
        type: 'cdn',
        detectionMethods: [
          { type: 'script', pattern: /unpkg\.com/i }
        ]
      },

      jsdelivr: {
        name: 'jsDelivr CDN',
        type: 'cdn',
        detectionMethods: [
          { type: 'script', pattern: /cdn\.jsdelivr\.net/i }
        ]
      },

      cdnjs: {
        name: 'cdnjs',
        type: 'cdn',
        detectionMethods: [
          { type: 'script', pattern: /cdnjs\.cloudflare\.com/i }
        ]
      }
    };
  }

  /**
   * Detect all frameworks present on the page
   * @returns {Promise<Array>} Array of detected frameworks
   */
  async detect() {
    console.log('[Framework Detector] Starting framework detection...');

    this.detectedFrameworks = [];

    for (const [key, framework] of Object.entries(this.frameworkSignatures)) {
      const detectionResult = await this.detectFramework(key, framework);
      if (detectionResult.detected) {
        this.detectedFrameworks.push(detectionResult);
      }
    }

    // Additional advanced detection
    await this.performAdvancedDetection();

    console.log(`[Framework Detector] Detected ${this.detectedFrameworks.length} frameworks/libraries`);
    return this.detectedFrameworks;
  }

  /**
   * Detect a specific framework
   * @param {string} key - Framework key
   * @param {Object} framework - Framework signature
   * @returns {Promise<Object>} Detection result
   */
  async detectFramework(key, framework) {
    const result = {
      key,
      name: framework.name,
      type: framework.type,
      detected: false,
      version: null,
      confidence: 0,
      evidence: []
    };

    // Check each detection method
    for (const method of framework.detectionMethods) {
      const detected = await this.checkDetectionMethod(method);
      if (detected) {
        result.detected = true;
        result.confidence += 1;
        result.evidence.push({
          type: method.type,
          method: method,
          found: detected
        });
      }
    }

    // Normalize confidence (0-1 scale)
    result.confidence = Math.min(result.confidence / framework.detectionMethods.length, 1);

    // Detect version if framework was found and version detection is enabled
    if (result.detected && this.options.enableVersionDetection && framework.versionDetection) {
      result.version = await this.detectVersion(framework.versionDetection);
    }

    // Additional framework-specific analysis
    if (result.detected && this.options.enableConfigAnalysis) {
      result.config = await this.analyzeFrameworkConfig(key, framework);
    }

    return result;
  }

  /**
   * Check a specific detection method
   * @param {Object} method - Detection method
   * @returns {Promise<boolean|string>} Detection result
   */
  async checkDetectionMethod(method) {
    try {
      switch (method.type) {
        case 'global':
          return this.checkGlobalProperty(method.property);

        case 'element':
          return this.checkElementSelector(method.selector);

        case 'script':
          return this.checkScriptPattern(method.pattern);

        case 'text':
          return this.checkTextPattern(method.pattern);

        case 'comment':
          return this.checkCommentPattern(method.pattern);

        default:
          return false;
      }
    } catch (error) {
      console.warn(`[Framework Detector] Error checking method ${method.type}:`, error);
      return false;
    }
  }

  /**
   * Check if a global property exists
   */
  checkGlobalProperty(property) {
    try {
      const parts = property.split('.');
      let current = window;
      
      for (const part of parts) {
        if (!(part in current)) {
          return false;
        }
        current = current[part];
      }
      
      return current !== undefined;
    } catch (error) {
      return false;
    }
  }

  /**
   * Check if elements matching selector exist
   */
  checkElementSelector(selector) {
    try {
      const elements = document.querySelectorAll(selector);
      return elements.length > 0;
    } catch (error) {
      return false;
    }
  }

  /**
   * Check if script sources match pattern
   */
  checkScriptPattern(pattern) {
    try {
      const scripts = document.querySelectorAll('script[src]');
      for (const script of scripts) {
        if (pattern.test(script.src)) {
          return script.src;
        }
      }
      return false;
    } catch (error) {
      return false;
    }
  }

  /**
   * Check if page text matches pattern
   */
  checkTextPattern(pattern) {
    try {
      // Check in HTML content
      if (pattern.test(document.documentElement.innerHTML)) {
        return true;
      }

      // Check in script content
      const scripts = document.querySelectorAll('script:not([src])');
      for (const script of scripts) {
        if (pattern.test(script.textContent)) {
          return true;
        }
      }

      return false;
    } catch (error) {
      return false;
    }
  }

  /**
   * Check if comments match pattern
   */
  checkCommentPattern(pattern) {
    try {
      const walker = document.createTreeWalker(
        document.documentElement,
        NodeFilter.SHOW_COMMENT
      );

      let commentNode;
      while (commentNode = walker.nextNode()) {
        if (pattern.test(commentNode.textContent)) {
          return true;
        }
      }

      return false;
    } catch (error) {
      return false;
    }
  }

  /**
   * Detect framework version
   * @param {Array} versionMethods - Version detection methods
   * @returns {Promise<string|null>} Detected version
   */
  async detectVersion(versionMethods) {
    for (const method of versionMethods) {
      try {
        let version = null;

        switch (method.type) {
          case 'global':
            version = this.getNestedProperty(window, method.path);
            break;

          case 'script':
            version = this.findVersionInScripts(method.pattern);
            break;

          case 'text':
            version = this.findVersionInText(method.pattern);
            break;
        }

        if (version) {
          return version;
        }
      } catch (error) {
        continue;
      }
    }

    return null;
  }

  /**
   * Get nested property from object
   */
  getNestedProperty(obj, path) {
    try {
      const parts = path.split('.');
      let current = obj;
      
      for (const part of parts) {
        if (!(part in current)) {
          return null;
        }
        current = current[part];
      }
      
      return typeof current === 'string' ? current : String(current);
    } catch (error) {
      return null;
    }
  }

  /**
   * Find version in script sources
   */
  findVersionInScripts(pattern) {
    try {
      const scripts = document.querySelectorAll('script[src]');
      for (const script of scripts) {
        const match = script.src.match(pattern);
        if (match && match[1]) {
          return match[1];
        }
      }
      return null;
    } catch (error) {
      return null;
    }
  }

  /**
   * Find version in page text
   */
  findVersionInText(pattern) {
    try {
      const match = document.documentElement.innerHTML.match(pattern);
      return match && match[1] ? match[1] : null;
    } catch (error) {
      return null;
    }
  }

  /**
   * Analyze framework-specific configuration
   * @param {string} key - Framework key
   * @param {Object} framework - Framework definition
   * @returns {Promise<Object>} Configuration analysis
   */
  async analyzeFrameworkConfig(key, framework) {
    const config = {};

    try {
      switch (key) {
        case 'react':
          config.devTools = !!window.__REACT_DEVTOOLS_GLOBAL_HOOK__;
          config.strictMode = this.checkReactStrictMode();
          break;

        case 'vue':
          config.devTools = !!window.__VUE_DEVTOOLS_GLOBAL_HOOK__;
          config.productionMode = window.Vue?.config?.productionTip === false;
          break;

        case 'angular':
          config.debugMode = !!window.ng?.probe;
          config.version = window.ng?.version || window.angular?.version;
          break;

        case 'webpack':
          config.devMode = !!window.__webpack_require__?.cache;
          config.hmr = this.checkWebpackHMR();
          break;

        case 'nextjs':
          config.buildId = window.__NEXT_DATA__?.buildId;
          config.dev = window.__NEXT_DATA__?.dev;
          config.pageProps = !!window.__NEXT_DATA__?.props;
          break;
      }
    } catch (error) {
      console.warn(`[Framework Detector] Error analyzing config for ${key}:`, error);
    }

    return config;
  }

  /**
   * Check React strict mode
   */
  checkReactStrictMode() {
    try {
      const rootElements = document.querySelectorAll('[data-reactroot]');
      return Array.from(rootElements).some(el => 
        el.innerHTML.includes('StrictMode') || 
        el.getAttribute('data-react-strict') === 'true'
      );
    } catch (error) {
      return false;
    }
  }

  /**
   * Check Webpack HMR
   */
  checkWebpackHMR() {
    try {
      return !!(window.__webpack_require__?.hmr || 
               window.webpackHotUpdate ||
               document.querySelector('script[src*="hot-update"]'));
    } catch (error) {
      return false;
    }
  }

  /**
   * Perform advanced detection for complex cases
   */
  async performAdvancedDetection() {
    // Detect framework combinations
    await this.detectFrameworkCombinations();

    // Detect custom frameworks
    await this.detectCustomFrameworks();

    // Detect framework versions from package patterns
    await this.detectVersionsFromPackagePatterns();
  }

  /**
   * Detect common framework combinations
   */
  async detectFrameworkCombinations() {
    const reactDetected = this.detectedFrameworks.find(f => f.key === 'react');
    const reduxDetected = this.detectedFrameworks.find(f => f.key === 'redux');
    
    if (reactDetected && reduxDetected) {
      this.detectedFrameworks.push({
        key: 'react-redux',
        name: 'React + Redux',
        type: 'framework-combination',
        detected: true,
        confidence: 0.9,
        evidence: ['React and Redux both detected']
      });
    }

    // Add more combinations as needed
  }

  /**
   * Detect custom or lesser-known frameworks
   */
  async detectCustomFrameworks() {
    // Look for common patterns that indicate custom frameworks
    const customPatterns = [
      {
        name: 'Custom MVC Framework',
        pattern: /\.mvc\.|MVC\./gi,
        type: 'custom-framework'
      },
      {
        name: 'Custom Router',
        pattern: /Router\.|\.router\./gi,
        type: 'routing-library'
      }
    ];

    for (const pattern of customPatterns) {
      if (this.checkTextPattern(pattern.pattern)) {
        this.detectedFrameworks.push({
          key: pattern.name.toLowerCase().replace(/\s+/g, '-'),
          name: pattern.name,
          type: pattern.type,
          detected: true,
          confidence: 0.5,
          evidence: [`Pattern match: ${pattern.pattern}`]
        });
      }
    }
  }

  /**
   * Detect versions from package.json patterns or build artifacts
   */
  async detectVersionsFromPackagePatterns() {
    const scripts = document.querySelectorAll('script[src]');
    
    for (const script of scripts) {
      const src = script.src;
      
      // Look for version patterns in CDN URLs
      const cdnVersionMatch = src.match(/@([0-9]+\.[0-9]+\.[0-9]+)/);
      if (cdnVersionMatch) {
        const version = cdnVersionMatch[1];
        
        // Try to associate with detected frameworks
        for (const framework of this.detectedFrameworks) {
          if (src.toLowerCase().includes(framework.key) && !framework.version) {
            framework.version = version;
            framework.evidence.push({
              type: 'version-from-cdn',
              source: src,
              version: version
            });
          }
        }
      }
    }
  }

  /**
   * Get detection summary
   */
  getSummary() {
    const summary = {
      totalDetected: this.detectedFrameworks.length,
      byType: {},
      byConfidence: {
        high: 0,    // > 0.8
        medium: 0,  // 0.5 - 0.8
        low: 0      // < 0.5
      }
    };

    for (const framework of this.detectedFrameworks) {
      // Count by type
      if (!summary.byType[framework.type]) {
        summary.byType[framework.type] = 0;
      }
      summary.byType[framework.type]++;

      // Count by confidence
      if (framework.confidence > 0.8) {
        summary.byConfidence.high++;
      } else if (framework.confidence >= 0.5) {
        summary.byConfidence.medium++;
      } else {
        summary.byConfidence.low++;
      }
    }

    return summary;
  }

  /**
   * Get detailed report
   */
  getDetailedReport() {
    return {
      summary: this.getSummary(),
      frameworks: this.detectedFrameworks.map(f => ({
        ...f,
        evidenceCount: f.evidence.length
      }))
    };
  }
}