/**
 * @fileoverview Advanced Rules Engine for JS Crawler By H4mzaX
 * Enhanced secret detection rules with improved patterns, context analysis,
 * and advanced fingerprinting techniques
 */

// Import original rules as base
import { secretRules as baseSecretRules } from './baseRules.js';

/**
 * Advanced secret detection rules with enhanced patterns and context awareness
 */
export const advancedSecretRules = [
  // Enhanced API Key Detection
  {
    id: "advanced-api-key-detection",
    description: "Advanced API key detection with context analysis",
    regex: /(?:^|[^a-zA-Z0-9])([a-zA-Z0-9_-]{20,50})(?:[^a-zA-Z0-9]|$)/g,
    entropy: 3.5,
    group: 1,
    contextPatterns: [
      /(?:api[_-]?key|apikey|key|token)/i,
      /(?:secret|password|pass|auth)/i,
      /(?:bearer|authorization|x-api-key)/i
    ],
    validationRules: [
      (match) => match.length >= 20,
      (match) => /[a-zA-Z]/.test(match) && /[0-9]/.test(match),
      (match) => !/^[0-9]+$/.test(match) // Not just numbers
    ]
  },

  // Enhanced JWT Detection
  {
    id: "enhanced-jwt-token",
    description: "Enhanced JWT token detection with validation",
    regex: /\b(eyJ[A-Za-z0-9_-]*\.eyJ[A-Za-z0-9_-]*\.(?:[A-Za-z0-9_-]*)?)\b/g,
    entropy: 4.0,
    group: 1,
    validationRules: [
      (match) => {
        try {
          const parts = match.split('.');
          return parts.length === 3 && 
                 parts[0].startsWith('eyJ') && 
                 parts[1].startsWith('eyJ');
        } catch {
          return false;
        }
      }
    ],
    decoder: (match) => {
      try {
        const parts = match.split('.');
        const header = JSON.parse(atob(parts[0].replace(/-/g, '+').replace(/_/g, '/')));
        const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
        return { header, payload, raw: match };
      } catch {
        return { raw: match };
      }
    }
  },

  // Base64 Encoded Secrets
  {
    id: "base64-encoded-secrets",
    description: "Base64 encoded secrets with high entropy",
    regex: /(?:^|[^a-zA-Z0-9+\/])[A-Za-z0-9+\/]{40,}={0,2}(?:[^a-zA-Z0-9+\/]|$)/g,
    entropy: 4.2,
    group: 0,
    validationRules: [
      (match) => {
        try {
          const decoded = atob(match);
          return decoded.length > 10 && /[a-zA-Z]/.test(decoded);
        } catch {
          return false;
        }
      }
    ],
    decoder: (match) => {
      try {
        return { decoded: atob(match), raw: match };
      } catch {
        return { raw: match };
      }
    }
  },

  // Enhanced Database Connection Strings
  {
    id: "enhanced-database-connection-string",
    description: "Enhanced database connection string detection",
    regex: /((?:mongodb|mysql|postgresql|redis|sqlite):\/\/[^;]+(?:;[^;]*)*|(?:server|host)=[^;]+(?:;[^;]*)*(?:database|db)=[^;]+)/gi,
    entropy: 3.0,
    group: 1,
    contextPatterns: [
      /(?:connection|conn|database|db)[_-]?(?:string|str|url)/i,
      /(?:dsn|data[_-]?source)/i
    ]
  },

  // Cloud Provider Credentials
  {
    id: "gcp-service-account-key",
    description: "Google Cloud Platform service account key",
    regex: /"type":\s*"service_account"[^}]*"private_key":\s*"[^"]*"/gi,
    entropy: 4.5,
    group: 0
  },

  {
    id: "azure-storage-key",
    description: "Azure Storage Account Key",
    regex: /(?:DefaultEndpointsProtocol=https?;AccountName=[^;]+;AccountKey=)([A-Za-z0-9+\/=]{88})/gi,
    entropy: 4.0,
    group: 1
  },

  // Enhanced OAuth & Social Media
  {
    id: "facebook-access-token-advanced",
    description: "Advanced Facebook access token detection",
    regex: /EAA[A-Za-z0-9]{100,}/g,
    entropy: 4.0,
    group: 0,
    contextPatterns: [
      /facebook|fb|meta/i,
      /access[_-]?token/i
    ]
  },

  {
    id: "twitter-bearer-token",
    description: "Twitter Bearer Token",
    regex: /AAAAAAAAAAAAAAAAAAAAAA[A-Za-z0-9%]+/g,
    entropy: 3.8,
    group: 0,
    contextPatterns: [/twitter|bearer/i]
  },

  // Cryptocurrency & Blockchain
  {
    id: "bitcoin-private-key",
    description: "Bitcoin Private Key (WIF format)",
    regex: /[5KL][1-9A-HJ-NP-Za-km-z]{50,51}/g,
    entropy: 4.5,
    group: 0
  },

  {
    id: "ethereum-private-key",
    description: "Ethereum Private Key",
    regex: /0x[a-fA-F0-9]{64}/g,
    entropy: 4.0,
    group: 0,
    validationRules: [
      (match) => match.length === 66 // 0x + 64 hex chars
    ]
  },

  // Enhanced Email Services
  {
    id: "sendgrid-api-key-v3",
    description: "SendGrid API Key v3",
    regex: /SG\.[a-zA-Z0-9_-]{22}\.[a-zA-Z0-9_-]{43}/g,
    entropy: 4.0,
    group: 0
  },

  {
    id: "mailchimp-api-key-advanced",
    description: "Advanced Mailchimp API Key",
    regex: /[a-f0-9]{32}-us[0-9]{1,2}/gi,
    entropy: 3.5,
    group: 0,
    contextPatterns: [/mailchimp|chimp/i]
  },

  // Enhanced Development Tools
  {
    id: "docker-swarm-token",
    description: "Docker Swarm Token",
    regex: /SWMTKN-1-[a-z0-9]{50}-[a-z0-9]{24}/gi,
    entropy: 4.0,
    group: 0
  },

  {
    id: "kubernetes-service-token",
    description: "Kubernetes Service Account Token",
    regex: /eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9\.[^.]+\.[^.]+/g,
    entropy: 4.5,
    group: 0,
    contextPatterns: [/kubernetes|k8s|service[_-]?account/i]
  },

  // Enhanced CI/CD Platforms
  {
    id: "jenkins-api-token",
    description: "Jenkins API Token",
    regex: /[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}/gi,
    entropy: 3.5,
    group: 0,
    contextPatterns: [/jenkins|build/i]
  },

  {
    id: "circleci-api-token",
    description: "CircleCI API Token",
    regex: /[a-f0-9]{64}/g,
    entropy: 4.0,
    group: 0,
    contextPatterns: [/circle[_-]?ci|circle/i],
    validationRules: [
      (match) => match.length === 64,
      (match) => /^[a-f0-9]+$/.test(match)
    ]
  },

  // Enhanced Monitoring & Analytics
  {
    id: "datadog-api-key-advanced",
    description: "Advanced Datadog API Key",
    regex: /[a-f0-9]{32}/g,
    entropy: 3.8,
    group: 0,
    contextPatterns: [/datadog|dd[_-]?api/i],
    validationRules: [
      (match) => match.length === 32,
      (match) => /^[a-f0-9]+$/.test(match)
    ]
  },

  {
    id: "new-relic-license-key",
    description: "New Relic License Key",
    regex: /[a-f0-9]{40}/g,
    entropy: 3.8,
    group: 0,
    contextPatterns: [/new[_-]?relic|license/i],
    validationRules: [
      (match) => match.length === 40,
      (match) => /^[a-f0-9]+$/.test(match)
    ]
  },

  // Enhanced Communication Platforms
  {
    id: "discord-bot-token-advanced",
    description: "Advanced Discord Bot Token",
    regex: /[MN][A-Za-z0-9_-]{23}\.[A-Za-z0-9_-]{6}\.[A-Za-z0-9_-]{27}/g,
    entropy: 4.2,
    group: 0,
    contextPatterns: [/discord|bot[_-]?token/i]
  },

  {
    id: "telegram-bot-token-advanced",
    description: "Advanced Telegram Bot Token",
    regex: /[0-9]{8,10}:[a-zA-Z0-9_-]{35}/g,
    entropy: 4.0,
    group: 0,
    contextPatterns: [/telegram|bot/i]
  },

  // Enhanced File Storage
  {
    id: "dropbox-access-token-advanced",
    description: "Advanced Dropbox Access Token",
    regex: /sl\.[A-Za-z0-9_-]{135}/g,
    entropy: 4.5,
    group: 0,
    contextPatterns: [/dropbox/i]
  },

  // Custom Pattern Detection
  {
    id: "custom-hex-secrets",
    description: "Custom hexadecimal secrets",
    regex: /(?:^|[^a-fA-F0-9])[a-fA-F0-9]{32,128}(?:[^a-fA-F0-9]|$)/g,
    entropy: 3.5,
    group: 0,
    contextPatterns: [
      /(?:secret|key|token|hash)/i,
      /(?:hex|hexadecimal)/i
    ],
    validationRules: [
      (match) => match.length >= 32,
      (match) => match.length <= 128,
      (match) => /^[a-fA-F0-9]+$/.test(match)
    ]
  },

  // Environment Variable Patterns
  {
    id: "environment-variable-secrets",
    description: "Environment variable secrets",
    regex: /(?:export\s+)?([A-Z_][A-Z0-9_]*(?:KEY|TOKEN|SECRET|PASSWORD|AUTH|API))\s*=\s*["']?([^"'\s\n]+)["']?/gi,
    entropy: 2.5,
    group: 2,
    contextPatterns: [
      /(?:export|set|env)/i,
      /\.env|environment/i
    ]
  }
];

