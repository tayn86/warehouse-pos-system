#!/usr/bin/env node

/**
 * Performance Analysis Script
 * 
 * This script analyzes the performance of the warehouse POS system
 * and provides detailed metrics and recommendations.
 */

const fs = require('fs');
const path = require('path');

// Performance analysis configuration
const CONFIG = {
  bundleSizeThreshold: 500, // KB
  loadTimeThreshold: 3000, // ms
  memoryThreshold: 50, // MB
  reRenderThreshold: 10, // count
};

// Performance metrics
const metrics = {
  bundleSize: 0,
  loadTime: 0,
  memoryUsage: 0,
  componentReRenders: 0,
  optimizationScore: 0,
};

// Performance recommendations
const recommendations = [];

/**
 * Analyze bundle size
 */
function analyzeBundleSize() {
  try {
    const distPath = path.join(process.cwd(), 'dist');
    if (!fs.existsSync(distPath)) {
      console.log('⚠️  Build directory not found. Run "npm run build" first.');
      return;
    }

    const assetsPath = path.join(distPath, 'assets');
    if (fs.existsSync(assetsPath)) {
      const files = fs.readdirSync(assetsPath);
      let totalSize = 0;

      files.forEach(file => {
        if (file.endsWith('.js') || file.endsWith('.css')) {
          const filePath = path.join(assetsPath, file);
          const stats = fs.statSync(filePath);
          totalSize += stats.size;
        }
      });

      metrics.bundleSize = Math.round(totalSize / 1024); // Convert to KB
      
      if (metrics.bundleSize > CONFIG.bundleSizeThreshold) {
        recommendations.push({
          type: 'bundle-size',
          severity: 'high',
          message: `Bundle size (${metrics.bundleSize}KB) exceeds threshold (${CONFIG.bundleSizeThreshold}KB)`,
          suggestions: [
            'Implement code splitting for large components',
            'Use dynamic imports for non-critical features',
            'Optimize third-party dependencies',
            'Enable gzip compression'
          ]
        });
      }
    }
  } catch (error) {
    console.error('Error analyzing bundle size:', error);
  }
}

/**
 * Analyze code quality and performance patterns
 */
function analyzeCodeQuality() {
  const srcPath = path.join(process.cwd(), 'src');
  let memoizedComponents = 0;
  let totalComponents = 0;
  let useMemoCount = 0;
  let useCallbackCount = 0;

  function scanDirectory(dir) {
    const files = fs.readdirSync(dir);
    
    files.forEach(file => {
      const filePath = path.join(dir, file);
      const stats = fs.statSync(filePath);
      
      if (stats.isDirectory()) {
        scanDirectory(filePath);
      } else if (file.endsWith('.tsx') || file.endsWith('.ts')) {
        const content = fs.readFileSync(filePath, 'utf8');
        totalComponents++;
        
        // Check for performance optimizations
        if (content.includes('React.memo') || content.includes('memo(')) {
          memoizedComponents++;
        }
        
        if (content.includes('useMemo')) {
          useMemoCount++;
        }
        
        if (content.includes('useCallback')) {
          useCallbackCount++;
        }
      }
    });
  }

  try {
    scanDirectory(srcPath);
    
    const memoizationRate = (memoizedComponents / totalComponents) * 100;
    metrics.optimizationScore = Math.round(memoizationRate);
    
    if (memoizationRate < 70) {
      recommendations.push({
        type: 'code-quality',
        severity: 'medium',
        message: `Only ${Math.round(memoizationRate)}% of components are memoized`,
        suggestions: [
          'Add React.memo to components that receive props',
          'Use useMemo for expensive calculations',
          'Use useCallback for event handlers passed as props'
        ]
      });
    }
  } catch (error) {
    console.error('Error analyzing code quality:', error);
  }
}

/**
 * Check for common performance anti-patterns
 */
