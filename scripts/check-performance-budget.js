#!/usr/bin/env node

/**
 * Performance Budget Checker for Warehouse POS System
 * Monitors bundle sizes, performance metrics, and enforces performance budgets
 */

const fs = require('fs');
const path = require('path');
const gzip = require('zlib').gzipSync;
const brotli = require('zlib').brotliCompressSync;

// Performance budgets (in bytes)
const PERFORMANCE_BUDGET = {
  // Bundle size limits (gzipped)
  'main.js': 500 * 1024, // 500KB
  'vendor.js': 300 * 1024, // 300KB
  'common.js': 100 * 1024, // 100KB
  'runtime.js': 10 * 1024, // 10KB
  
  // CSS limits (gzipped)
  'main.css': 50 * 1024, // 50KB
  'vendor.css': 30 * 1024, // 30KB
  
  // Asset limits
  'total_js': 800 * 1024, // 800KB total JS
  'total_css': 80 * 1024, // 80KB total CSS
  'total_assets': 2 * 1024 * 1024, // 2MB total assets
  
  // Individual chunk limits
  'chunk_max': 250 * 1024, // 250KB max per chunk
  
  // Performance metrics (from Lighthouse or similar)
  'first_contentful_paint': 1500, // 1.5s
  'largest_contentful_paint': 2500, // 2.5s
  'first_input_delay': 100, // 100ms
  'cumulative_layout_shift': 0.1, // 0.1
  'speed_index': 3000, // 3s
  'total_blocking_time': 200, // 200ms
};

// Severity levels
const SEVERITY = {
  ERROR: 'error',
  WARNING: 'warning',
  INFO: 'info'
};

class PerformanceBudgetChecker {
  constructor(distPath = './dist') {
    this.distPath = distPath;
    this.violations = [];
    this.warnings = [];
    this.stats = {};
  }

  /**
   * Run all performance budget checks
   */
  async check() {
    console.log('🔍 Checking Performance Budget...\n');

    try {
      // Check if dist directory exists
      if (!fs.existsSync(this.distPath)) {
        this.addViolation('Build directory not found', 
          `Distribution directory ${this.distPath} does not exist. Run build first.`, 
          SEVERITY.ERROR
        );
        return this.generateReport();
      }

      // Analyze bundle sizes
      await this.analyzeBundleSizes();
      
      // Check individual file sizes
      this.checkIndividualFiles();
      
      // Check total asset sizes
      this.checkTotalSizes();
      
      // Check chunk sizes
      this.checkChunkSizes();
      
      // Generate and display report
      return this.generateReport();

    } catch (error) {
      console.error('❌ Error during performance budget check:', error);
      process.exit(1);
    }
  }

  /**
   * Analyze bundle sizes and compression ratios
   */
  async analyzeBundleSizes() {
    const jsFiles = this.getFilesByExtension('.js');
    const cssFiles = this.getFilesByExtension('.css');
    
    this.stats.totalJs = 0;
    this.stats.totalCss = 0;
    this.stats.totalAssets = 0;
    this.stats.files = {};

    // Analyze JavaScript files
    for (const file of jsFiles) {
      const stats = this.analyzeFile(file);
      this.stats.files[path.basename(file)] = stats;
      this.stats.totalJs += stats.gzipped;
      this.stats.totalAssets += stats.gzipped;
    }

    // Analyze CSS files
    for (const file of cssFiles) {
      const stats = this.analyzeFile(file);
      this.stats.files[path.basename(file)] = stats;
      this.stats.totalCss += stats.gzipped;
      this.stats.totalAssets += stats.gzipped;
    }

    // Analyze other assets
    const otherFiles = this.getFilesByPattern(/\.(png|jpg|jpeg|gif|svg|woff|woff2|ttf|eot)$/);
    for (const file of otherFiles) {
      const stats = this.analyzeFile(file, false); // Don't compress images/fonts
      this.stats.files[path.basename(file)] = stats;
      this.stats.totalAssets += stats.raw;
    }
  }

  /**
   * Analyze individual file
   */
  analyzeFile(filePath, shouldCompress = true) {
    const content = fs.readFileSync(filePath);
    const raw = content.length;
    
    let gzipped = raw;
    let brotliCompressed = raw;
    
    if (shouldCompress) {
      try {
        gzipped = gzip(content).length;
        brotliCompressed = brotli(content).length;
      } catch (error) {
        console.warn(`⚠️ Failed to compress ${filePath}:`, error.message);
      }
    }

    return {
      raw,
      gzipped,
      brotli: brotliCompressed,
      compressionRatio: raw > 0 ? ((raw - gzipped) / raw * 100).toFixed(1) : 0,
      path: filePath
    };
  }

