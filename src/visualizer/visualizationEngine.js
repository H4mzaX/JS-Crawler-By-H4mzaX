/**
 * @fileoverview Visualization Engine for JS Crawler By H4mzaX Advanced
 * Provides various visualization types for security analysis data
 */

export class VisualizationEngine {
  constructor(options = {}) {
    this.options = {
      theme: 'dark',
      colors: {
        high: '#f44336',    // Red for high severity
        medium: '#ff9800',  // Orange for medium severity  
        low: '#ffeb3b',     // Yellow for low severity
        info: '#2196f3',    // Blue for informational
        success: '#4caf50'  // Green for success/safe
      },
      ...options
    };
  }

  /**
   * Render a visualization in the given container
   * @param {HTMLElement} container - Container element
   * @param {string} type - Visualization type
   * @param {*} data - Data to visualize
   */
  render(container, type, data) {
    container.innerHTML = '';
    container.className = `visualization-container ${type}`;

    switch (type) {
      case 'dependency-graph':
        this.renderDependencyGraph(container, data);
        break;
      case 'security-heatmap':
        this.renderSecurityHeatmap(container, data);
        break;
      case 'timeline':
        this.renderTimeline(container, data);
        break;
      case 'network-map':
        this.renderNetworkMap(container, data);
        break;
      default:
        container.innerHTML = '<div class="error">Unknown visualization type</div>';
    }
  }

  /**
   * Render dependency graph
   */
  renderDependencyGraph(container, data) {
    const { nodes = [], edges = [], statistics = {} } = data;

    const html = `
      <div class="graph-header">
        <h3>Dependency Graph</h3>
        <div class="graph-stats">
          <span>Nodes: ${nodes.length}</span>
          <span>Edges: ${edges.length}</span>
          <span>Avg Complexity: ${Math.round(statistics.avgComplexity || 0)}</span>
        </div>
      </div>
      <div class="graph-content">
        <svg class="dependency-graph" width="100%" height="400">
          ${this.generateGraphSVG(nodes, edges)}
        </svg>
        <div class="graph-legend">
          <div class="legend-item">
            <span class="legend-color module"></span>
            <span>Modules</span>
          </div>
          <div class="legend-item">
            <span class="legend-color dependency"></span>
            <span>Dependencies</span>
          </div>
        </div>
      </div>
    `;

    container.innerHTML = html;
  }

  /**
   * Generate SVG for dependency graph
   */
  generateGraphSVG(nodes, edges) {
    const width = 800;
    const height = 400;
    const centerX = width / 2;
    const centerY = height / 2;

    // Simple circular layout
    const nodeElements = nodes.map((node, index) => {
      const angle = (index / nodes.length) * 2 * Math.PI;
      const radius = Math.min(width, height) * 0.3;
      const x = centerX + radius * Math.cos(angle);
      const y = centerY + radius * Math.sin(angle);

      return `
        <circle cx="${x}" cy="${y}" r="${node.size || 8}" 
                fill="${node.color || this.options.colors.info}"
                stroke="#333" stroke-width="2">
          <title>${node.id} (${node.type})</title>
        </circle>
        <text x="${x}" y="${y + 20}" text-anchor="middle" 
              fill="#fff" font-size="10" font-family="monospace">
          ${node.id.length > 12 ? node.id.substring(0, 12) + '...' : node.id}
        </text>
      `;
    }).join('');

    const edgeElements = edges.slice(0, 20).map(edge => {
      const fromIndex = nodes.findIndex(n => n.id === edge.from);
      const toIndex = nodes.findIndex(n => n.id === edge.to);
      
      if (fromIndex === -1 || toIndex === -1) return '';

      const fromAngle = (fromIndex / nodes.length) * 2 * Math.PI;
      const toAngle = (toIndex / nodes.length) * 2 * Math.PI;
      const radius = Math.min(width, height) * 0.3;
      
      const x1 = centerX + radius * Math.cos(fromAngle);
      const y1 = centerY + radius * Math.sin(fromAngle);
      const x2 = centerX + radius * Math.cos(toAngle);
      const y2 = centerY + radius * Math.sin(toAngle);

      return `
        <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"
              stroke="#666" stroke-width="1" opacity="0.7">
          <title>${edge.from} → ${edge.to}</title>
        </line>
      `;
    }).join('');

    return edgeElements + nodeElements;
  }

