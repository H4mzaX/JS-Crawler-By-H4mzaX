/**
 * @fileoverview Advanced Overlay UI for JS Crawler By H4mzaX
 * Enhanced overlay with visualization, advanced filtering, real-time monitoring,
 * and interactive analysis features
 */

import { AdvancedCrawlerEngine } from '../engines/crawlerEngine.js';
import { JavaScriptASTAnalyzer, DependencyGraphBuilder } from '../parsers/astAnalyzer.js';
import { AdvancedSecretDetector, AdvancedPatternMatcher } from '../utils/advancedRules.js';
import { VisualizationEngine } from '../visualizer/visualizationEngine.js';

export class AdvancedOverlay {
  constructor(options = {}) {
    this.options = {
      enableVisualization: true,
      enableRealTimeMonitoring: true,
      enableAdvancedFiltering: true,
      enableExport: true,
      theme: 'dark',
      ...options
    };

    this.overlayId = 'jsrecon-advanced-overlay';
    this.shadowRoot = null;
    this.crawlerEngine = null;
    this.astAnalyzer = null;
    this.secretDetector = null;
    this.patternMatcher = null;
    this.visualizationEngine = null;
    this.dependencyGraph = null;
    
    this.results = {
      crawling: {},
      analysis: {},
      secrets: [],
      patterns: {},
      visualization: null
    };

    this.filters = {
      severity: 'all',
      category: 'all',
      source: 'all',
      searchTerm: ''
    };

    this.isRunning = false;
    this.currentTab = 'overview';
  }

  /**
   * Initialize and show the advanced overlay
   */
  async initialize() {
    console.log('[Advanced Overlay] Initializing...');

    // Remove existing overlay if present
    const existing = document.getElementById(this.overlayId);
    if (existing) {
      existing.remove();
    }

    // Create shadow host
    this.createShadowHost();
    
    // Initialize analysis engines
    this.initializeEngines();
    
    // Create UI structure
    await this.createUI();
    
    // Start analysis
    if (this.options.enableRealTimeMonitoring) {
      this.startRealTimeMonitoring();
    }
    
    this.startAnalysis();
  }

  /**
   * Create shadow host element
   */
  createShadowHost() {
    const shadowHost = document.createElement('div');
    shadowHost.id = this.overlayId;
    
    Object.assign(shadowHost.style, {
      position: 'fixed',
      top: '0',
      left: '0',
      width: '100vw',
      height: '100vh',
      zIndex: '2147483647',
      backgroundColor: 'rgba(0, 0, 0, 0.95)',
      fontFamily: '"SF Mono", "Monaco", "Inconsolata", "Fira Mono", monospace',
      fontSize: '14px',
      color: '#ffffff',
      overflow: 'hidden'
    });

    document.body.appendChild(shadowHost);
    this.shadowRoot = shadowHost.attachShadow({ mode: 'open' });
  }

  /**
   * Initialize analysis engines
   */
  initializeEngines() {
    this.crawlerEngine = new AdvancedCrawlerEngine({
      enableDynamicDiscovery: true,
      enableServiceWorkerAnalysis: true,
      enableWebSocketMonitoring: true,
      enableFrameworkDetection: true
    });

    this.astAnalyzer = new JavaScriptASTAnalyzer({
      enableDependencyAnalysis: true,
      enableDataFlowAnalysis: true,
      enableVulnerabilityDetection: true
    });

    this.secretDetector = new AdvancedSecretDetector({
      enableContextAnalysis: true,
      enableEntropyAnalysis: true,
      enableValidation: true
    });

    this.patternMatcher = new AdvancedPatternMatcher({
      enableCategorization: true,
      enableValidation: true,
      enableParsing: true
    });

    this.dependencyGraph = new DependencyGraphBuilder();

    if (this.options.enableVisualization) {
      this.visualizationEngine = new VisualizationEngine();
    }
  }

  /**
   * Create the UI structure
   */
  async createUI() {
    const cssUrl = chrome.runtime.getURL('src/overlay/advanced-overlay.css');
    
    this.shadowRoot.innerHTML = `
      <style>@import "${cssUrl}";</style>
      <div class="advanced-overlay">
        ${this.createHeader()}
        ${this.createControls()}
        ${this.createTabs()}
        ${this.createMainContent()}
        ${this.createStatusBar()}
      </div>
    `;

    this.attachEventListeners();
  }

