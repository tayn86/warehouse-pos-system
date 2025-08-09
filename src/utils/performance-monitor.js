/**
 * Performance monitoring utilities for the warehouse POS system
 * Tracks Core Web Vitals, custom metrics, and provides real-time monitoring
 */

class PerformanceMonitor {
  constructor() {
    this.metrics = new Map();
    this.observers = new Map();
    this.isEnabled = process.env.NODE_ENV !== 'test';
    this.reportingEndpoint = process.env.REACT_APP_PERFORMANCE_ENDPOINT;
    
    if (this.isEnabled) {
      this.initializeObservers();
      this.schedulePeriodicReporting();
    }
  }

  /**
   * Initialize all performance observers
   */
  initializeObservers() {
    this.measureLCP();
    this.measureFID();
    this.measureCLS();
    this.measureFCP();
    this.measureTTFB();
    this.measureLongTasks();
    this.measureResourceTiming();
  }

  /**
   * Measure Largest Contentful Paint (LCP)
   */
  measureLCP() {
    try {
      const observer = new PerformanceObserver((entryList) => {
        const entries = entryList.getEntries();
        const lastEntry = entries[entries.length - 1];
        
        this.recordMetric('LCP', {
          value: lastEntry.startTime,
          timestamp: Date.now(),
          element: lastEntry.element?.tagName || 'unknown',
          url: lastEntry.url || window.location.href,
        });
      });
      
      observer.observe({ type: 'largest-contentful-paint', buffered: true });
      this.observers.set('LCP', observer);
    } catch (e) {
      console.warn('LCP measurement not supported:', e);
    }
  }

  /**
   * Measure First Input Delay (FID)
   */
  measureFID() {
    try {
      const observer = new PerformanceObserver((entryList) => {
        for (const entry of entryList.getEntries()) {
          const fidValue = entry.processingStart - entry.startTime;
          
          this.recordMetric('FID', {
            value: fidValue,
            timestamp: Date.now(),
            eventType: entry.name,
            target: entry.target?.tagName || 'unknown',
          });
        }
      });
      
      observer.observe({ type: 'first-input', buffered: true });
      this.observers.set('FID', observer);
    } catch (e) {
      console.warn('FID measurement not supported:', e);
    }
  }

  /**
   * Measure Cumulative Layout Shift (CLS)
   */
  measureCLS() {
    try {
      let clsValue = 0;
      let sessionValue = 0;
      let sessionEntries = [];
      
      const observer = new PerformanceObserver((entryList) => {
        for (const entry of entryList.getEntries()) {
          if (!entry.hadRecentInput) {
            const firstSessionEntry = sessionEntries[0];
            const lastSessionEntry = sessionEntries[sessionEntries.length - 1];
            
            if (sessionValue &&
                entry.startTime - lastSessionEntry.startTime < 1000 &&
                entry.startTime - firstSessionEntry.startTime < 5000) {
              sessionValue += entry.value;
              sessionEntries.push(entry);
            } else {
              sessionValue = entry.value;
              sessionEntries = [entry];
            }
            
            if (sessionValue > clsValue) {
              clsValue = sessionValue;
              
              this.recordMetric('CLS', {
                value: clsValue,
                timestamp: Date.now(),
                entries: sessionEntries.length,
                sources: sessionEntries.map(e => ({
                  element: e.sources?.[0]?.node?.tagName || 'unknown',
                  had_recent_input: e.hadRecentInput,
                })),
              });
            }
          }
        }
      });
      
      observer.observe({ type: 'layout-shift', buffered: true });
      this.observers.set('CLS', observer);
    } catch (e) {
      console.warn('CLS measurement not supported:', e);
    }
  }

  /**
   * Measure First Contentful Paint (FCP)
   */
  measureFCP() {
    try {
      const observer = new PerformanceObserver((entryList) => {
        for (const entry of entryList.getEntries()) {
          if (entry.name === 'first-contentful-paint') {
            this.recordMetric('FCP', {
              value: entry.startTime,
              timestamp: Date.now(),
            });
          }
        }
      });
      
      observer.observe({ type: 'paint', buffered: true });
      this.observers.set('FCP', observer);
    } catch (e) {
      console.warn('FCP measurement not supported:', e);
    }
  }