  /**
   * Render security heatmap
   */
  renderSecurityHeatmap(container, data) {
    const html = `
      <div class="heatmap-header">
        <h3>Security Heatmap</h3>
        <div class="heatmap-controls">
          <label>
            <input type="checkbox" checked> Show Vulnerabilities
          </label>
          <label>
            <input type="checkbox" checked> Show Secrets
          </label>
        </div>
      </div>
      <div class="heatmap-content">
        <div class="heatmap-grid">
          ${this.generateHeatmapGrid(data)}
        </div>
        <div class="heatmap-legend">
          <div class="legend-title">Severity</div>
          <div class="legend-gradient">
            <span class="legend-label">Low</span>
            <div class="gradient-bar"></div>
            <span class="legend-label">High</span>
          </div>
        </div>
      </div>
    `;

    container.innerHTML = html;
  }

  /**
   * Generate heatmap grid
   */
  generateHeatmapGrid(data) {
    if (!data || data.length === 0) {
      return '<div class="no-data">No security data to visualize</div>';
    }

    // Group data by line numbers
    const lineGroups = {};
    data.forEach(item => {
      const line = Math.floor(item.x / 10) * 10; // Group by 10s
      if (!lineGroups[line]) lineGroups[line] = [];
      lineGroups[line].push(item);
    });

    return Object.entries(lineGroups)
      .sort(([a], [b]) => parseInt(a) - parseInt(b))
      .slice(0, 20) // Limit to first 20 groups
      .map(([line, items]) => {
        const severity = items.reduce((max, item) => {
          const score = item.type === 'vulnerability' ? 
            this.getSeverityScore(item.severity) :
            item.confidence * 10;
          return Math.max(max, score);
        }, 0);

        const color = this.getHeatmapColor(severity / 10);
        const count = items.length;

        return `
          <div class="heatmap-cell" style="background-color: ${color}"
               title="Line ${line}: ${count} issue(s)">
            <span class="cell-line">L${line}</span>
            <span class="cell-count">${count}</span>
          </div>
        `;
      }).join('');
  }

  /**
   * Render timeline
   */
  renderTimeline(container, data) {
    const html = `
      <div class="timeline-header">
        <h3>Security Timeline</h3>
        <div class="timeline-stats">
          <span>Total Events: ${data.length}</span>
        </div>
      </div>
      <div class="timeline-content">
        <div class="timeline-track">
          ${this.generateTimelineEvents(data)}
        </div>
      </div>
    `;

    container.innerHTML = html;
  }

  /**
   * Generate timeline events
   */
  generateTimelineEvents(data) {
    if (!data || data.length === 0) {
      return '<div class="no-events">No events to display</div>';
    }

    const sortedEvents = [...data].sort((a, b) => a.time - b.time);
    const startTime = sortedEvents[0].time;
    const endTime = sortedEvents[sortedEvents.length - 1].time;
    const timeRange = endTime - startTime || 1;

    return sortedEvents.map(event => {
      const position = ((event.time - startTime) / timeRange) * 100;
      const color = this.getEventColor(event.type, event.severity);

      return `
        <div class="timeline-event" style="left: ${position}%">
          <div class="event-marker" style="background-color: ${color}"></div>
          <div class="event-popup">
            <div class="event-title">${event.event}</div>
            <div class="event-details">${event.details}</div>
            <div class="event-time">${new Date(event.time).toLocaleTimeString()}</div>
          </div>
        </div>
      `;
    }).join('');
  }

