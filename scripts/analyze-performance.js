#!/usr/bin/env node

/**
 * Performance Analysis Script for Warehouse POS System
 * Analyzes build output, generates reports, and provides optimization recommendations
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

class PerformanceAnalyzer {
  constructor() {
    this.results = {
      bundleAnalysis: {},
      performanceMetrics: {},
      recommendations: [],
      timestamp: new Date().toISOString(),
    };
  }

  async analyze() {
    console.log('🔍 Starting Performance Analysis...\n');

    try {
      // 1. Bundle Analysis
      console.log('📦 Analyzing bundle sizes...');
      await this.analyzeBundles();

      // 2. Dependency Analysis
      console.log('📚 Analyzing dependencies...');
      await this.analyzeDependencies();

      // 3. Performance Budget Check
      console.log('💰 Checking performance budgets...');
      await this.checkPerformanceBudgets();

      // 4. Code Quality Analysis
      console.log('🔧 Analyzing code quality...');
      await this.analyzeCodeQuality();

      // 5. Generate Recommendations
      console.log('💡 Generating recommendations...');
      this.generateRecommendations();

      // 6. Create Report
      console.log('📊 Creating performance report...');
      this.createReport();

      console.log('\n✅ Performance analysis complete!');
    } catch (error) {
      console.error('❌ Error during performance analysis:', error);
      process.exit(1);
    }
  }

  async analyzeBundles() {
    const distPath = path.resolve('./dist');
    
    if (!fs.existsSync(distPath)) {
      console.warn('⚠️ No build output found. Run `npm run build` first.');
      return;
    }

    // Get all JS and CSS files
    const files = this.getAllFiles(distPath);
    const jsFiles = files.filter(f => f.endsWith('.js'));
    const cssFiles = files.filter(f => f.endsWith('.css'));

    // Analyze file sizes
    const bundleStats = {
      totalJS: 0,
      totalCSS: 0,
      files: {},
      chunks: [],
    };

    // Analyze JavaScript files
    for (const file of jsFiles) {
      const stats = fs.statSync(file);
      const filename = path.basename(file);
      const size = stats.size;
      
      bundleStats.files[filename] = {
        size: size,
        sizeFormatted: this.formatBytes(size),
        type: 'javascript',
        path: file,
      };
      
      bundleStats.totalJS += size;

      // Categorize chunks
      if (filename.includes('main')) {
        bundleStats.chunks.push({ name: 'main', size, file: filename });
      } else if (filename.includes('vendor')) {
        bundleStats.chunks.push({ name: 'vendor', size, file: filename });
      } else if (filename.includes('runtime')) {
        bundleStats.chunks.push({ name: 'runtime', size, file: filename });
      } else {
        bundleStats.chunks.push({ name: 'chunk', size, file: filename });
      }
    }

    // Analyze CSS files
    for (const file of cssFiles) {
      const stats = fs.statSync(file);
      const filename = path.basename(file);
      const size = stats.size;
      
      bundleStats.files[filename] = {
        size: size,
        sizeFormatted: this.formatBytes(size),
        type: 'stylesheet',
        path: file,
      };
      
      bundleStats.totalCSS += size;
    }

    this.results.bundleAnalysis = bundleStats;
  }

  async analyzeDependencies() {
    try {
      const packageJson = JSON.parse(fs.readFileSync('./package.json', 'utf8'));
      const dependencies = packageJson.dependencies || {};
      const devDependencies = packageJson.devDependencies || {};

      // Heavy dependencies that might impact bundle size
      const heavyDeps = [
        'lodash', 'moment', 'react-router-dom', '@mui/material',
        'axios', 'socket.io-client', 'date-fns'
      ];

      const dependencyAnalysis = {
        total: Object.keys(dependencies).length,
        heavy: {},
        recommendations: [],
      };

      // Check for heavy dependencies
      for (const dep of heavyDeps) {
        if (dependencies[dep]) {
          dependencyAnalysis.heavy[dep] = dependencies[dep];
          
          // Provide optimization suggestions
          switch (dep) {
            case 'lodash':
              dependencyAnalysis.recommendations.push(
                'Consider using lodash-es for better tree shaking or individual lodash functions'
              );
              break;
            case 'moment':
              dependencyAnalysis.recommendations.push(
                'Consider replacing moment.js with date-fns or day.js for smaller bundle size'
              );
              break;
            case '@mui/material':
              dependencyAnalysis.recommendations.push(
                'Use babel-plugin-import or configure tree shaking for MUI components'
              );
              break;
          }
        }
      }

      this.results.dependencyAnalysis = dependencyAnalysis;
    } catch (error) {
      console.warn('⚠️ Could not analyze dependencies:', error.message);
    }
  }

  async checkPerformanceBudgets() {
    const budgets = {
      mainJS: 500 * 1024, // 500KB
      vendorJS: 300 * 1024, // 300KB
      totalJS: 800 * 1024, // 800KB
      totalCSS: 80 * 1024, // 80KB
    };

    const violations = [];
    const { bundleAnalysis } = this.results;

    // Check individual file budgets
    for (const [filename, stats] of Object.entries(bundleAnalysis.files || {})) {
      if (filename.includes('main') && filename.endsWith('.js') && stats.size > budgets.mainJS) {
        violations.push({
          type: 'Main JS Bundle',
          actual: stats.size,
          budget: budgets.mainJS,
          overage: stats.size - budgets.mainJS,
          file: filename,
        });
      }
      
      if (filename.includes('vendor') && filename.endsWith('.js') && stats.size > budgets.vendorJS) {
        violations.push({
          type: 'Vendor JS Bundle',
          actual: stats.size,
          budget: budgets.vendorJS,
          overage: stats.size - budgets.vendorJS,
          file: filename,
        });
      }
    }

    // Check total budgets
    if (bundleAnalysis.totalJS > budgets.totalJS) {
      violations.push({
        type: 'Total JS Size',
        actual: bundleAnalysis.totalJS,
        budget: budgets.totalJS,
        overage: bundleAnalysis.totalJS - budgets.totalJS,
      });
    }

    if (bundleAnalysis.totalCSS > budgets.totalCSS) {
      violations.push({
        type: 'Total CSS Size',
        actual: bundleAnalysis.totalCSS,
        budget: budgets.totalCSS,
        overage: bundleAnalysis.totalCSS - budgets.totalCSS,
      });
    }

    this.results.budgetViolations = violations;
  }

  async analyzeCodeQuality() {
    const codeQualityMetrics = {
      eslintErrors: 0,
      eslintWarnings: 0,
      typescriptErrors: 0,
      testCoverage: null,
    };

    try {
      // Run ESLint
      const eslintResult = execSync('npx eslint src --format json', { 
        encoding: 'utf8',
        stdio: 'pipe'
      });
      
      const eslintData = JSON.parse(eslintResult);
      codeQualityMetrics.eslintErrors = eslintData.reduce((sum, file) => 
        sum + file.errorCount, 0);
      codeQualityMetrics.eslintWarnings = eslintData.reduce((sum, file) => 
        sum + file.warningCount, 0);
    } catch (error) {
      console.warn('⚠️ Could not run ESLint analysis');
    }

    try {
      // Check TypeScript compilation
      execSync('npx tsc --noEmit', { stdio: 'pipe' });
    } catch (error) {
      codeQualityMetrics.typescriptErrors = 1; // Simplified error count
    }

    this.results.codeQuality = codeQualityMetrics;
  }

  generateRecommendations() {
    const recommendations = [];

    // Bundle size recommendations
    const { bundleAnalysis, budgetViolations } = this.results;
    
    if (budgetViolations && budgetViolations.length > 0) {
      recommendations.push({
        category: 'Bundle Size',
        priority: 'High',
        title: 'Reduce bundle sizes',
        description: 'One or more bundles exceed performance budgets',
        actions: [
          'Implement code splitting for large routes',
          'Use dynamic imports for non-critical features',
          'Enable tree shaking in webpack configuration',
          'Remove unused dependencies',
        ],
      });
    }

    // JavaScript optimization recommendations
    if (bundleAnalysis.totalJS > 600 * 1024) { // 600KB threshold
      recommendations.push({
        category: 'JavaScript',
        priority: 'Medium',
        title: 'Optimize JavaScript bundle',
        description: 'Total JavaScript size is larger than recommended',
        actions: [
          'Implement route-based code splitting',
          'Use React.lazy for component lazy loading',
          'Consider lighter alternatives for heavy libraries',
          'Enable webpack optimization features',
        ],
      });
    }

    // Dependency recommendations
    const { dependencyAnalysis } = this.results;
    if (dependencyAnalysis && Object.keys(dependencyAnalysis.heavy).length > 0) {
      recommendations.push({
        category: 'Dependencies',
        priority: 'Medium',
        title: 'Optimize dependencies',
        description: 'Heavy dependencies detected that may impact bundle size',
        actions: dependencyAnalysis.recommendations || [],
      });
    }

    // Performance monitoring recommendations
    recommendations.push({
      category: 'Monitoring',
      priority: 'Low',
      title: 'Enhance performance monitoring',
      description: 'Continuous monitoring helps maintain optimal performance',
      actions: [
        'Set up Lighthouse CI for automated testing',
        'Implement real-time performance monitoring',
        'Create performance dashboards',
        'Set up performance regression alerts',
      ],
    });

    this.results.recommendations = recommendations;
  }

  createReport() {
    const report = {
      ...this.results,
      summary: this.generateSummary(),
    };

    // Create reports directory
    const reportsDir = './reports';
    if (!fs.existsSync(reportsDir)) {
      fs.mkdirSync(reportsDir, { recursive: true });
    }

    // Save JSON report
    const jsonReportPath = path.join(reportsDir, 'performance-analysis.json');
    fs.writeFileSync(jsonReportPath, JSON.stringify(report, null, 2));

    // Create HTML report
    const htmlReport = this.generateHTMLReport(report);
    const htmlReportPath = path.join(reportsDir, 'performance-analysis.html');
    fs.writeFileSync(htmlReportPath, htmlReport);

    console.log(`📄 Reports saved:`);
    console.log(`   JSON: ${jsonReportPath}`);
    console.log(`   HTML: ${htmlReportPath}`);
  }

  generateSummary() {
    const { bundleAnalysis, budgetViolations, recommendations } = this.results;
    
    return {
      totalBundleSize: this.formatBytes((bundleAnalysis.totalJS || 0) + (bundleAnalysis.totalCSS || 0)),
      budgetViolations: budgetViolations ? budgetViolations.length : 0,
      highPriorityRecommendations: recommendations.filter(r => r.priority === 'High').length,
      overallScore: this.calculateOverallScore(),
    };
  }

  calculateOverallScore() {
    let score = 100;
    const { budgetViolations, codeQuality } = this.results;

    // Deduct points for budget violations
    if (budgetViolations) {
      score -= budgetViolations.length * 10;
    }

    // Deduct points for code quality issues
    if (codeQuality) {
      score -= codeQuality.eslintErrors * 2;
      score -= codeQuality.eslintWarnings * 0.5;
      score -= codeQuality.typescriptErrors * 5;
    }

    return Math.max(0, Math.min(100, Math.round(score)));
  }

  generateHTMLReport(report) {
    return `
<!DOCTYPE html>
<html>
<head>
    <title>Performance Analysis Report - Warehouse POS System</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 20px; background: #f5f5f5; }
        .container { max-width: 1200px; margin: 0 auto; background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
        h1 { color: #333; border-bottom: 2px solid #007acc; padding-bottom: 10px; }
        h2 { color: #555; margin-top: 30px; }
        .summary { background: #e7f3ff; padding: 15px; border-radius: 5px; margin: 20px 0; }
        .metric { display: inline-block; margin: 10px 15px 10px 0; padding: 10px; background: #f0f0f0; border-radius: 5px; }
        .violation { background: #ffe6e6; padding: 10px; margin: 5px 0; border-left: 4px solid #ff4444; }
        .recommendation { background: #e6ffe6; padding: 10px; margin: 10px 0; border-left: 4px solid #44aa44; }
        .high { border-left-color: #ff4444; }
        .medium { border-left-color: #ffaa44; }
        .low { border-left-color: #44aa44; }
        table { width: 100%; border-collapse: collapse; margin: 10px 0; }
        th, td { padding: 8px; text-align: left; border-bottom: 1px solid #ddd; }
        th { background-color: #f2f2f2; }
        .score { font-size: 24px; font-weight: bold; color: #007acc; }
    </style>
</head>
<body>
    <div class="container">
        <h1>Performance Analysis Report</h1>
        <div class="summary">
            <h2>Summary</h2>
            <div class="metric">
                <strong>Overall Score:</strong> 
                <span class="score">${report.summary.overallScore}/100</span>
            </div>
            <div class="metric">
                <strong>Total Bundle Size:</strong> ${report.summary.totalBundleSize}
            </div>
            <div class="metric">
                <strong>Budget Violations:</strong> ${report.summary.budgetViolations}
            </div>
            <div class="metric">
                <strong>High Priority Issues:</strong> ${report.summary.highPriorityRecommendations}
            </div>
        </div>

        <h2>Bundle Analysis</h2>
        <p><strong>Total JavaScript:</strong> ${this.formatBytes(report.bundleAnalysis.totalJS || 0)}</p>
        <p><strong>Total CSS:</strong> ${this.formatBytes(report.bundleAnalysis.totalCSS || 0)}</p>
        
        ${report.budgetViolations && report.budgetViolations.length > 0 ? `
        <h2>Budget Violations</h2>
        ${report.budgetViolations.map(v => `
        <div class="violation">
            <strong>${v.type}:</strong> ${this.formatBytes(v.actual)} (${this.formatBytes(v.overage)} over budget)
        </div>
        `).join('')}
        ` : '<h2>✅ All Performance Budgets Met</h2>'}

        <h2>Recommendations</h2>
        ${report.recommendations.map(r => `
        <div class="recommendation ${r.priority.toLowerCase()}">
            <h3>${r.title} (${r.priority} Priority)</h3>
            <p>${r.description}</p>
            <ul>
                ${r.actions.map(action => `<li>${action}</li>`).join('')}
            </ul>
        </div>
        `).join('')}

        <p><em>Report generated on ${new Date(report.timestamp).toLocaleString()}</em></p>
    </div>
</body>
</html>
    `;
  }

  getAllFiles(dir, files = []) {
    const items = fs.readdirSync(dir);
    
    for (const item of items) {
      const fullPath = path.join(dir, item);
      const stat = fs.statSync(fullPath);
      
      if (stat.isDirectory()) {
        this.getAllFiles(fullPath, files);
      } else {
        files.push(fullPath);
      }
    }
    
    return files;
  }

  formatBytes(bytes) {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }
}

// CLI usage
if (require.main === module) {
  const analyzer = new PerformanceAnalyzer();
  analyzer.analyze();
}

module.exports = PerformanceAnalyzer;