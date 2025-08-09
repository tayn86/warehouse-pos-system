#!/usr/bin/env node

/**
 * Bundle Analysis Script
 * Analyzes the built bundle for performance insights
 */

import { readFileSync, existsSync } from 'fs'
import { join } from 'path'

const DIST_DIR = join(process.cwd(), 'dist')
const STATS_FILE = join(DIST_DIR, 'stats.json')

function formatBytes(bytes) {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

function analyzeBundle() {
  console.log('🔍 Analyzing bundle for performance insights...\n')

  if (!existsSync(DIST_DIR)) {
    console.error('❌ Dist directory not found. Run "npm run build" first.')
    process.exit(1)
  }

  // Analyze JavaScript files
  const jsFiles = []
  try {
    const files = readFileSync(join(DIST_DIR, 'index.html'), 'utf8')
    const jsMatches = files.match(/src="([^"]*\.js)"/g)
    
    if (jsMatches) {
      jsMatches.forEach(match => {
        const filename = match.match(/src="([^"]*)"/)[1]
        if (filename.startsWith('/')) {
          const filePath = join(DIST_DIR, filename.slice(1))
          if (existsSync(filePath)) {
            const stats = readFileSync(filePath, 'utf8')
            const size = Buffer.byteLength(stats, 'utf8')
            jsFiles.push({ filename, size })
          }
        }
      })
    }
  } catch (error) {
    console.error('❌ Error reading dist files:', error.message)
    process.exit(1)
  }

  // Sort by size
  jsFiles.sort((a, b) => b.size - a.size)

  console.log('📦 Bundle Analysis Results:\n')
  
  let totalSize = 0
  jsFiles.forEach((file, index) => {
    totalSize += file.size
    const sizeFormatted = formatBytes(file.size)
    const icon = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : '📄'
    console.log(`${icon} ${file.filename}: ${sizeFormatted}`)
  })

  console.log(`\n📊 Total Bundle Size: ${formatBytes(totalSize)}`)
  
  // Performance recommendations
  console.log('\n🚀 Performance Recommendations:')
  
  if (totalSize > 500 * 1024) { // 500KB
    console.log('⚠️  Bundle size is large. Consider:')
    console.log('   - Further code splitting')
    console.log('   - Lazy loading more components')
    console.log('   - Removing unused dependencies')
  } else if (totalSize > 250 * 1024) { // 250KB
    console.log('✅ Bundle size is moderate. Consider:')
    console.log('   - Monitoring for growth')
    console.log('   - Implementing service worker caching')
  } else {
    console.log('🎉 Bundle size is excellent!')
  }

  // Check for large individual files
  const largeFiles = jsFiles.filter(file => file.size > 100 * 1024) // 100KB
  if (largeFiles.length > 0) {
    console.log('\n⚠️  Large files detected:')
    largeFiles.forEach(file => {
      console.log(`   - ${file.filename}: ${formatBytes(file.size)}`)
    })
    console.log('   Consider splitting these files further.')
  }

  // Performance score
  let score = 100
  if (totalSize > 500 * 1024) score -= 30
  else if (totalSize > 250 * 1024) score -= 15
  
  if (largeFiles.length > 2) score -= 20
  else if (largeFiles.length > 0) score -= 10

  console.log(`\n📈 Performance Score: ${score}/100`)
  
  if (score >= 90) {
    console.log('🎉 Excellent performance!')
  } else if (score >= 70) {
    console.log('✅ Good performance with room for improvement.')
  } else {
    console.log('⚠️  Performance needs optimization.')
  }
}

// Run analysis
analyzeBundle()