  /**
   * Create header section
   */
  createHeader() {
    return `
      <div class="overlay-header">
        <div class="header-left">
          <h1 class="overlay-title">
            <span class="title-icon">🔍</span>
            JS Crawler By H4mzaX Advanced
          </h1>
          <div class="header-info">
            <span class="url-info">${window.location.hostname}</span>
            <span class="scan-status" id="scan-status">Initializing...</span>
          </div>
        </div>
        <div class="header-right">
          <button class="btn btn-secondary" id="settings-btn">
            <span class="btn-icon">⚙️</span>
            Settings
          </button>
          <button class="btn btn-primary" id="export-btn" disabled>
            <span class="btn-icon">📥</span>
            Export
          </button>
          <button class="btn btn-close" id="close-btn">
            <span class="btn-icon">✕</span>
          </button>
        </div>
      </div>
    `;
  }

  /**
   * Create controls section
   */
  createControls() {
    return `
      <div class="overlay-controls">
        <div class="control-group">
          <label>Filter by Severity:</label>
          <select id="severity-filter">
            <option value="all">All Severities</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>
        <div class="control-group">
          <label>Filter by Category:</label>
          <select id="category-filter">
            <option value="all">All Categories</option>
            <option value="secrets">Secrets</option>
            <option value="endpoints">Endpoints</option>
            <option value="vulnerabilities">Vulnerabilities</option>
            <option value="dependencies">Dependencies</option>
          </select>
        </div>
        <div class="control-group">
          <label>Search:</label>
          <input type="text" id="search-input" placeholder="Search findings..." />
        </div>
        <div class="control-group">
          <button class="btn btn-secondary" id="refresh-btn">
            <span class="btn-icon">🔄</span>
            Refresh
          </button>
          <button class="btn btn-secondary" id="clear-btn">
            <span class="btn-icon">🗑️</span>
            Clear
          </button>
        </div>
      </div>
    `;
  }

  /**
   * Create tabs section
   */
  createTabs() {
    return `
      <div class="overlay-tabs">
        <button class="tab-button active" data-tab="overview">Overview</button>
        <button class="tab-button" data-tab="secrets">Secrets <span class="tab-badge" id="secrets-badge">0</span></button>
        <button class="tab-button" data-tab="analysis">Analysis <span class="tab-badge" id="analysis-badge">0</span></button>
        <button class="tab-button" data-tab="visualization">Visualization</button>
        <button class="tab-button" data-tab="monitoring">Real-time</button>
        <button class="tab-button" data-tab="logs">Logs</button>
      </div>
    `;
  }

  /**
   * Create main content area
   */
  createMainContent() {
    return `
      <div class="overlay-content">
        <div class="tab-content active" id="overview-tab">
          ${this.createOverviewTab()}
        </div>
        <div class="tab-content" id="secrets-tab">
          ${this.createSecretsTab()}
        </div>
        <div class="tab-content" id="analysis-tab">
          ${this.createAnalysisTab()}
        </div>
        <div class="tab-content" id="visualization-tab">
          ${this.createVisualizationTab()}
        </div>
        <div class="tab-content" id="monitoring-tab">
          ${this.createMonitoringTab()}
        </div>
        <div class="tab-content" id="logs-tab">
          ${this.createLogsTab()}
        </div>
      </div>
    `;
  }

  /**
   * Create overview tab
   */
  createOverviewTab() {
    return `
      <div class="overview-content">
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-icon">🔐</div>
            <div class="stat-content">
              <div class="stat-value" id="total-secrets">0</div>
              <div class="stat-label">Secrets Found</div>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">🎯</div>
            <div class="stat-content">
              <div class="stat-value" id="total-endpoints">0</div>
              <div class="stat-label">Endpoints</div>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">⚠️</div>
            <div class="stat-content">
              <div class="stat-value" id="total-vulnerabilities">0</div>
              <div class="stat-label">Vulnerabilities</div>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">📦</div>
            <div class="stat-content">
              <div class="stat-value" id="total-resources">0</div>
              <div class="stat-label">Resources</div>
            </div>
          </div>
        </div>
        <div class="progress-section">
          <div class="progress-header">
            <h3>Analysis Progress</h3>
            <span class="progress-percentage" id="progress-percentage">0%</span>
          </div>
          <div class="progress-bar">
            <div class="progress-fill" id="progress-fill"></div>
          </div>
          <div class="progress-details" id="progress-details">
            Initializing analysis engines...
          </div>
        </div>
        <div class="recent-findings" id="recent-findings">
          <h3>Recent Findings</h3>
          <div class="findings-list">
            <div class="no-findings">No findings yet...</div>
          </div>
        </div>
      </div>
    `;
  }

