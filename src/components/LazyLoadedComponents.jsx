/**
 * Lazy-loaded components for the warehouse POS system
 * Implements code splitting to reduce initial bundle size
 */

import React, { Suspense, lazy } from 'react';
import LoadingSpinner from './LoadingSpinner';
import ErrorBoundary from './ErrorBoundary';

// Route-based code splitting - Main pages
export const Dashboard = lazy(() => 
  import('../pages/Dashboard').then(module => ({ default: module.Dashboard }))
);

export const Inventory = lazy(() => 
  import('../pages/Inventory').then(module => ({ default: module.Inventory }))
);

export const Checkout = lazy(() => 
  import('../pages/Checkout').then(module => ({ default: module.Checkout }))
);

export const Reports = lazy(() => 
  import('../pages/Reports').then(module => ({ default: module.Reports }))
);

export const Settings = lazy(() => 
  import('../pages/Settings').then(module => ({ default: module.Settings }))
);

// Feature-based code splitting - Heavy components
export const BarcodeScanner = lazy(() => 
  import('./BarcodeScanner').then(module => ({ default: module.BarcodeScanner }))
);

export const ReceiptPrinter = lazy(() => 
  import('./ReceiptPrinter').then(module => ({ default: module.ReceiptPrinter }))
);

export const ProductGrid = lazy(() => 
  import('./ProductGrid').then(module => ({ default: module.ProductGrid }))
);

export const InventoryTable = lazy(() => 
  import('./InventoryTable').then(module => ({ default: module.InventoryTable }))
);

export const CustomerSearch = lazy(() => 
  import('./CustomerSearch').then(module => ({ default: module.CustomerSearch }))
);

// Advanced analytics - Only load when needed
export const AdvancedAnalytics = lazy(() => 
  import('./AdvancedAnalytics').then(module => ({ default: module.AdvancedAnalytics }))
);

export const ReportGenerator = lazy(() => 
  import('./ReportGenerator').then(module => ({ default: module.ReportGenerator }))
);

// External integrations - Load on demand
export const PaymentProcessor = lazy(() => 
  import('./PaymentProcessor').then(module => ({ default: module.PaymentProcessor }))
);

export const TaxCalculator = lazy(() => 
  import('./TaxCalculator').then(module => ({ default: module.TaxCalculator }))
);

/**
 * Higher-order component for wrapping lazy components with loading states
 */
export const withLazyLoading = (LazyComponent, fallback = <LoadingSpinner />) => {
  return React.forwardRef((props, ref) => (
    <ErrorBoundary>
      <Suspense fallback={fallback}>
        <LazyComponent {...props} ref={ref} />
      </Suspense>
    </ErrorBoundary>
  ));
};

/**
 * Hook for dynamically importing components based on user permissions
 */
export const useDynamicImport = (modulePath, enabled = true) => {
  const [Component, setComponent] = React.useState(null);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState(null);

  React.useEffect(() => {
    if (!enabled) return;

    setLoading(true);
    setError(null);

    import(modulePath)
      .then(module => {
        setComponent(() => module.default);
        setLoading(false);
      })
      .catch(err => {
        console.error(`Failed to load module: ${modulePath}`, err);
        setError(err);
        setLoading(false);
      });
  }, [modulePath, enabled]);

  return { Component, loading, error };
};

/**
 * Preloader for critical components
 */
export const preloadCriticalComponents = () => {
  // Preload components that are likely to be used soon
  const criticalComponents = [
    () => import('./BarcodeScanner'),
    () => import('./ProductGrid'),
    () => import('../pages/Checkout'),
  ];

  // Use requestIdleCallback to preload during idle time
  if ('requestIdleCallback' in window) {
    criticalComponents.forEach(loadComponent => {
      window.requestIdleCallback(() => {
        loadComponent().catch(err => 
          console.warn('Failed to preload component:', err)
        );
      });
    });
  } else {
    // Fallback for browsers without requestIdleCallback
    setTimeout(() => {
      criticalComponents.forEach(loadComponent => {
        loadComponent().catch(err => 
          console.warn('Failed to preload component:', err)
        );
      });
    }, 2000);
  }
};

/**
 * Route-based component loader with user role filtering
 */
export const RouteComponentLoader = ({ 
  route, 
  userRole, 
  fallback = <LoadingSpinner /> 
}) => {
  const routeComponentMap = {
    '/dashboard': { 
      component: Dashboard, 
      roles: ['admin', 'manager', 'cashier'] 
    },
    '/inventory': { 
      component: Inventory, 
      roles: ['admin', 'manager'] 
    },
    '/checkout': { 
      component: Checkout, 
      roles: ['admin', 'manager', 'cashier'] 
    },
    '/reports': { 
      component: Reports, 
      roles: ['admin', 'manager'] 
    },
    '/settings': { 
      component: Settings, 
      roles: ['admin'] 
    },
  };

  const routeConfig = routeComponentMap[route];
  
  if (!routeConfig) {
    return <div>Route not found</div>;
  }

  if (!routeConfig.roles.includes(userRole)) {
    return <div>Access denied</div>;
  }

  const LazyComponent = withLazyLoading(routeConfig.component, fallback);
  
  return <LazyComponent />;
};

/**
 * Progressive component loader for large lists
 */
export const ProgressiveLoader = ({ 
  items, 
  renderItem, 
  chunkSize = 20, 
  loadDelay = 100 
}) => {
  const [visibleItems, setVisibleItems] = React.useState([]);
  const [currentIndex, setCurrentIndex] = React.useState(0);

  React.useEffect(() => {
    if (currentIndex < items.length) {
      const timeoutId = setTimeout(() => {
        const nextChunk = items.slice(currentIndex, currentIndex + chunkSize);
        setVisibleItems(prev => [...prev, ...nextChunk]);
        setCurrentIndex(prev => prev + chunkSize);
      }, loadDelay);

      return () => clearTimeout(timeoutId);
    }
  }, [items, currentIndex, chunkSize, loadDelay]);

  return (
    <div>
      {visibleItems.map(renderItem)}
      {currentIndex < items.length && (
        <div style={{ textAlign: 'center', padding: '20px' }}>
          <LoadingSpinner />
        </div>
      )}
    </div>
  );
};

// Export wrapped components for easy use
export const LazyDashboard = withLazyLoading(Dashboard);
export const LazyInventory = withLazyLoading(Inventory);
export const LazyCheckout = withLazyLoading(Checkout);
export const LazyReports = withLazyLoading(Reports);
export const LazySettings = withLazyLoading(Settings);

export const LazyBarcodeScanner = withLazyLoading(BarcodeScanner);
export const LazyReceiptPrinter = withLazyLoading(ReceiptPrinter);
export const LazyProductGrid = withLazyLoading(ProductGrid);
export const LazyInventoryTable = withLazyLoading(InventoryTable);
export const LazyCustomerSearch = withLazyLoading(CustomerSearch);

export const LazyAdvancedAnalytics = withLazyLoading(AdvancedAnalytics);
export const LazyReportGenerator = withLazyLoading(ReportGenerator);
export const LazyPaymentProcessor = withLazyLoading(PaymentProcessor);
export const LazyTaxCalculator = withLazyLoading(TaxCalculator);