  /**
   * Measure Time to First Byte (TTFB)
   */
  measureTTFB() {
    try {
      const observer = new PerformanceObserver((entryList) => {
        for (const entry of entryList.getEntries()) {
          if (entry.entryType === 'navigation') {
            const ttfb = entry.responseStart - entry.requestStart;
            
            this.recordMetric('TTFB', {
              value: ttfb,
              timestamp: Date.now(),
              transferSize: entry.transferSize,
              encodedBodySize: entry.encodedBodySize,
            });
          }
        }
      });
      
      observer.observe({ type: 'navigation', buffered: true });
      this.observers.set('TTFB', observer);
    } catch (e) {
      console.warn('TTFB measurement not supported:', e);
    }
  }

  /**
   * Measure Long Tasks (blocking main thread > 50ms)
   */
  measureLongTasks() {
    try {
      const observer = new PerformanceObserver((entryList) => {
        for (const entry of entryList.getEntries()) {
          this.recordMetric('LONG_TASK', {
            value: entry.duration,
            timestamp: Date.now(),
            startTime: entry.startTime,
            attribution: entry.attribution?.[0]?.name || 'unknown',
          });
        }
      });
      
      observer.observe({ type: 'longtask', buffered: true });
      this.observers.set('LONG_TASK', observer);
    } catch (e) {
      console.warn('Long task measurement not supported:', e);
    }
  }

  /**
   * Measure Resource Loading Performance
   */
  measureResourceTiming() {
    try {
      const observer = new PerformanceObserver((entryList) => {
        for (const entry of entryList.getEntries()) {
          // Only track slow resources (> 1s) or large resources (> 100KB)
          const duration = entry.responseEnd - entry.startTime;
          const size = entry.transferSize || 0;
          
          if (duration > 1000 || size > 100000) {
            this.recordMetric('RESOURCE_TIMING', {
              name: entry.name,
              duration: duration,
              size: size,
              timestamp: Date.now(),
              type: this.getResourceType(entry.name),
              cached: entry.transferSize === 0,
            });
          }
        }
      });
      
      observer.observe({ type: 'resource', buffered: true });
      this.observers.set('RESOURCE_TIMING', observer);
    } catch (e) {
      console.warn('Resource timing measurement not supported:', e);
    }
  }

  /**
   * Custom metric for POS-specific operations
   */
  measureCustomMetric(name, value, metadata = {}) {
    this.recordMetric(`CUSTOM_${name.toUpperCase()}`, {
      value,
      timestamp: Date.now(),
      ...metadata,
    });
  }

  /**
   * Measure barcode scan performance
   */
  measureBarcodeScan(duration, success = true) {
    this.measureCustomMetric('BARCODE_SCAN', duration, {
      success,
      operation: 'barcode_scan',
    });
  }

  /**
   * Measure inventory lookup performance
   */
  measureInventoryLookup(duration, itemCount = 1) {
    this.measureCustomMetric('INVENTORY_LOOKUP', duration, {
      itemCount,
      operation: 'inventory_lookup',
    });
  }

  /**
   * Measure transaction processing performance
   */
  measureTransaction(duration, itemCount, total) {
    this.measureCustomMetric('TRANSACTION_PROCESS', duration, {
      itemCount,
      total,
      operation: 'transaction_process',
    });
  }

  /**
   * Record a metric value
   */
  recordMetric(name, data) {
    if (!this.metrics.has(name)) {
      this.metrics.set(name, []);
    }
    
    const metricData = {
      ...data,
      userAgent: navigator.userAgent,
      url: window.location.href,
      timestamp: data.timestamp || Date.now(),
    };
    
    this.metrics.get(name).push(metricData);
    
    // Keep only last 100 entries per metric to prevent memory leaks
    if (this.metrics.get(name).length > 100) {
      this.metrics.get(name).shift();
    }
    
    // Real-time alerting for critical performance issues
    this.checkPerformanceThresholds(name, data.value);
    
    // Debug logging in development
    if (process.env.NODE_ENV === 'development') {
      console.log(`📊 Performance Metric [${name}]:`, data);
    }
  }

