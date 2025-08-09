/**
 * Lighthouse CI Configuration for Warehouse POS System
 * Automated performance testing and monitoring
 */

module.exports = {
  ci: {
    collect: {
      // URLs to test
      url: [
        'http://localhost:3000',
        'http://localhost:3000/dashboard',
        'http://localhost:3000/inventory',
        'http://localhost:3000/checkout',
      ],
      // Number of runs per URL
      numberOfRuns: 3,
      // Additional settings
      settings: {
        chromeFlags: '--no-sandbox --disable-dev-shm-usage',
        // Emulate mobile devices for testing
        preset: 'desktop',
        // Custom audit config
        configPath: './lighthouse-config.js',
      },
      // Start server automatically
      startServerCommand: 'npm start',
      startServerReadyPattern: 'webpack compiled',
      startServerReadyTimeout: 30000,
    },
    assert: {
      assertions: {
        // Performance category
        'categories:performance': ['error', { minScore: 0.9 }],
        'categories:accessibility': ['warn', { minScore: 0.9 }],
        'categories:best-practices': ['warn', { minScore: 0.9 }],
        'categories:seo': ['warn', { minScore: 0.8 }],
        'categories:pwa': ['warn', { minScore: 0.8 }],

        // Core Web Vitals
        'first-contentful-paint': ['error', { maxNumericValue: 1500 }],
        'largest-contentful-paint': ['error', { maxNumericValue: 2500 }],
        'first-input-delay': ['error', { maxNumericValue: 100 }],
        'cumulative-layout-shift': ['error', { maxNumericValue: 0.1 }],

        // Performance metrics
        'speed-index': ['warn', { maxNumericValue: 3000 }],
        'total-blocking-time': ['warn', { maxNumericValue: 200 }],
        'max-potential-fid': ['warn', { maxNumericValue: 130 }],

        // Resource efficiency
        'unused-css-rules': ['warn', { maxNumericValue: 50000 }],
        'unused-javascript': ['warn', { maxNumericValue: 100000 }],
        'unminified-css': ['error', { maxNumericValue: 0 }],
        'unminified-javascript': ['error', { maxNumericValue: 0 }],

        // Network optimization
        'uses-text-compression': 'error',
        'uses-responsive-images': 'warn',
        'efficient-animated-content': 'warn',
        'uses-optimized-images': 'warn',

        // Caching
        'uses-long-term-caching': 'warn',

        // Bundle size (approximation)
        'total-byte-weight': ['warn', { maxNumericValue: 1600000 }], // 1.6MB

        // POS-specific checks
        'interactive': ['error', { maxNumericValue: 3000 }], // Critical for POS responsiveness
      },
    },
    upload: {
      target: 'lhci',
      serverBaseUrl: process.env.LHCI_SERVER_URL,
      token: process.env.LHCI_TOKEN,
      // GitHub integration
      githubAppToken: process.env.LHCI_GITHUB_APP_TOKEN,
      githubToken: process.env.GITHUB_TOKEN,
    },
  },
};

// Custom performance budgets for POS system
const POS_PERFORMANCE_BUDGETS = {
  // Resource budgets
  resourceSizes: [
    { resourceType: 'script', budget: 500 }, // 500KB JS
    { resourceType: 'stylesheet', budget: 50 }, // 50KB CSS
    { resourceType: 'image', budget: 200 }, // 200KB images
    { resourceType: 'font', budget: 100 }, // 100KB fonts
    { resourceType: 'other', budget: 50 }, // 50KB other
    { resourceType: 'total', budget: 1600 }, // 1.6MB total
  ],
  // Resource count budgets
  resourceCounts: [
    { resourceType: 'script', budget: 20 },
    { resourceType: 'stylesheet', budget: 10 },
    { resourceType: 'image', budget: 50 },
    { resourceType: 'font', budget: 5 },
  ],
  // Timing budgets (milliseconds)
  timings: [
    { metric: 'first-contentful-paint', budget: 1500 },
    { metric: 'largest-contentful-paint', budget: 2500 },
    { metric: 'speed-index', budget: 3000 },
    { metric: 'interactive', budget: 3000 },
    { metric: 'max-potential-fid', budget: 130 },
    { metric: 'total-blocking-time', budget: 200 },
  ],
};

module.exports.POS_PERFORMANCE_BUDGETS = POS_PERFORMANCE_BUDGETS;