  /**
   * Check individual file sizes against budget
   */
  checkIndividualFiles() {
    for (const [filename, stats] of Object.entries(this.stats.files)) {
      const budget = this.getBudgetForFile(filename);
      
      if (budget && stats.gzipped > budget) {
        const overage = stats.gzipped - budget;
        const overagePercent = ((overage / budget) * 100).toFixed(1);
        
        this.addViolation(
          `Bundle size exceeded: ${filename}`,
          `File is ${this.formatBytes(stats.gzipped)} (${overagePercent}% over budget of ${this.formatBytes(budget)})`,
          overage > budget * 0.5 ? SEVERITY.ERROR : SEVERITY.WARNING
        );
      }
    }
  }

  /**
   * Check total asset sizes
   */
  checkTotalSizes() {
    // Check total JavaScript size
    if (this.stats.totalJs > PERFORMANCE_BUDGET.total_js) {
      const overage = this.stats.totalJs - PERFORMANCE_BUDGET.total_js;
      this.addViolation(
        'Total JavaScript size exceeded',
        `Total JS is ${this.formatBytes(this.stats.totalJs)} (budget: ${this.formatBytes(PERFORMANCE_BUDGET.total_js)})`,
        SEVERITY.ERROR
      );
    }

    // Check total CSS size
    if (this.stats.totalCss > PERFORMANCE_BUDGET.total_css) {
      const overage = this.stats.totalCss - PERFORMANCE_BUDGET.total_css;
      this.addViolation(
        'Total CSS size exceeded',
        `Total CSS is ${this.formatBytes(this.stats.totalCss)} (budget: ${this.formatBytes(PERFORMANCE_BUDGET.total_css)})`,
        SEVERITY.WARNING
      );
    }

    // Check total asset size
    if (this.stats.totalAssets > PERFORMANCE_BUDGET.total_assets) {
      const overage = this.stats.totalAssets - PERFORMANCE_BUDGET.total_assets;
      this.addViolation(
        'Total asset size exceeded',
        `Total assets are ${this.formatBytes(this.stats.totalAssets)} (budget: ${this.formatBytes(PERFORMANCE_BUDGET.total_assets)})`,
        SEVERITY.WARNING
      );
    }
  }

  /**
   * Check individual chunk sizes
   */
  checkChunkSizes() {
    const chunkFiles = Object.entries(this.stats.files)
      .filter(([filename]) => filename.includes('.chunk.') || filename.includes('chunk'))
      .map(([filename, stats]) => ({ filename, ...stats }));

    for (const chunk of chunkFiles) {
      if (chunk.gzipped > PERFORMANCE_BUDGET.chunk_max) {
        this.addViolation(
          `Chunk size exceeded: ${chunk.filename}`,
          `Chunk is ${this.formatBytes(chunk.gzipped)} (budget: ${this.formatBytes(PERFORMANCE_BUDGET.chunk_max)})`,
          SEVERITY.WARNING
        );
      }
    }
  }

  /**
   * Get budget for specific file
   */
  getBudgetForFile(filename) {
    // Direct match
    if (PERFORMANCE_BUDGET[filename]) {
      return PERFORMANCE_BUDGET[filename];
    }

    // Pattern matching
    if (filename.includes('main.') && filename.endsWith('.js')) {
      return PERFORMANCE_BUDGET['main.js'];
    }
    if (filename.includes('vendor.') && filename.endsWith('.js')) {
      return PERFORMANCE_BUDGET['vendor.js'];
    }
    if (filename.includes('common.') && filename.endsWith('.js')) {
      return PERFORMANCE_BUDGET['common.js'];
    }
    if (filename.includes('runtime.') && filename.endsWith('.js')) {
      return PERFORMANCE_BUDGET['runtime.js'];
    }
    if (filename.includes('main.') && filename.endsWith('.css')) {
      return PERFORMANCE_BUDGET['main.css'];
    }
    if (filename.includes('vendor.') && filename.endsWith('.css')) {
      return PERFORMANCE_BUDGET['vendor.css'];
    }

    return null;
  }

  /**
   * Get files by extension
   */
  getFilesByExtension(extension) {
    return this.getAllFiles()
      .filter(file => file.endsWith(extension));
  }

  /**
   * Get files by pattern
   */
  getFilesByPattern(pattern) {
    return this.getAllFiles()
      .filter(file => pattern.test(file));
  }