  /**
   * Check if metric values exceed performance thresholds
   */
  checkPerformanceThresholds(metricName, value) {
    const thresholds = {
      LCP: 2500, // 2.5s
      FID: 100,  // 100ms
      CLS: 0.1,  // 0.1
      FCP: 1800, // 1.8s
      TTFB: 800, // 800ms
      LONG_TASK: 200, // 200ms
      CUSTOM_BARCODE_SCAN: 500, // 500ms
      CUSTOM_INVENTORY_LOOKUP: 200, // 200ms
      CUSTOM_TRANSACTION_PROCESS: 1000, // 1s
    };
    
    const threshold = thresholds[metricName];
    if (threshold && value > threshold) {
      console.warn(`⚠️ Performance threshold exceeded for ${metricName}: ${value} > ${threshold}`);
      
      // Send alert to monitoring service
      this.sendAlert(metricName, value, threshold);
    }
  }

  /**
   * Send performance alert
   */
  sendAlert(metricName, value, threshold) {
    if (this.reportingEndpoint) {
      fetch(`${this.reportingEndpoint}/alerts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'performance_threshold_exceeded',
          metric: metricName,
          value,
          threshold,
          timestamp: Date.now(),
          url: window.location.href,
        }),
      }).catch(e => console.warn('Failed to send performance alert:', e));
    }
  }

  /**
   * Get all recorded metrics
   */
  getMetrics() {
    const result = {};
    for (const [name, values] of this.metrics.entries()) {
      result[name] = values;
    }
    return result;
  }

  /**
   * Get performance summary
   */
  getPerformanceSummary() {
    const summary = {};
    
    for (const [name, values] of this.metrics.entries()) {
      if (values.length > 0) {
        const numericValues = values.map(v => v.value).filter(v => typeof v === 'number');
        
        if (numericValues.length > 0) {
          summary[name] = {
            count: values.length,
            avg: numericValues.reduce((a, b) => a + b, 0) / numericValues.length,
            min: Math.min(...numericValues),
            max: Math.max(...numericValues),
            latest: values[values.length - 1],
          };
        }
      }
    }
    
    return summary;
  }

  /**
   * Send metrics to reporting endpoint
   */
  reportMetrics() {
    if (!this.reportingEndpoint) return;
    
    const summary = this.getPerformanceSummary();
    if (Object.keys(summary).length === 0) return;
    
    fetch(`${this.reportingEndpoint}/metrics`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        summary,
        timestamp: Date.now(),
        url: window.location.href,
        userAgent: navigator.userAgent,
      }),
    }).catch(e => console.warn('Failed to report metrics:', e));
  }

  /**
   * Schedule periodic metric reporting
   */
  schedulePeriodicReporting() {
    // Report metrics every 5 minutes
    setInterval(() => {
      this.reportMetrics();
    }, 5 * 60 * 1000);
    
    // Report on page unload
    window.addEventListener('beforeunload', () => {
      this.reportMetrics();
    });
  }

  /**
   * Determine resource type from URL
   */
  getResourceType(url) {
    if (url.match(/\.(js|jsx|ts|tsx)$/)) return 'script';
    if (url.match(/\.(css|scss|sass)$/)) return 'stylesheet';
    if (url.match(/\.(png|jpg|jpeg|gif|svg|webp)$/)) return 'image';
    if (url.match(/\.(woff|woff2|ttf|eot)$/)) return 'font';
    if (url.includes('/api/')) return 'api';
    return 'other';
  }

  /**
   * Clear all metrics
   */
  clearMetrics() {
    this.metrics.clear();
  }

  /**
   * Disconnect all observers
   */
  disconnect() {
    for (const observer of this.observers.values()) {
      observer.disconnect();
    }
    this.observers.clear();
  }
}

// Create global instance
const performanceMonitor = new PerformanceMonitor();

// Export for use in React components
export default performanceMonitor;

// Convenience exports for common POS operations
export const measureBarcodeScan = (duration, success) => 
  performanceMonitor.measureBarcodeScan(duration, success);

export const measureInventoryLookup = (duration, itemCount) => 
  performanceMonitor.measureInventoryLookup(duration, itemCount);

export const measureTransaction = (duration, itemCount, total) => 
  performanceMonitor.measureTransaction(duration, itemCount, total);

export const getPerformanceSummary = () => 
  performanceMonitor.getPerformanceSummary();