  /**
   * Render network map
   */
  renderNetworkMap(container, data) {
    const { nodes = [], edges = [] } = data;

    const html = `
      <div class="network-header">
        <h3>Network Map</h3>
        <div class="network-stats">
          <span>Domains: ${nodes.filter(n => n.type === 'domain').length}</span>
          <span>Subdomains: ${nodes.filter(n => n.type === 'subdomain').length}</span>
        </div>
      </div>
      <div class="network-content">
        <svg class="network-map" width="100%" height="400">
          ${this.generateNetworkSVG(nodes, edges)}
        </svg>
      </div>
    `;

    container.innerHTML = html;
  }

  /**
   * Generate network SVG
   */
  generateNetworkSVG(nodes, edges) {
    const width = 800;
    const height = 400;
    const centerX = width / 2;
    const centerY = height / 2;

    // Position main domain in center
    const domainNodes = nodes.filter(n => n.type === 'domain');
    const subdomainNodes = nodes.filter(n => n.type === 'subdomain');

    let svg = '';

    // Draw edges first
    edges.forEach(edge => {
      const from = nodes.find(n => n.id === edge.from);
      const to = nodes.find(n => n.id === edge.to);
      
      if (from && to) {
        const fromX = from.type === 'domain' ? centerX : centerX + Math.random() * 200 - 100;
        const fromY = from.type === 'domain' ? centerY : centerY + Math.random() * 200 - 100;
        const toX = to.type === 'domain' ? centerX : centerX + Math.random() * 200 - 100;
        const toY = to.type === 'domain' ? centerY : centerY + Math.random() * 200 - 100;

        svg += `
          <line x1="${fromX}" y1="${fromY}" x2="${toX}" y2="${toY}"
                stroke="#666" stroke-width="1" opacity="0.5"/>
        `;
      }
    });

    // Draw domain nodes
    domainNodes.forEach(node => {
      svg += `
        <circle cx="${centerX}" cy="${centerY}" r="${node.size || 15}"
                fill="${node.color || this.options.colors.success}"
                stroke="#333" stroke-width="2">
          <title>${node.id}</title>
        </circle>
        <text x="${centerX}" y="${centerY + 25}" text-anchor="middle"
              fill="#fff" font-size="12" font-family="monospace">
          ${node.id}
        </text>
      `;
    });

    // Draw subdomain nodes in a circle around the main domain
    subdomainNodes.slice(0, 8).forEach((node, index) => {
      const angle = (index / 8) * 2 * Math.PI;
      const radius = 120;
      const x = centerX + radius * Math.cos(angle);
      const y = centerY + radius * Math.sin(angle);

      svg += `
        <circle cx="${x}" cy="${y}" r="${node.size || 8}"
                fill="${node.color || this.options.colors.info}"
                stroke="#333" stroke-width="1">
          <title>${node.id}</title>
        </circle>
        <text x="${x}" y="${y + 20}" text-anchor="middle"
              fill="#fff" font-size="10" font-family="monospace">
          ${node.id.length > 15 ? node.id.substring(0, 15) + '...' : node.id}
        </text>
      `;
    });

    return svg;
  }

  /**
   * Get heatmap color based on intensity
   */
  getHeatmapColor(intensity) {
    const normalizedIntensity = Math.max(0, Math.min(1, intensity));
    
    if (normalizedIntensity < 0.3) {
      return `rgba(76, 175, 80, ${0.3 + normalizedIntensity * 0.4})`; // Green to yellow
    } else if (normalizedIntensity < 0.7) {
      return `rgba(255, 152, 0, ${0.4 + normalizedIntensity * 0.4})`; // Yellow to orange
    } else {
      return `rgba(244, 67, 54, ${0.5 + normalizedIntensity * 0.5})`; // Orange to red
    }
  }

  /**
   * Get event color based on type and severity
   */
  getEventColor(type, severity) {
    if (type === 'security') {
      const severityColors = {
        high: this.options.colors.high,
        medium: this.options.colors.medium,
        low: this.options.colors.low
      };
      return severityColors[severity] || this.options.colors.info;
    }
    
    return this.options.colors.info;
  }

  /**
   * Get severity score (0-10)
   */
  getSeverityScore(severity) {
    const scores = { high: 10, medium: 5, low: 1 };
    return scores[severity] || 0;
  }
}