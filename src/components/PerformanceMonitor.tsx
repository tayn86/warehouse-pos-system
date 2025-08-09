import { memo, useEffect, useState } from 'react'

interface PerformanceMetrics {
  fcp: number | null
  lcp: number | null
  fid: number | null
  cls: number | null
  ttfb: number | null
}

const PerformanceMonitor = memo(() => {
  const [metrics, setMetrics] = useState<PerformanceMetrics>({
    fcp: null,
    lcp: null,
    fid: null,
    cls: null,
    ttfb: null
  })

  useEffect(() => {
    // Performance optimization: Only run in development
    if (process.env.NODE_ENV !== 'development') return

    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        switch (entry.entryType) {
          case 'paint':
            if (entry.name === 'first-contentful-paint') {
              setMetrics(prev => ({ ...prev, fcp: entry.startTime }))
            }
            break
          case 'largest-contentful-paint':
            setMetrics(prev => ({ ...prev, lcp: entry.startTime }))
            break
          case 'first-input':
            setMetrics(prev => ({ ...prev, fid: entry.processingStart - entry.startTime }))
            break
          case 'layout-shift':
            setMetrics(prev => ({ ...prev, cls: (prev.cls || 0) + (entry as any).value }))
            break
        }
      }
    })

    // Observe Core Web Vitals
    observer.observe({ entryTypes: ['paint', 'largest-contentful-paint', 'first-input', 'layout-shift'] })

    // Measure TTFB
    const navigationEntry = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming
    if (navigationEntry) {
      setMetrics(prev => ({ ...prev, ttfb: navigationEntry.responseStart - navigationEntry.requestStart }))
    }

    return () => observer.disconnect()
  }, [])

  const getScore = (metric: keyof PerformanceMetrics): number => {
    const value = metrics[metric]
    if (value === null) return 0

    switch (metric) {
      case 'fcp':
        return value < 1800 ? 100 : value < 3000 ? 50 : 0
      case 'lcp':
        return value < 2500 ? 100 : value < 4000 ? 50 : 0
      case 'fid':
        return value < 100 ? 100 : value < 300 ? 50 : 0
      case 'cls':
        return value < 0.1 ? 100 : value < 0.25 ? 50 : 0
      case 'ttfb':
        return value < 800 ? 100 : value < 1800 ? 50 : 0
      default:
        return 0
    }
  }

  const getScoreColor = (score: number): string => {
    if (score >= 90) return 'text-green-600'
    if (score >= 50) return 'text-yellow-600'
    return 'text-red-600'
  }

  const formatMetric = (value: number | null, unit: string): string => {
    if (value === null) return 'N/A'
    return `${value.toFixed(2)}${unit}`
  }

  // Performance optimization: Only render in development
  if (process.env.NODE_ENV !== 'development') return null

  return (
    <div className="fixed bottom-4 right-4 bg-white border border-gray-200 rounded-lg shadow-lg p-4 max-w-sm z-50">
      <h3 className="text-sm font-medium text-gray-900 mb-3">Performance Monitor</h3>
      <div className="space-y-2 text-xs">
        <div className="flex justify-between">
          <span className="text-gray-600">FCP:</span>
          <span className={getScoreColor(getScore('fcp'))}>
            {formatMetric(metrics.fcp, 'ms')} ({getScore('fcp')}/100)
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-600">LCP:</span>
          <span className={getScoreColor(getScore('lcp'))}>
            {formatMetric(metrics.lcp, 'ms')} ({getScore('lcp')}/100)
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-600">FID:</span>
          <span className={getScoreColor(getScore('fid'))}>
            {formatMetric(metrics.fid, 'ms')} ({getScore('fid')}/100)
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-600">CLS:</span>
          <span className={getScoreColor(getScore('cls'))}>
            {formatMetric(metrics.cls, '')} ({getScore('cls')}/100)
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-600">TTFB:</span>
          <span className={getScoreColor(getScore('ttfb'))}>
            {formatMetric(metrics.ttfb, 'ms')} ({getScore('ttfb')}/100)
          </span>
        </div>
      </div>
    </div>
  )
})

PerformanceMonitor.displayName = 'PerformanceMonitor'

export default PerformanceMonitor