/**
 * Advanced patterns for different types of reconnaissance
 */
export const advancedPatterns = {
  // Enhanced subdomain detection
  subdomains: {
    regex: /(?:https?:\/\/)?((?:[a-zA-Z0-9-]+\.){2,}[a-zA-Z]{2,63})(?:\/[^\s"'`]*)?/g,
    group: 1,
    context: "enhanced-subdomain",
    validation: (match) => {
      // Enhanced validation for subdomains
      const parts = match.split('.');
      return parts.length >= 3 && 
             parts.every(part => part.length > 0 && !/^\d+$/.test(part));
    }
  },

  // Enhanced endpoint detection
  endpoints: {
    regex: /(['"`])(\/((?:api|v[0-9]+|admin|auth|user|data|service|internal)\/)?[a-zA-Z0-9_\-\/\{\}\[\]]+(?:\?[a-zA-Z0-9_\-=&%]*)?)\1/g,
    group: 2,
    context: "enhanced-endpoint",
    categories: {
      api: /^\/(?:api|v[0-9]+)\//,
      admin: /^\/(?:admin|administrator)\//,
      auth: /^\/(?:auth|login|oauth)\//,
      internal: /^\/(?:internal|private)\//
    }
  },

  // GraphQL detection
  graphql: {
    regex: /(?:query|mutation|subscription)\s*[{(][^}]*[})]/gi,
    group: 0,
    context: "graphql-query"
  },

  // WebSocket endpoints
  websockets: {
    regex: /wss?:\/\/[^\s"'`<>]+/gi,
    group: 0,
    context: "websocket-endpoint"
  },

  // Enhanced source maps
  sourceMaps: {
    regex: /(?:\/[#*]|\/\*)\s*[@#]\s*sourceMappingURL=([^\s*\/]+(?:\.map)?(?:\?[^\s*\/]*)?)/gi,
    group: 1,
    context: "source-map",
    validation: (match) => {
      return match.endsWith('.map') || match.includes('data:');
    }
  },

  // CDN and external resources
  cdnResources: {
    regex: /(https?:\/\/(?:cdn\.|static\.|assets\.)(?:[a-zA-Z0-9-]+\.)*[a-zA-Z]{2,}\/[^\s"'`<>]*)/gi,
    group: 1,
    context: "cdn-resource"
  },

  // Enhanced JavaScript libraries with version detection
  jsLibraries: {
    regex: /(?:\/\*!?\s*)?([a-zA-Z0-9\._\-\s]+)\s*v?([0-9]+\.[0-9]+(?:\.[0-9]+)?(?:-[a-zA-Z0-9\.-]+)?)/gi,
    group: 0,
    context: "js-library",
    parser: (match) => {
      const versionMatch = match.match(/([a-zA-Z0-9\._\-\s]+)\s*v?([0-9]+\.[0-9]+(?:\.[0-9]+)?(?:-[a-zA-Z0-9\.-]+)?)/i);
      return versionMatch ? {
        library: versionMatch[1].trim(),
        version: versionMatch[2],
        full: match
      } : { full: match };
    }
  },

  // Enhanced DOM XSS sinks with context
  domXssSinks: {
    regex: /(?:\.innerHTML|\.outerHTML|\.insertAdjacentHTML|document\.write(?:ln)?|\.src|\.href|\.action|\.formAction)\s*[=\(]|(?:eval|setTimeout|setInterval|Function)\s*\(/gi,
    group: 0,
    context: "dom-xss-sink",
    severity: {
      high: /(?:innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval)/i,
      medium: /(?:setTimeout|setInterval|Function)/i,
      low: /(?:src|href|action)/i
    }
  },

  // Enhanced parameter detection
  interestingParameters: {
    regex: /[?&"']((redirect|url|return|ret|next|goto|target|dest|callback|continue|returnUrl|returnTo|r|debug|test|admin|edit|enable|disable|id|user|account|profile|role|token|key|secret|password|email|api|endpoint|service|internal|private|public|config|settings|env|environment|dev|staging|prod|production|beta|alpha)[^=&"']*)\s*[:=]/gi,
    group: 1,
    context: "interesting-parameter",
    categories: {
      redirect: /^(?:redirect|url|return|ret|next|goto|target|dest|callback|continue|returnUrl|returnTo|r)$/i,
      auth: /^(?:token|key|secret|password|email|api|auth|login|user|account|profile|role)$/i,
      debug: /^(?:debug|test|dev|staging|admin|edit|enable|disable)$/i,
      config: /^(?:config|settings|env|environment|endpoint|service|internal|private)$/i
    }
  },

  // Build artifacts and development files
  buildArtifacts: {
    regex: /(?:webpack|parcel|rollup|grunt|gulp)\.config\.js|package\.json|yarn\.lock|composer\.json|\.env(?:\.[a-zA-Z]+)?|\.htaccess|web\.config/gi,
    group: 0,
    context: "build-artifact"
  },

  // Configuration files in JavaScript
  configPatterns: {
    regex: /(?:config|configuration|settings|options)\s*[:=]\s*\{[^}]*\}/gi,
    group: 0,
    context: "js-config"
  }
};

/**
 * Context-aware secret detection engine
 */
export class AdvancedSecretDetector {
  constructor(options = {}) {
    this.options = {
      enableContextAnalysis: true,
      enableEntropyAnalysis: true,
      enableValidation: true,
      minEntropyThreshold: 3.0,
      ...options
    };
  }

  /**
   * Analyze content for secrets with enhanced detection
   * @param {string} content - Content to analyze
   * @param {string} source - Source identifier
   * @returns {Array} Array of detected secrets
   */
  analyzeContent(content, source) {
    const detectedSecrets = [];

    for (const rule of advancedSecretRules) {
      try {
        let match;
        const regex = new RegExp(rule.regex);
        
        while ((match = regex.exec(content)) !== null) {
          const secretValue = match[rule.group || 0];
          
          if (!secretValue || secretValue.length < 8) continue;

          // Calculate entropy if enabled
          let entropy = 0;
          if (this.options.enableEntropyAnalysis) {
            entropy = this.calculateEntropy(secretValue);
            if (entropy < (rule.entropy || this.options.minEntropyThreshold)) {
              continue;
            }
          }

          // Perform validation if rules exist
          if (this.options.enableValidation && rule.validationRules) {
            const isValid = rule.validationRules.every(validator => 
              validator(secretValue)
            );
            if (!isValid) continue;
          }

          // Analyze context if enabled
          let contextScore = 0;
          let contextMatches = [];
          if (this.options.enableContextAnalysis && rule.contextPatterns) {
            const contextResult = this.analyzeContext(content, match.index, rule.contextPatterns);
            contextScore = contextResult.score;
            contextMatches = contextResult.matches;
          }

          // Create detection result
          const detection = {
            id: rule.id,
            description: rule.description,
            secret: secretValue,
            source: source,
            index: match.index,
            length: secretValue.length,
            entropy: entropy,
            contextScore: contextScore,
            contextMatches: contextMatches,
            line: this.getLineNumber(content, match.index),
            column: this.getColumnNumber(content, match.index),
            confidence: this.calculateConfidence(entropy, contextScore, rule),
            ruleId: rule.id,
            timestamp: new Date().toISOString()
          };

          // Add decoded content if decoder exists
          if (rule.decoder) {
            try {
              detection.decoded = rule.decoder(secretValue);
            } catch (error) {
              // Ignore decoding errors
            }
          }

          detectedSecrets.push(detection);
        }
      } catch (error) {
        console.warn(`Error applying rule ${rule.id}:`, error);
      }
    }

    return this.deduplicateResults(detectedSecrets);
  }

  /**
   * Calculate Shannon entropy
   * @param {string} str - String to analyze
   * @returns {number} Entropy value
   */
  calculateEntropy(str) {
    if (!str) return 0;
    
    const len = str.length;
    const frequencies = {};
    
    for (const char of str) {
      frequencies[char] = (frequencies[char] || 0) + 1;
    }
    
    let entropy = 0;
    for (const freq of Object.values(frequencies)) {
      const p = freq / len;
      entropy -= p * Math.log2(p);
    }
    
    return entropy;
  }

  /**
   * Analyze context around a match
   * @param {string} content - Full content
   * @param {number} index - Match index
   * @param {Array} patterns - Context patterns to match
   * @returns {Object} Context analysis result
   */
  analyzeContext(content, index, patterns) {
    const contextWindow = 200;
    const start = Math.max(0, index - contextWindow);
    const end = Math.min(content.length, index + contextWindow);
    const context = content.substring(start, end);

    let score = 0;
    const matches = [];

    for (const pattern of patterns) {
      if (pattern.test(context)) {
        score += 1;
        matches.push(pattern.source);
      }
    }

    return {
      score: Math.min(score / patterns.length, 1),
      matches: matches,
      context: context
    };
  }

  /**
   * Calculate confidence score
   * @param {number} entropy - Entropy score
   * @param {number} contextScore - Context score
   * @param {Object} rule - Detection rule
   * @returns {number} Confidence score (0-1)
   */
  calculateConfidence(entropy, contextScore, rule) {
    const entropyWeight = 0.4;
    const contextWeight = 0.4;
    const ruleWeight = 0.2;

    const entropyScore = Math.min(entropy / 5, 1); // Normalize entropy
    const ruleScore = (rule.entropy || 3) / 5; // Normalize rule entropy

    return (
      entropyScore * entropyWeight +
      contextScore * contextWeight +
      ruleScore * ruleWeight
    );
  }

  /**
   * Get line number for character index
   * @param {string} content - Content string
   * @param {number} index - Character index
   * @returns {number} Line number
   */
  getLineNumber(content, index) {
    return content.substring(0, index).split('\n').length;
  }

  /**
   * Get column number for character index
   * @param {string} content - Content string
   * @param {number} index - Character index
   * @returns {number} Column number
   */
  getColumnNumber(content, index) {
    const lines = content.substring(0, index).split('\n');
    return lines[lines.length - 1].length + 1;
  }

  /**
   * Remove duplicate results
   * @param {Array} results - Detection results
   * @returns {Array} Deduplicated results
   */
  deduplicateResults(results) {
    const seen = new Set();
    return results.filter(result => {
      const key = `${result.secret}:${result.source}:${result.id}`;
      if (seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    });
  }
}

/**
 * Enhanced pattern matcher with advanced features
 */
export class AdvancedPatternMatcher {
  constructor(options = {}) {
    this.options = {
      enableCategorization: true,
      enableValidation: true,
      enableParsing: true,
      ...options
    };
  }

  /**
   * Match patterns in content
   * @param {string} content - Content to analyze
   * @param {string} source - Source identifier
   * @param {Object} patterns - Patterns to match
   * @returns {Object} Match results organized by category
   */
  matchPatterns(content, source, patterns = advancedPatterns) {
    const results = {};

    for (const [categoryName, pattern] of Object.entries(patterns)) {
      results[categoryName] = this.matchSinglePattern(content, source, pattern, categoryName);
    }

    return results;
  }

  /**
   * Match a single pattern
   * @param {string} content - Content to analyze
   * @param {string} source - Source identifier  
   * @param {Object} pattern - Pattern definition
   * @param {string} categoryName - Category name
   * @returns {Array} Match results
   */
  matchSinglePattern(content, source, pattern, categoryName) {
    const matches = [];
    let match;
    const regex = new RegExp(pattern.regex);

    while ((match = regex.exec(content)) !== null) {
      const matchValue = match[pattern.group || 0];
      
      if (!matchValue) continue;

      // Apply validation if available
      if (this.options.enableValidation && pattern.validation) {
        if (!pattern.validation(matchValue)) continue;
      }

      const matchResult = {
        value: matchValue,
        source: source,
        category: categoryName,
        context: pattern.context,
        index: match.index,
        length: matchValue.length,
        line: this.getLineNumber(content, match.index),
        column: this.getColumnNumber(content, match.index),
        fullMatch: match[0],
        timestamp: new Date().toISOString()
      };

      // Add categorization if available
      if (this.options.enableCategorization && pattern.categories) {
        for (const [subCategory, subPattern] of Object.entries(pattern.categories)) {
          if (subPattern.test(matchValue)) {
            matchResult.subCategory = subCategory;
            break;
          }
        }
      }

      // Add severity if available
      if (pattern.severity) {
        for (const [level, severityPattern] of Object.entries(pattern.severity)) {
          if (severityPattern.test(matchValue)) {
            matchResult.severity = level;
            break;
          }
        }
      }

      // Parse if parser is available
      if (this.options.enableParsing && pattern.parser) {
        try {
          matchResult.parsed = pattern.parser(matchValue);
        } catch (error) {
          // Ignore parsing errors
        }
      }

      matches.push(matchResult);
    }

    return matches;
  }

  /**
   * Get line number for character index
   */
  getLineNumber(content, index) {
    return content.substring(0, index).split('\n').length;
  }

  /**
   * Get column number for character index  
   */
  getColumnNumber(content, index) {
    const lines = content.substring(0, index).split('\n');
    return lines[lines.length - 1].length + 1;
  }
}

// Export combined rules (base + advanced)
export const allSecretRules = [...baseSecretRules, ...advancedSecretRules];