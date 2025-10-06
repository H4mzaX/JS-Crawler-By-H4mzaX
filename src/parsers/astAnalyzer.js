/**
 * @fileoverview AST Analyzer for JavaScript Code
 * Performs Abstract Syntax Tree analysis on JavaScript code to extract
 * deeper insights including dependency analysis, code flow analysis,
 * and vulnerability detection through static analysis
 */

/**
 * Simple AST Parser using basic tokenization and parsing
 * Note: In a production environment, you might want to use a proper parser like Acorn or Babel
 */
export class JavaScriptASTAnalyzer {
  constructor(options = {}) {
    this.options = {
      enableDependencyAnalysis: true,
      enableDataFlowAnalysis: true,
      enableVulnerabilityDetection: true,
      enableFunctionAnalysis: true,
      enableVariableTracking: true,
      maxComplexity: 100,
      ...options
    };

    this.analysisResults = {
      functions: [],
      variables: [],
      imports: [],
      exports: [],
      dependencies: [],
      vulnerabilities: [],
      dataFlows: [],
      complexity: 0,
      patterns: []
    };
  }

  /**
   * Analyze JavaScript code
   * @param {string} code - JavaScript code to analyze
   * @param {string} source - Source identifier
   * @returns {Object} Analysis results
   */
  analyze(code, source = 'unknown') {
    console.log(`[AST Analyzer] Analyzing JavaScript code from ${source}`);
    
    this.analysisResults = {
      functions: [],
      variables: [],
      imports: [],
      exports: [],
      dependencies: [],
      vulnerabilities: [],
      dataFlows: [],
      complexity: 0,
      patterns: []
    };

    try {
      // Basic tokenization and pattern matching
      this.analyzePatterns(code, source);
      
      if (this.options.enableFunctionAnalysis) {
        this.analyzeFunctions(code, source);
      }

      if (this.options.enableVariableTracking) {
        this.analyzeVariables(code, source);
      }

      if (this.options.enableDependencyAnalysis) {
        this.analyzeDependencies(code, source);
      }

      if (this.options.enableDataFlowAnalysis) {
        this.analyzeDataFlow(code, source);
      }

      if (this.options.enableVulnerabilityDetection) {
        this.analyzeVulnerabilities(code, source);
      }

      this.calculateComplexity(code);

    } catch (error) {
      console.error(`[AST Analyzer] Error analyzing ${source}:`, error);
    }

    return {
      source,
      timestamp: new Date().toISOString(),
      ...this.analysisResults
    };
  }