  /**
   * Get all files in dist directory
   */
  getAllFiles(dir = this.distPath) {
    let files = [];
    
    const items = fs.readdirSync(dir);
    
    for (const item of items) {
      const fullPath = path.join(dir, item);
      const stat = fs.statSync(fullPath);
      
      if (stat.isDirectory()) {
        files = files.concat(this.getAllFiles(fullPath));
      } else {
        files.push(fullPath);
      }
    }
    
    return files;
  }

  /**
   * Add a violation
   */
  addViolation(title, message, severity = SEVERITY.ERROR) {
    const violation = { title, message, severity, timestamp: new Date().toISOString() };
    
    if (severity === SEVERITY.ERROR) {
      this.violations.push(violation);
    } else {
      this.warnings.push(violation);
    }
  }

  /**
   * Format bytes to human readable
   */
  formatBytes(bytes) {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  /**
   * Generate and display report
   */
  generateReport() {
    const hasErrors = this.violations.length > 0;
    const hasWarnings = this.warnings.length > 0;

    console.log('📊 Performance Budget Report\n');
    console.log('='.repeat(50));

    // Summary
    console.log('\n📈 Bundle Size Summary:');
    console.log(`Total JavaScript: ${this.formatBytes(this.stats.totalJs)} / ${this.formatBytes(PERFORMANCE_BUDGET.total_js)}`);
    console.log(`Total CSS: ${this.formatBytes(this.stats.totalCss)} / ${this.formatBytes(PERFORMANCE_BUDGET.total_css)}`);
    console.log(`Total Assets: ${this.formatBytes(this.stats.totalAssets)} / ${this.formatBytes(PERFORMANCE_BUDGET.total_assets)}`);

    // Detailed file breakdown
    console.log('\n📁 File Breakdown:');
    const sortedFiles = Object.entries(this.stats.files)
      .sort(([, a], [, b]) => b.gzipped - a.gzipped)
      .slice(0, 10); // Top 10 largest files

    for (const [filename, stats] of sortedFiles) {
      const budget = this.getBudgetForFile(filename);
      const budgetInfo = budget ? ` / ${this.formatBytes(budget)}` : '';
      console.log(`  ${filename}: ${this.formatBytes(stats.gzipped)}${budgetInfo} (${stats.compressionRatio}% compressed)`);
    }

    // Violations
    if (hasErrors) {
      console.log('\n❌ Budget Violations (Errors):');
      for (const violation of this.violations) {
        console.log(`  • ${violation.title}: ${violation.message}`);
      }
    }

    // Warnings
    if (hasWarnings) {
      console.log('\n⚠️ Budget Warnings:');
      for (const warning of this.warnings) {
        console.log(`  • ${warning.title}: ${warning.message}`);
      }
    }

    // Success message
    if (!hasErrors && !hasWarnings) {
      console.log('\n✅ All performance budgets are within limits!');
    }

    // Recommendations
    if (hasErrors || hasWarnings) {
      console.log('\n💡 Recommendations:');
      console.log('  • Enable tree shaking to remove unused code');
      console.log('  • Implement code splitting for large routes');
      console.log('  • Use dynamic imports for non-critical features');
      console.log('  • Optimize images and use modern formats (WebP, AVIF)');
      console.log('  • Enable Brotli compression on your server');
      console.log('  • Consider lazy loading for heavy components');
    }

    console.log('\n' + '='.repeat(50));

    // Exit with error code if violations found
    if (hasErrors) {
      console.log('\n❌ Performance budget check failed!\n');
      process.exit(1);
    } else if (hasWarnings) {
      console.log('\n⚠️ Performance budget check completed with warnings.\n');
      process.exit(0);
    } else {
      console.log('\n✅ Performance budget check passed!\n');
      process.exit(0);
    }
  }

  /**
   * Save report to JSON file
   */
  saveReport(outputPath = './reports/performance-budget.json') {
    const report = {
      timestamp: new Date().toISOString(),
      stats: this.stats,
      violations: this.violations,
      warnings: this.warnings,
      budget: PERFORMANCE_BUDGET
    };

    const dir = path.dirname(outputPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    fs.writeFileSync(outputPath, JSON.stringify(report, null, 2));
    console.log(`📄 Report saved to: ${outputPath}`);
  }
}

// CLI usage
if (require.main === module) {
  const distPath = process.argv[2] || './dist';
  const checker = new PerformanceBudgetChecker(distPath);
  
  checker.check().then(() => {
    // Optionally save report
    if (process.env.SAVE_REPORT === 'true') {
      checker.saveReport();
    }
  });
}

module.exports = PerformanceBudgetChecker;