  /**
   * Create secrets tab
   */
  createSecretsTab() {
    return `
      <div class="secrets-content">
        <div class="secrets-header">
          <h3>Detected Secrets</h3>
          <div class="secrets-stats">
            <span class="stat">High: <span id="high-secrets">0</span></span>
            <span class="stat">Medium: <span id="medium-secrets">0</span></span>
            <span class="stat">Low: <span id="low-secrets">0</span></span>
          </div>
        </div>
        <div class="secrets-list" id="secrets-list">
          <div class="loading">Scanning for secrets...</div>
        </div>
      </div>
    `;
  }

  /**
   * Create analysis tab
   */
  createAnalysisTab() {
    return `
      <div class="analysis-content">
        <div class="analysis-sections">
          <div class="analysis-section">
            <h3>Code Analysis</h3>
            <div class="analysis-grid">
              <div class="analysis-metric">
                <label>Functions:</label>
                <span id="total-functions">0</span>
              </div>
              <div class="analysis-metric">
                <label>Variables:</label>
                <span id="total-variables">0</span>
              </div>
              <div class="analysis-metric">
                <label>Complexity:</label>
                <span id="code-complexity">0</span>
              </div>
              <div class="analysis-metric">
                <label>Dependencies:</label>
                <span id="total-dependencies">0</span>
              </div>
            </div>
          </div>
          <div class="analysis-section">
            <h3>Framework Detection</h3>
            <div class="framework-list" id="framework-list">
              <div class="loading">Detecting frameworks...</div>
            </div>
          </div>
          <div class="analysis-section">
            <h3>Vulnerability Analysis</h3>
            <div class="vulnerability-list" id="vulnerability-list">
              <div class="loading">Analyzing for vulnerabilities...</div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  /**
   * Create visualization tab
   */
  createVisualizationTab() {
    return `
      <div class="visualization-content">
        <div class="visualization-controls">
          <button class="btn btn-secondary" data-viz="dependency-graph">Dependency Graph</button>
          <button class="btn btn-secondary" data-viz="security-heatmap">Security Heatmap</button>
          <button class="btn btn-secondary" data-viz="timeline">Timeline</button>
          <button class="btn btn-secondary" data-viz="network-map">Network Map</button>
        </div>
        <div class="visualization-canvas" id="visualization-canvas">
          <div class="placeholder">Select a visualization type above</div>
        </div>
      </div>
    `;
  }

  /**
   * Create monitoring tab
   */
  createMonitoringTab() {
    return `
      <div class="monitoring-content">
        <div class="monitoring-controls">
          <button class="btn btn-primary" id="start-monitoring">Start Monitoring</button>
          <button class="btn btn-secondary" id="stop-monitoring" disabled>Stop Monitoring</button>
          <button class="btn btn-secondary" id="clear-monitoring">Clear</button>
        </div>
        <div class="monitoring-stats">
          <div class="stat-item">
            <label>Network Requests:</label>
            <span id="network-requests">0</span>
          </div>
          <div class="stat-item">
            <label>DOM Changes:</label>
            <span id="dom-changes">0</span>
          </div>
          <div class="stat-item">
            <label>Script Injections:</label>
            <span id="script-injections">0</span>
          </div>
        </div>
        <div class="monitoring-log" id="monitoring-log">
          <div class="log-placeholder">Monitoring not active</div>
        </div>
      </div>
    `;
  }

  /**
   * Create logs tab
   */
  createLogsTab() {
    return `
      <div class="logs-content">
        <div class="logs-header">
          <h3>Analysis Logs</h3>
          <div class="logs-controls">
            <select id="log-level">
              <option value="all">All Levels</option>
              <option value="info">Info</option>
              <option value="warn">Warning</option>
              <option value="error">Error</option>
            </select>
            <button class="btn btn-secondary" id="clear-logs">Clear Logs</button>
          </div>
        </div>
        <div class="logs-container" id="logs-container">
          <div class="log-entry info">
            <span class="log-time">${new Date().toLocaleTimeString()}</span>
            <span class="log-level">INFO</span>
            <span class="log-message">Advanced overlay initialized</span>
          </div>
        </div>
      </div>
    `;
  }

  /**
   * Create status bar
   */
  createStatusBar() {
    return `
      <div class="overlay-status">
        <div class="status-left">
          <span class="status-item">Status: <span id="status-text">Ready</span></span>
          <span class="status-item">Resources: <span id="status-resources">0</span></span>
          <span class="status-item">Time: <span id="status-time">0s</span></span>
        </div>
        <div class="status-right">
          <span class="status-item">Memory: <span id="status-memory">0 MB</span></span>
          <span class="status-item">Version: 2.0.0</span>
        </div>
      </div>
    `;
  }

  /**
   * Attach event listeners
   */
  attachEventListeners() {
    // Close button
    this.shadowRoot.getElementById('close-btn').addEventListener('click', () => {
      this.destroy();
    });

    // Tab switching
    this.shadowRoot.querySelectorAll('.tab-button').forEach(button => {
      button.addEventListener('click', (e) => {
        this.switchTab(e.target.dataset.tab);
      });
    });

    // Filter controls
    this.shadowRoot.getElementById('severity-filter').addEventListener('change', (e) => {
      this.filters.severity = e.target.value;
      this.applyFilters();
    });

    this.shadowRoot.getElementById('category-filter').addEventListener('change', (e) => {
      this.filters.category = e.target.value;
      this.applyFilters();
    });

    this.shadowRoot.getElementById('search-input').addEventListener('input', (e) => {
      this.filters.searchTerm = e.target.value;
      this.applyFilters();
    });

    // Action buttons
    this.shadowRoot.getElementById('refresh-btn').addEventListener('click', () => {
      this.refresh();
    });

    this.shadowRoot.getElementById('export-btn').addEventListener('click', () => {
      this.exportResults();
    });

    // Visualization controls
    this.shadowRoot.querySelectorAll('[data-viz]').forEach(button => {
      button.addEventListener('click', (e) => {
        this.showVisualization(e.target.dataset.viz);
      });
    });

    // Monitoring controls
    const startMonitoring = this.shadowRoot.getElementById('start-monitoring');
    const stopMonitoring = this.shadowRoot.getElementById('stop-monitoring');
    
    if (startMonitoring) {
      startMonitoring.addEventListener('click', () => {
        this.startRealTimeMonitoring();
      });
    }

    if (stopMonitoring) {
      stopMonitoring.addEventListener('click', () => {
        this.stopRealTimeMonitoring();
      });
    }

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this.destroy();
      }
    });
  }

  /**
   * Start the main analysis process
   */
  async startAnalysis() {
    console.log('[Advanced Overlay] Starting comprehensive analysis...');
    this.updateStatus('Running comprehensive analysis...');
    this.updateProgress(0, 'Initializing...');

    try {
      // Phase 1: Resource Discovery
      this.updateProgress(10, 'Discovering resources...');
      const crawlResults = await this.crawlerEngine.startCrawling();
      this.results.crawling = crawlResults;
      this.updateProgress(30, 'Resources discovered');

      // Phase 2: Secret Detection
      this.updateProgress(40, 'Scanning for secrets...');
      await this.analyzeSecrets(crawlResults.resources);
      this.updateProgress(60, 'Secret analysis complete');

      // Phase 3: Code Analysis
      this.updateProgress(70, 'Analyzing JavaScript code...');
      await this.analyzeCode(crawlResults.resources);
      this.updateProgress(85, 'Code analysis complete');

      // Phase 4: Pattern Matching
      this.updateProgress(90, 'Matching patterns...');
      await this.analyzePatterns(crawlResults.resources);
      this.updateProgress(95, 'Pattern analysis complete');

      // Phase 5: Generate Visualizations
      if (this.options.enableVisualization) {
        this.updateProgress(98, 'Generating visualizations...');
        await this.generateVisualizations();
      }

      this.updateProgress(100, 'Analysis complete!');
      this.updateStatus('Analysis complete');
      this.updateUI();
      
      this.log('info', 'Comprehensive analysis completed successfully');

    } catch (error) {
      console.error('[Advanced Overlay] Analysis failed:', error);
      this.updateStatus('Analysis failed');
      this.log('error', `Analysis failed: ${error.message}`);
    }
  }

  /**
   * Analyze secrets in discovered resources
   */
  async analyzeSecrets(resources) {
    this.results.secrets = [];

    for (const [resourceId, resource] of resources) {
      if (resource.content) {
        const secrets = this.secretDetector.analyzeContent(resource.content, resourceId);
        this.results.secrets.push(...secrets);
      }
    }

    // Sort by confidence score
    this.results.secrets.sort((a, b) => (b.confidence || 0) - (a.confidence || 0));
  }

  /**
   * Analyze JavaScript code
   */
  async analyzeCode(resources) {
    this.results.analysis = {
      functions: [],
      variables: [],
      dependencies: [],
      vulnerabilities: [],
      complexity: 0
    };

    for (const [resourceId, resource] of resources) {
      if (resource.type === 'inline-script' || 
          resource.type === 'external-script' ||
          resource.type === 'dynamic-inline-script') {
        
        const content = resource.content || '';
        if (content.trim()) {
          const analysis = this.astAnalyzer.analyze(content, resourceId);
          this.dependencyGraph.addAnalysis(analysis);
          
          // Aggregate results
          this.results.analysis.functions.push(...analysis.functions);
          this.results.analysis.variables.push(...analysis.variables);
          this.results.analysis.dependencies.push(...analysis.dependencies);
          this.results.analysis.vulnerabilities.push(...analysis.vulnerabilities);
          this.results.analysis.complexity += analysis.complexity;
        }
      }
    }
  }

  /**
   * Analyze patterns in resources
   */
  async analyzePatterns(resources) {
    this.results.patterns = {};

    for (const [resourceId, resource] of resources) {
      if (resource.content) {
        const patterns = this.patternMatcher.matchPatterns(resource.content, resourceId);
        
        // Merge patterns
        for (const [category, matches] of Object.entries(patterns)) {
          if (!this.results.patterns[category]) {
            this.results.patterns[category] = [];
          }
          this.results.patterns[category].push(...matches);
        }
      }
    }
  }

  /**
   * Generate visualizations
   */
  async generateVisualizations() {
    if (!this.visualizationEngine) return;

    this.results.visualization = {
      dependencyGraph: this.dependencyGraph.getGraph(),
      securityHeatmap: this.generateSecurityHeatmap(),
      timeline: this.generateTimeline(),
      networkMap: this.generateNetworkMap()
    };
  }

  /**
   * Generate security heatmap data
   */
  generateSecurityHeatmap() {
    const heatmapData = [];
    
    // Process vulnerabilities
    this.results.analysis.vulnerabilities.forEach(vuln => {
      heatmapData.push({
        x: vuln.line || 0,
        y: this.getSeverityScore(vuln.severity),
        value: 1,
        type: 'vulnerability',
        severity: vuln.severity,
        description: vuln.description
      });
    });

    // Process secrets
    this.results.secrets.forEach(secret => {
      heatmapData.push({
        x: secret.line || 0,
        y: secret.confidence * 10,
        value: 1,
        type: 'secret',
        confidence: secret.confidence,
        description: secret.description
      });
    });

    return heatmapData;
  }

  /**
   * Generate timeline data
   */
  generateTimeline() {
    const timeline = [];
    const startTime = Date.now();

    // Add discovery events
    if (this.results.crawling.metadata) {
      timeline.push({
        time: startTime,
        event: 'Resource Discovery',
        details: `Found ${this.results.crawling.metadata.resourceCount} resources`,
        type: 'discovery'
      });
    }

    // Add secret detection events
    this.results.secrets.forEach(secret => {
      timeline.push({
        time: new Date(secret.timestamp).getTime(),
        event: 'Secret Detected',
        details: secret.description,
        type: 'security',
        severity: this.getSecretSeverity(secret.confidence)
      });
    });

    return timeline.sort((a, b) => a.time - b.time);
  }

  /**
   * Generate network map data
   */
  generateNetworkMap() {
    const networkNodes = [];
    const networkEdges = [];

    // Add main domain as central node
    networkNodes.push({
      id: window.location.hostname,
      type: 'domain',
      size: 10,
      color: '#4CAF50'
    });

    // Add discovered subdomains and endpoints
    if (this.results.patterns.subdomains) {
      this.results.patterns.subdomains.forEach((subdomain, index) => {
        networkNodes.push({
          id: subdomain.value,
          type: 'subdomain',
          size: 6,
          color: '#2196F3'
        });

        networkEdges.push({
          from: window.location.hostname,
          to: subdomain.value,
          type: 'subdomain'
        });
      });
    }

    return { nodes: networkNodes, edges: networkEdges };
  }

  /**
   * Update UI with analysis results
   */
  updateUI() {
    this.updateOverviewStats();
    this.updateSecretsTab();
    this.updateAnalysisTab();
    this.updateTabBadges();
    
    // Enable export button
    const exportBtn = this.shadowRoot.getElementById('export-btn');
    if (exportBtn) {
      exportBtn.disabled = false;
    }
  }

  /**
   * Update overview statistics
   */
  updateOverviewStats() {
    const totalSecrets = this.shadowRoot.getElementById('total-secrets');
    const totalEndpoints = this.shadowRoot.getElementById('total-endpoints');
    const totalVulnerabilities = this.shadowRoot.getElementById('total-vulnerabilities');
    const totalResources = this.shadowRoot.getElementById('total-resources');

    if (totalSecrets) totalSecrets.textContent = this.results.secrets.length;
    if (totalEndpoints) {
      const endpoints = this.results.patterns.endpoints || [];
      totalEndpoints.textContent = endpoints.length;
    }
    if (totalVulnerabilities) {
      totalVulnerabilities.textContent = this.results.analysis.vulnerabilities.length;
    }
    if (totalResources) {
      const resourceCount = this.results.crawling.metadata?.resourceCount || 0;
      totalResources.textContent = resourceCount;
    }

    // Update recent findings
    this.updateRecentFindings();
  }

  /**
   * Update recent findings
   */
  updateRecentFindings() {
    const recentFindings = this.shadowRoot.querySelector('#recent-findings .findings-list');
    if (!recentFindings) return;

    // Get most recent/important findings
    const findings = [
      ...this.results.secrets.slice(0, 3).map(s => ({ type: 'secret', ...s })),
      ...this.results.analysis.vulnerabilities.slice(0, 2).map(v => ({ type: 'vulnerability', ...v }))
    ].sort((a, b) => {
      const timeA = new Date(a.timestamp || Date.now()).getTime();
      const timeB = new Date(b.timestamp || Date.now()).getTime();
      return timeB - timeA;
    }).slice(0, 5);

    if (findings.length === 0) {
      recentFindings.innerHTML = '<div class="no-findings">No findings yet...</div>';
      return;
    }

    recentFindings.innerHTML = findings.map(finding => `
      <div class="finding-item ${finding.type}">
        <div class="finding-icon">${finding.type === 'secret' ? '🔐' : '⚠️'}</div>
        <div class="finding-content">
          <div class="finding-title">${finding.description}</div>
          <div class="finding-details">
            ${finding.type === 'secret' ? 
              `Confidence: ${Math.round((finding.confidence || 0) * 100)}%` :
              `Severity: ${finding.severity || 'unknown'}`
            }
          </div>
        </div>
      </div>
    `).join('');
  }

  /**
   * Update secrets tab
   */
  updateSecretsTab() {
    const secretsList = this.shadowRoot.getElementById('secrets-list');
    const highSecrets = this.shadowRoot.getElementById('high-secrets');
    const mediumSecrets = this.shadowRoot.getElementById('medium-secrets');
    const lowSecrets = this.shadowRoot.getElementById('low-secrets');

    // Update stats
    const stats = { high: 0, medium: 0, low: 0 };
    this.results.secrets.forEach(secret => {
      const severity = this.getSecretSeverity(secret.confidence);
      stats[severity]++;
    });

    if (highSecrets) highSecrets.textContent = stats.high;
    if (mediumSecrets) mediumSecrets.textContent = stats.medium;
    if (lowSecrets) lowSecrets.textContent = stats.low;

    // Update list
    if (secretsList) {
      if (this.results.secrets.length === 0) {
        secretsList.innerHTML = '<div class="no-secrets">No secrets detected</div>';
      } else {
        secretsList.innerHTML = this.results.secrets.map(secret => this.renderSecret(secret)).join('');
      }
    }
  }

  /**
   * Render a secret item
   */
  renderSecret(secret) {
    const severity = this.getSecretSeverity(secret.confidence);
    const confidencePercent = Math.round((secret.confidence || 0) * 100);

    return `
      <div class="secret-item severity-${severity}">
        <div class="secret-header">
          <span class="secret-type">${secret.id}</span>
          <span class="secret-confidence">${confidencePercent}%</span>
        </div>
        <div class="secret-description">${secret.description}</div>
        <div class="secret-value">
          <code>${this.truncateSecret(secret.secret)}</code>
        </div>
        <div class="secret-location">
          <span class="location-icon">📍</span>
          ${secret.source} (Line ${secret.line})
        </div>
        ${secret.contextMatches?.length ? `
          <div class="secret-context">
            <span class="context-label">Context matches:</span>
            ${secret.contextMatches.map(match => `<code>${match}</code>`).join(', ')}
          </div>
        ` : ''}
      </div>
    `;
  }

  /**
   * Update analysis tab
   */
  updateAnalysisTab() {
    // Update metrics
    const totalFunctions = this.shadowRoot.getElementById('total-functions');
    const totalVariables = this.shadowRoot.getElementById('total-variables');
    const codeComplexity = this.shadowRoot.getElementById('code-complexity');
    const totalDependencies = this.shadowRoot.getElementById('total-dependencies');

    if (totalFunctions) totalFunctions.textContent = this.results.analysis.functions.length;
    if (totalVariables) totalVariables.textContent = this.results.analysis.variables.length;
    if (codeComplexity) codeComplexity.textContent = this.results.analysis.complexity;
    if (totalDependencies) totalDependencies.textContent = this.results.analysis.dependencies.length;

    // Update framework list
    this.updateFrameworkList();

    // Update vulnerability list
    this.updateVulnerabilityList();
  }

  /**
   * Update framework detection list
   */
  updateFrameworkList() {
    const frameworkList = this.shadowRoot.getElementById('framework-list');
    if (!frameworkList) return;

    const frameworks = this.results.crawling.metadata?.detectedFrameworks || [];
    
    if (frameworks.length === 0) {
      frameworkList.innerHTML = '<div class="no-frameworks">No frameworks detected</div>';
    } else {
      frameworkList.innerHTML = frameworks.map(framework => `
        <div class="framework-item">
          <div class="framework-name">${framework.name}</div>
          <div class="framework-details">
            ${framework.version ? `<span class="framework-version">v${framework.version}</span>` : ''}
            <span class="framework-confidence">${Math.round((framework.confidence || 0) * 100)}%</span>
          </div>
        </div>
      `).join('');
    }
  }

  /**
   * Update vulnerability list
   */
  updateVulnerabilityList() {
    const vulnerabilityList = this.shadowRoot.getElementById('vulnerability-list');
    if (!vulnerabilityList) return;

    if (this.results.analysis.vulnerabilities.length === 0) {
      vulnerabilityList.innerHTML = '<div class="no-vulnerabilities">No vulnerabilities detected</div>';
    } else {
      vulnerabilityList.innerHTML = this.results.analysis.vulnerabilities.map(vuln => `
        <div class="vulnerability-item severity-${vuln.severity}">
          <div class="vulnerability-header">
            <span class="vulnerability-type">${vuln.type}</span>
            <span class="vulnerability-severity">${vuln.severity}</span>
          </div>
          <div class="vulnerability-description">${vuln.description}</div>
          <div class="vulnerability-location">
            Line ${vuln.line}: <code>${vuln.match}</code>
          </div>
        </div>
      `).join('');
    }
  }

  /**
   * Update tab badges
   */
  updateTabBadges() {
    const secretsBadge = this.shadowRoot.getElementById('secrets-badge');
    const analysisBadge = this.shadowRoot.getElementById('analysis-badge');

    if (secretsBadge) secretsBadge.textContent = this.results.secrets.length;
    if (analysisBadge) analysisBadge.textContent = this.results.analysis.vulnerabilities.length;
  }

  /**
   * Switch between tabs
   */
  switchTab(tabName) {
    // Update tab buttons
    this.shadowRoot.querySelectorAll('.tab-button').forEach(btn => {
      btn.classList.remove('active');
    });
    this.shadowRoot.querySelector(`[data-tab="${tabName}"]`).classList.add('active');

    // Update tab content
    this.shadowRoot.querySelectorAll('.tab-content').forEach(content => {
      content.classList.remove('active');
    });
    this.shadowRoot.getElementById(`${tabName}-tab`).classList.add('active');

    this.currentTab = tabName;
  }

  /**
   * Apply filters to current results
   */
  applyFilters() {
    // Implementation depends on current tab
    if (this.currentTab === 'secrets') {
      this.filterSecrets();
    } else if (this.currentTab === 'analysis') {
      this.filterAnalysis();
    }
  }

  /**
   * Filter secrets based on current filters
   */
  filterSecrets() {
    // Implementation for filtering secrets
    console.log('Filtering secrets with filters:', this.filters);
  }

  /**
   * Start real-time monitoring
   */
  startRealTimeMonitoring() {
    console.log('[Advanced Overlay] Starting real-time monitoring');
    // Implementation for real-time monitoring
  }

  /**
   * Stop real-time monitoring
   */
  stopRealTimeMonitoring() {
    console.log('[Advanced Overlay] Stopping real-time monitoring');
    // Implementation to stop monitoring
  }

  /**
   * Show visualization
   */
  showVisualization(type) {
    const canvas = this.shadowRoot.getElementById('visualization-canvas');
    if (!canvas || !this.visualizationEngine) return;

    canvas.innerHTML = '<div class="loading">Generating visualization...</div>';

    setTimeout(() => {
      const vizData = this.results.visualization?.[type.replace('-', '')];
      if (vizData) {
        this.visualizationEngine.render(canvas, type, vizData);
      } else {
        canvas.innerHTML = '<div class="error">Visualization data not available</div>';
      }
    }, 500);
  }

  /**
   * Export results
   */
  exportResults() {
    const exportData = {
      metadata: {
        url: window.location.href,
        timestamp: new Date().toISOString(),
        version: '2.0.0'
      },
      crawling: this.results.crawling,
      secrets: this.results.secrets,
      analysis: this.results.analysis,
      patterns: this.results.patterns
    };

    const blob = new Blob([JSON.stringify(exportData, null, 2)], {
      type: 'application/json'
    });

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jsrecon-advanced-${window.location.hostname}-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    this.log('info', 'Results exported successfully');
  }

  /**
   * Refresh analysis
   */
  async refresh() {
    this.log('info', 'Refreshing analysis...');
    this.updateStatus('Refreshing...');
    await this.startAnalysis();
  }

  /**
   * Update status
   */
  updateStatus(status) {
    const statusText = this.shadowRoot.getElementById('status-text');
    const scanStatus = this.shadowRoot.getElementById('scan-status');
    
    if (statusText) statusText.textContent = status;
    if (scanStatus) scanStatus.textContent = status;
  }

  /**
   * Update progress
   */
  updateProgress(percentage, details) {
    const progressFill = this.shadowRoot.getElementById('progress-fill');
    const progressPercentage = this.shadowRoot.getElementById('progress-percentage');
    const progressDetails = this.shadowRoot.getElementById('progress-details');

    if (progressFill) progressFill.style.width = `${percentage}%`;
    if (progressPercentage) progressPercentage.textContent = `${percentage}%`;
    if (progressDetails) progressDetails.textContent = details;
  }

  /**
   * Log a message
   */
  log(level, message) {
    const logsContainer = this.shadowRoot.getElementById('logs-container');
    if (!logsContainer) return;

    const logEntry = document.createElement('div');
    logEntry.className = `log-entry ${level}`;
    logEntry.innerHTML = `
      <span class="log-time">${new Date().toLocaleTimeString()}</span>
      <span class="log-level">${level.toUpperCase()}</span>
      <span class="log-message">${message}</span>
    `;

    logsContainer.appendChild(logEntry);
    logsContainer.scrollTop = logsContainer.scrollHeight;
  }

  /**
   * Utility functions
   */
  getSeverityScore(severity) {
    const scores = { high: 10, medium: 5, low: 1 };
    return scores[severity] || 0;
  }

  getSecretSeverity(confidence) {
    if (confidence >= 0.8) return 'high';
    if (confidence >= 0.5) return 'medium';
    return 'low';
  }

  truncateSecret(secret, maxLength = 50) {
    return secret.length > maxLength ? 
      `${secret.substring(0, maxLength)}...` : 
      secret;
  }

  /**
   * Destroy the overlay
   */
  destroy() {
    const overlay = document.getElementById(this.overlayId);
    if (overlay) {
      overlay.remove();
    }

    if (this.crawlerEngine) {
      this.crawlerEngine.stop();
    }

    console.log('[Advanced Overlay] Destroyed');
  }
}

// Initialize the advanced overlay when the script is loaded
(async function() {
  const overlay = new AdvancedOverlay();
  await overlay.initialize();
})();