function checkAntiPatterns() {
  const srcPath = path.join(process.cwd(), 'src');
  
  function scanForAntiPatterns(dir) {
    const files = fs.readdirSync(dir);
    
    files.forEach(file => {
      const filePath = path.join(dir, file);
      const stats = fs.statSync(filePath);
      
      if (stats.isDirectory()) {
        scanForAntiPatterns(filePath);
      } else if (file.endsWith('.tsx') || file.endsWith('.ts')) {
        const content = fs.readFileSync(filePath, 'utf8');
        
        // Check for common anti-patterns
        if (content.includes('new Date()') && content.includes('useEffect')) {
          recommendations.push({
            type: 'anti-pattern',
            severity: 'low',
            message: 'Potential performance issue: new Date() in useEffect',
            file: filePath,
            suggestions: ['Move date creation outside useEffect or memoize it']
          });
        }
        
        if (content.includes('.map(') && content.includes('useEffect') && !content.includes('useMemo')) {
          recommendations.push({
            type: 'anti-pattern',
            severity: 'medium',
            message: 'Array mapping in useEffect without memoization',
            file: filePath,
            suggestions: ['Use useMemo to memoize array transformations']
          });
        }
      }
    });
  }

  try {
    scanForAntiPatterns(srcPath);
  } catch (error) {
    console.error('Error checking anti-patterns:', error);
  }
}

/**
 * Generate performance report
 */
function generateReport() {
  console.log('\n🚀 Performance Analysis Report');
  console.log('================================\n');
  
  console.log('📊 Metrics:');
  console.log(`  Bundle Size: ${metrics.bundleSize}KB`);
  console.log(`  Optimization Score: ${metrics.optimizationScore}%`);
  console.log(`  Memoized Components: ${memoizedComponents}/${totalComponents}`);
  console.log(`  useMemo Usage: ${useMemoCount} instances`);
  console.log(`  useCallback Usage: ${useCallbackCount} instances`);
  
  console.log('\n🎯 Recommendations:');
  if (recommendations.length === 0) {
    console.log('  ✅ No performance issues detected!');
  } else {
    recommendations.forEach((rec, index) => {
      console.log(`\n  ${index + 1}. ${rec.message}`);
      console.log(`     Severity: ${rec.severity.toUpperCase()}`);
      if (rec.file) {
        console.log(`     File: ${rec.file}`);
      }
      console.log('     Suggestions:');
      rec.suggestions.forEach(suggestion => {
        console.log(`       • ${suggestion}`);
      });
    });
  }
  
  console.log('\n📈 Performance Score:');
  const score = calculatePerformanceScore();
  console.log(`  Overall Score: ${score}/100`);
  
  if (score >= 90) {
    console.log('  🏆 Excellent performance!');
  } else if (score >= 70) {
    console.log('  ✅ Good performance with room for improvement');
  } else {
    console.log('  ⚠️  Performance needs attention');
  }
}

/**
 * Calculate overall performance score
 */
function calculatePerformanceScore() {
  let score = 100;
  
  // Bundle size penalty
  if (metrics.bundleSize > CONFIG.bundleSizeThreshold) {
    score -= Math.min(20, (metrics.bundleSize - CONFIG.bundleSizeThreshold) / 10);
  }
  
  // Optimization score penalty
  if (metrics.optimizationScore < 70) {
    score -= (70 - metrics.optimizationScore) * 0.3;
  }
  
  // Recommendation penalty
  const highSeverityCount = recommendations.filter(r => r.severity === 'high').length;
  const mediumSeverityCount = recommendations.filter(r => r.severity === 'medium').length;
  
  score -= highSeverityCount * 10;
  score -= mediumSeverityCount * 5;
  
  return Math.max(0, Math.round(score));
}

// Run analysis
console.log('🔍 Analyzing performance...\n');

analyzeBundleSize();
analyzeCodeQuality();
checkAntiPatterns();
generateReport();

console.log('\n✨ Analysis complete!');