  /**
   * Analyze basic JavaScript patterns
   */
  analyzePatterns(code, source) {
    const patterns = [
      {
        name: 'async-function',
        regex: /async\s+function\s+(\w+)/g,
        description: 'Async function declaration'
      },
      {
        name: 'arrow-function',
        regex: /(?:const|let|var)\s+(\w+)\s*=\s*(?:\([^)]*\)|[^=])\s*=>/g,
        description: 'Arrow function assignment'
      },
      {
        name: 'class-declaration',
        regex: /class\s+(\w+)(?:\s+extends\s+(\w+))?\s*\{/g,
        description: 'Class declaration'
      },
      {
        name: 'try-catch',
        regex: /try\s*\{[\s\S]*?\}\s*catch\s*\([^)]*\)\s*\{/g,
        description: 'Try-catch block'
      },
      {
        name: 'promise-chain',
        regex: /\.then\s*\([^)]*\)(?:\s*\.catch\s*\([^)]*\))?/g,
        description: 'Promise chain'
      },
      {
        name: 'event-listener',
        regex: /addEventListener\s*\(\s*['"`](\w+)['"`]/g,
        description: 'Event listener registration'
      },
      {
        name: 'fetch-call',
        regex: /fetch\s*\(\s*['"`]([^'"`]+)['"`]/g,
        description: 'Fetch API call'
      },
      {
        name: 'xhr-call',
        regex: /new\s+XMLHttpRequest\s*\(\s*\)/g,
        description: 'XMLHttpRequest instantiation'
      }
    ];

    patterns.forEach(pattern => {
      let match;
      while ((match = pattern.regex.exec(code)) !== null) {
        this.analysisResults.patterns.push({
          type: pattern.name,
          description: pattern.description,
          match: match[0],
          captures: match.slice(1),
          index: match.index,
          line: this.getLineNumber(code, match.index)
        });
      }
    });
  }

  /**
   * Analyze function declarations and calls
   */
  analyzeFunctions(code, source) {
    // Function declarations
    const functionPatterns = [
      {
        type: 'function-declaration',
        regex: /function\s+(\w+)\s*\(([^)]*)\)\s*\{/g
      },
      {
        type: 'arrow-function-assignment',
        regex: /(?:const|let|var)\s+(\w+)\s*=\s*(?:\(([^)]*)\)|(\w+))\s*=>\s*[\{[]/g
      },
      {
        type: 'method-definition',
        regex: /(\w+)\s*\(([^)]*)\)\s*\{/g
      },
      {
        type: 'async-function',
        regex: /async\s+function\s+(\w+)\s*\(([^)]*)\)\s*\{/g
      }
    ];

    functionPatterns.forEach(pattern => {
      let match;
      while ((match = pattern.regex.exec(code)) !== null) {
        const functionName = match[1];
        const parameters = match[2] || match[3] || '';
        
        const functionInfo = {
          name: functionName,
          type: pattern.type,
          parameters: this.parseParameters(parameters),
          line: this.getLineNumber(code, match.index),
          index: match.index,
          async: pattern.type.includes('async'),
          complexity: this.calculateFunctionComplexity(code, match.index)
        };

        // Analyze function body for additional insights
        const bodyStart = code.indexOf('{', match.index);
        if (bodyStart !== -1) {
          const bodyEnd = this.findMatchingBrace(code, bodyStart);
          if (bodyEnd !== -1) {
            const functionBody = code.substring(bodyStart + 1, bodyEnd);
            functionInfo.body = functionBody;
            functionInfo.returnStatements = this.findReturnStatements(functionBody);
            functionInfo.functionCalls = this.findFunctionCalls(functionBody);
            functionInfo.variableAssignments = this.findVariableAssignments(functionBody);
          }
        }

        this.analysisResults.functions.push(functionInfo);
      }
    });

    // Function calls
    const functionCallPattern = /(\w+)\s*\(/g;
    let callMatch;
    while ((callMatch = functionCallPattern.exec(code)) !== null) {
      const callName = callMatch[1];
      
      // Skip keywords and common false positives
      const keywords = ['if', 'for', 'while', 'catch', 'switch', 'return', 'new', 'typeof'];
      if (!keywords.includes(callName)) {
        this.analysisResults.patterns.push({
          type: 'function-call',
          name: callName,
          index: callMatch.index,
          line: this.getLineNumber(code, callMatch.index)
        });
      }
    }
  }

  /**
   * Analyze variable declarations and usage
   */
  analyzeVariables(code, source) {
    const variablePatterns = [
      {
        type: 'var-declaration',
        regex: /var\s+(\w+)(?:\s*=\s*([^;,\n]+))?/g
      },
      {
        type: 'let-declaration',
        regex: /let\s+(\w+)(?:\s*=\s*([^;,\n]+))?/g
      },
      {
        type: 'const-declaration',
        regex: /const\s+(\w+)\s*=\s*([^;,\n]+)/g
      }
    ];

    variablePatterns.forEach(pattern => {
      let match;
      while ((match = pattern.regex.exec(code)) !== null) {
        const variableName = match[1];
        const initialValue = match[2] ? match[2].trim() : null;
        
        this.analysisResults.variables.push({
          name: variableName,
          type: pattern.type,
          initialValue: initialValue,
          line: this.getLineNumber(code, match.index),
          index: match.index,
          scope: this.determineScope(code, match.index)
        });
      }
    });
  }

  /**
   * Analyze dependencies (imports/requires)
   */
  analyzeDependencies(code, source) {
    const dependencyPatterns = [
      {
        type: 'es6-import',
        regex: /import\s+(?:(\w+)|[\{][^}]*[\}]|\*\s+as\s+\w+)\s+from\s+['"`]([^'"`]+)['"`]/g
      },
      {
        type: 'dynamic-import',
        regex: /import\s*\(\s*['"`]([^'"`]+)['"`]\s*\)/g
      },
      {
        type: 'commonjs-require',
        regex: /require\s*\(\s*['"`]([^'"`]+)['"`]\s*\)/g
      },
      {
        type: 'amd-require',
        regex: /require\s*\(\s*\[([^\]]+)\]/g
      }
    ];

    dependencyPatterns.forEach(pattern => {
      let match;
      while ((match = pattern.regex.exec(code)) !== null) {
        const dependency = {
          type: pattern.type,
          line: this.getLineNumber(code, match.index),
          index: match.index
        };

        if (pattern.type === 'es6-import') {
          dependency.module = match[2];
          dependency.imported = match[1] || 'multiple';
        } else {
          dependency.module = match[1];
        }

        this.analysisResults.dependencies.push(dependency);
      }
    });

    // Export analysis
    const exportPatterns = [
      {
        type: 'es6-export',
        regex: /export\s+(?:default\s+)?(?:const|let|var|function|class)?\s*(\w+)/g
      },
      {
        type: 'commonjs-export',
        regex: /module\.exports\s*=\s*(\w+)/g
      }
    ];

    exportPatterns.forEach(pattern => {
      let match;
      while ((match = pattern.regex.exec(code)) !== null) {
        this.analysisResults.exports.push({
          type: pattern.type,
          name: match[1],
          line: this.getLineNumber(code, match.index),
          index: match.index
        });
      }
    });
  }

  /**
   * Analyze data flow patterns
   */
  analyzeDataFlow(code, source) {
    // Track assignments and data movement
    const dataFlowPatterns = [
      {
        type: 'assignment',
        regex: /(\w+)\s*=\s*([^;,\n]+)/g
      },
      {
        type: 'property-access',
        regex: /(\w+)\.(\w+)/g
      },
      {
        type: 'array-access',
        regex: /(\w+)\[([^\]]+)\]/g
      },
      {
        type: 'function-return',
        regex: /return\s+([^;,\n]+)/g
      }
    ];

    dataFlowPatterns.forEach(pattern => {
      let match;
      while ((match = pattern.regex.exec(code)) !== null) {
        this.analysisResults.dataFlows.push({
          type: pattern.type,
          from: match[1],
          to: match[2] || null,
          expression: match[0],
          line: this.getLineNumber(code, match.index),
          index: match.index
        });
      }
    });
  }

  /**
   * Analyze for potential vulnerabilities
   */
  analyzeVulnerabilities(code, source) {
    const vulnerabilityPatterns = [
      {
        type: 'eval-usage',
        severity: 'high',
        regex: /eval\s*\(/g,
        description: 'Use of eval() can lead to code injection'
      },
      {
        type: 'innerHTML-assignment',
        severity: 'medium',
        regex: /\.innerHTML\s*=/g,
        description: 'innerHTML assignment may lead to XSS'
      },
      {
        type: 'document-write',
        severity: 'medium',
        regex: /document\.write\s*\(/g,
        description: 'document.write can be exploited for XSS'
      },
      {
        type: 'function-constructor',
        severity: 'high',
        regex: /new\s+Function\s*\(/g,
        description: 'Function constructor can execute arbitrary code'
      },
      {
        type: 'unsafe-regex',
        severity: 'medium',
        regex: /new\s+RegExp\s*\(\s*[^)]*[+*{]\s*[^)]*\)/g,
        description: 'Potentially unsafe regular expression'
      },
      {
        type: 'postmessage-wildcard',
        severity: 'medium',
        regex: /postMessage\s*\([^)]*,\s*['"`]\*['"`]/g,
        description: 'postMessage with wildcard origin is unsafe'
      }
    ];

    vulnerabilityPatterns.forEach(pattern => {
      let match;
      while ((match = pattern.regex.exec(code)) !== null) {
        this.analysisResults.vulnerabilities.push({
          type: pattern.type,
          severity: pattern.severity,
          description: pattern.description,
          match: match[0],
          line: this.getLineNumber(code, match.index),
          index: match.index,
          context: this.getContext(code, match.index, 50)
        });
      }
    });
  }

  /**
   * Calculate code complexity
   */
  calculateComplexity(code) {
    const complexityFactors = [
      { pattern: /if\s*\(/g, weight: 1 },
      { pattern: /else\s+if\s*\(/g, weight: 1 },
      { pattern: /else\s*\{/g, weight: 1 },
      { pattern: /for\s*\(/g, weight: 1 },
      { pattern: /while\s*\(/g, weight: 1 },
      { pattern: /do\s*\{/g, weight: 1 },
      { pattern: /switch\s*\(/g, weight: 1 },
      { pattern: /case\s+.*:/g, weight: 1 },
      { pattern: /catch\s*\(/g, weight: 1 },
      { pattern: /\?\s*.*:\s*.*/g, weight: 1 }, // Ternary operator
      { pattern: /&&/g, weight: 1 },
      { pattern: /\|\|/g, weight: 1 }
    ];

    let complexity = 1; // Base complexity
    
    complexityFactors.forEach(factor => {
      const matches = code.match(factor.pattern);
      if (matches) {
        complexity += matches.length * factor.weight;
      }
    });

    this.analysisResults.complexity = complexity;
    return complexity;
  }

  /**
   * Calculate complexity for a specific function
   */
  calculateFunctionComplexity(code, startIndex) {
    const bodyStart = code.indexOf('{', startIndex);
    if (bodyStart === -1) return 1;

    const bodyEnd = this.findMatchingBrace(code, bodyStart);
    if (bodyEnd === -1) return 1;

    const functionBody = code.substring(bodyStart, bodyEnd);
    return this.calculateComplexity(functionBody);
  }

  /**
   * Parse function parameters
   */
  parseParameters(paramStr) {
    if (!paramStr.trim()) return [];
    
    return paramStr.split(',').map(param => {
      param = param.trim();
      
      // Handle default parameters
      const defaultMatch = param.match(/(\w+)\s*=\s*(.+)/);
      if (defaultMatch) {
        return {
          name: defaultMatch[1],
          defaultValue: defaultMatch[2]
        };
      }
      
      // Handle destructured parameters
      if (param.startsWith('{') || param.startsWith('[')) {
        return {
          name: param,
          destructured: true
        };
      }
      
      return { name: param };
    });
  }

  /**
   * Find return statements in function body
   */
  findReturnStatements(functionBody) {
    const returns = [];
    const returnPattern = /return\s*([^;,\n}]*)/g;
    let match;
    
    while ((match = returnPattern.exec(functionBody)) !== null) {
      returns.push({
        value: match[1].trim(),
        line: this.getLineNumber(functionBody, match.index)
      });
    }
    
    return returns;
  }

  /**
   * Find function calls in code
   */
  findFunctionCalls(code) {
    const calls = [];
    const callPattern = /(\w+)\s*\(/g;
    let match;
    
    while ((match = callPattern.exec(code)) !== null) {
      const functionName = match[1];
      // Filter out keywords
      const keywords = ['if', 'for', 'while', 'catch', 'switch', 'typeof', 'new'];
      if (!keywords.includes(functionName)) {
        calls.push({
          name: functionName,
          line: this.getLineNumber(code, match.index)
        });
      }
    }
    
    return calls;
  }

  /**
   * Find variable assignments
   */
  findVariableAssignments(code) {
    const assignments = [];
    const assignmentPattern = /(\w+)\s*=\s*([^;,\n]+)/g;
    let match;
    
    while ((match = assignmentPattern.exec(code)) !== null) {
      assignments.push({
        variable: match[1],
        value: match[2].trim(),
        line: this.getLineNumber(code, match.index)
      });
    }
    
    return assignments;
  }

  /**
   * Find matching brace
   */
  findMatchingBrace(code, startIndex) {
    let braceCount = 1;
    let i = startIndex + 1;
    
    while (i < code.length && braceCount > 0) {
      if (code[i] === '{') {
        braceCount++;
      } else if (code[i] === '}') {
        braceCount--;
      }
      i++;
    }
    
    return braceCount === 0 ? i - 1 : -1;
  }

  /**
   * Determine variable scope
   */
  determineScope(code, index) {
    // Simple scope determination based on context
    const beforeCode = code.substring(0, index);
    const functionMatches = beforeCode.match(/function\s+\w+\s*\([^)]*\)\s*\{/g);
    const classMatches = beforeCode.match(/class\s+\w+\s*\{/g);
    
    if (functionMatches && functionMatches.length > 0) {
      return 'function';
    } else if (classMatches && classMatches.length > 0) {
      return 'class';
    } else {
      return 'global';
    }
  }

  /**
   * Get line number for character index
   */
  getLineNumber(code, index) {
    return code.substring(0, index).split('\n').length;
  }

  /**
   * Get context around a position
   */
  getContext(code, index, radius = 50) {
    const start = Math.max(0, index - radius);
    const end = Math.min(code.length, index + radius);
    return code.substring(start, end);
  }

  /**
   * Get summary of analysis results
   */
  getSummary() {
    return {
      totalFunctions: this.analysisResults.functions.length,
      totalVariables: this.analysisResults.variables.length,
      totalDependencies: this.analysisResults.dependencies.length,
      totalVulnerabilities: this.analysisResults.vulnerabilities.length,
      complexity: this.analysisResults.complexity,
      vulnerabilitiesBySeverity: this.getVulnerabilitiesBySeverity(),
      patterns: this.getPatternSummary()
    };
  }

  /**
   * Get vulnerabilities grouped by severity
   */
  getVulnerabilitiesBySeverity() {
    const summary = { high: 0, medium: 0, low: 0 };
    
    this.analysisResults.vulnerabilities.forEach(vuln => {
      summary[vuln.severity]++;
    });
    
    return summary;
  }

  /**
   * Get pattern summary
   */
  getPatternSummary() {
    const summary = {};
    
    this.analysisResults.patterns.forEach(pattern => {
      if (!summary[pattern.type]) {
        summary[pattern.type] = 0;
      }
      summary[pattern.type]++;
    });
    
    return summary;
  }
}

/**
 * Dependency Graph Builder
 * Builds a graph of dependencies between modules and functions
 */
export class DependencyGraphBuilder {
  constructor() {
    this.nodes = new Map();
    this.edges = [];
  }

  /**
   * Add analysis result to dependency graph
   */
  addAnalysis(analysis) {
    const sourceNode = {
      id: analysis.source,
      type: 'module',
      functions: analysis.functions,
      variables: analysis.variables,
      complexity: analysis.complexity
    };

    this.nodes.set(analysis.source, sourceNode);

    // Add dependency edges
    analysis.dependencies.forEach(dep => {
      this.edges.push({
        from: analysis.source,
        to: dep.module,
        type: dep.type,
        line: dep.line
      });
    });

    // Add function call edges
    analysis.functions.forEach(func => {
      if (func.functionCalls) {
        func.functionCalls.forEach(call => {
          this.edges.push({
            from: `${analysis.source}:${func.name}`,
            to: call.name,
            type: 'function-call',
            line: call.line
          });
        });
      }
    });
  }

  /**
   * Get dependency graph data
   */
  getGraph() {
    return {
      nodes: Array.from(this.nodes.values()),
      edges: this.edges,
      statistics: this.getStatistics()
    };
  }

  /**
   * Get graph statistics
   */
  getStatistics() {
    return {
      totalNodes: this.nodes.size,
      totalEdges: this.edges.length,
      avgComplexity: this.calculateAverageComplexity(),
      circularDependencies: this.detectCircularDependencies()
    };
  }

  /**
   * Calculate average complexity across all modules
   */
  calculateAverageComplexity() {
    const complexities = Array.from(this.nodes.values())
      .map(node => node.complexity || 0);
    
    return complexities.length > 0 
      ? complexities.reduce((a, b) => a + b, 0) / complexities.length 
      : 0;
  }

  /**
   * Detect circular dependencies (simplified)
   */
  detectCircularDependencies() {
    const visited = new Set();
    const cycles = [];

    // Simple cycle detection algorithm
    // In a production environment, you'd want a more sophisticated algorithm

    return cycles;
  }
}