/**
 * Virtual scrolling hook for warehouse POS system
 * Optimizes rendering of large product lists and inventory tables
 */

import { useState, useEffect, useCallback, useMemo } from 'react';

export const useVirtualization = ({
  itemCount,
  itemHeight,
  containerHeight,
  overscan = 5,
  scrollElement = null,
}) => {
  const [scrollTop, setScrollTop] = useState(0);
  const [isScrolling, setIsScrolling] = useState(false);

  // Calculate visible range
  const visibleRange = useMemo(() => {
    const visibleStart = Math.floor(scrollTop / itemHeight);
    const visibleEnd = Math.min(
      itemCount - 1,
      Math.ceil((scrollTop + containerHeight) / itemHeight)
    );

    // Add overscan items
    const start = Math.max(0, visibleStart - overscan);
    const end = Math.min(itemCount - 1, visibleEnd + overscan);

    return { start, end };
  }, [scrollTop, itemHeight, containerHeight, itemCount, overscan]);

  // Calculate total height
  const totalHeight = itemCount * itemHeight;

  // Handle scroll events
  const handleScroll = useCallback((event) => {
    const scrollTop = event.target.scrollTop;
    setScrollTop(scrollTop);
    setIsScrolling(true);
  }, []);

  // Debounce scroll end detection
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setIsScrolling(false);
    }, 150);

    return () => clearTimeout(timeoutId);
  }, [scrollTop]);

  // Attach scroll listener
  useEffect(() => {
    const element = scrollElement || window;
    element.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      element.removeEventListener('scroll', handleScroll);
    };
  }, [handleScroll, scrollElement]);

  // Get visible items
  const getVisibleItems = useCallback((items) => {
    return items.slice(visibleRange.start, visibleRange.end + 1);
  }, [visibleRange]);

  // Get item style for positioning
  const getItemStyle = useCallback((index) => ({
    position: 'absolute',
    top: index * itemHeight,
    height: itemHeight,
    width: '100%',
  }), [itemHeight]);

  return {
    visibleRange,
    totalHeight,
    isScrolling,
    getVisibleItems,
    getItemStyle,
  };
};

/**
 * Hook for grid virtualization (2D virtualization)
 */
export const useGridVirtualization = ({
  rowCount,
  columnCount,
  rowHeight,
  columnWidth,
  containerHeight,
  containerWidth,
  overscan = 5,
}) => {
  const [scrollTop, setScrollTop] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);

  // Calculate visible ranges
  const visibleRanges = useMemo(() => {
    const visibleRowStart = Math.floor(scrollTop / rowHeight);
    const visibleRowEnd = Math.min(
      rowCount - 1,
      Math.ceil((scrollTop + containerHeight) / rowHeight)
    );

    const visibleColStart = Math.floor(scrollLeft / columnWidth);
    const visibleColEnd = Math.min(
      columnCount - 1,
      Math.ceil((scrollLeft + containerWidth) / columnWidth)
    );

    return {
      rowStart: Math.max(0, visibleRowStart - overscan),
      rowEnd: Math.min(rowCount - 1, visibleRowEnd + overscan),
      colStart: Math.max(0, visibleColStart - overscan),
      colEnd: Math.min(columnCount - 1, visibleColEnd + overscan),
    };
  }, [
    scrollTop,
    scrollLeft,
    rowHeight,
    columnWidth,
    containerHeight,
    containerWidth,
    rowCount,
    columnCount,
    overscan,
  ]);

  const totalHeight = rowCount * rowHeight;
  const totalWidth = columnCount * columnWidth;

  const handleScroll = useCallback((event) => {
    setScrollTop(event.target.scrollTop);
    setScrollLeft(event.target.scrollLeft);
  }, []);

  const getCellStyle = useCallback((rowIndex, colIndex) => ({
    position: 'absolute',
    top: rowIndex * rowHeight,
    left: colIndex * columnWidth,
    height: rowHeight,
    width: columnWidth,
  }), [rowHeight, columnWidth]);

  return {
    visibleRanges,
    totalHeight,
    totalWidth,
    handleScroll,
    getCellStyle,
  };
};

/**
 * Hook for infinite scrolling with performance optimization
 */
export const useInfiniteScroll = ({
  hasNextPage,
  loadMore,
  threshold = 200,
  initialLoad = true,
}) => {
  const [isFetching, setIsFetching] = useState(false);
  const [error, setError] = useState(null);

  const handleScroll = useCallback(() => {
    if (isFetching || !hasNextPage) return;

    const scrollTop = window.pageYOffset;
    const scrollHeight = document.documentElement.scrollHeight;
    const clientHeight = document.documentElement.clientHeight;

    if (scrollTop + clientHeight >= scrollHeight - threshold) {
      setIsFetching(true);
      setError(null);

      loadMore()
        .then(() => {
          setIsFetching(false);
        })
        .catch((err) => {
          setError(err);
          setIsFetching(false);
        });
    }
  }, [isFetching, hasNextPage, loadMore, threshold]);

  useEffect(() => {
    if (initialLoad && hasNextPage && !isFetching) {
      setIsFetching(true);
      loadMore()
        .then(() => setIsFetching(false))
        .catch((err) => {
          setError(err);
          setIsFetching(false);
        });
    }
  }, [initialLoad, hasNextPage, loadMore, isFetching]);

  useEffect(() => {
    const throttledHandleScroll = throttle(handleScroll, 200);
    window.addEventListener('scroll', throttledHandleScroll);

    return () => {
      window.removeEventListener('scroll', throttledHandleScroll);
    };
  }, [handleScroll]);

  return { isFetching, error };
};

/**
 * Optimized list component for POS product lists
 */
export const VirtualizedProductList = ({
  products,
  onProductSelect,
  itemHeight = 80,
  containerHeight = 400,
}) => {
  const {
    visibleRange,
    totalHeight,
    getVisibleItems,
    getItemStyle,
  } = useVirtualization({
    itemCount: products.length,
    itemHeight,
    containerHeight,
  });

  const visibleProducts = getVisibleItems(products);

  return (
    <div
      style={{
        height: containerHeight,
        overflow: 'auto',
        position: 'relative',
      }}
    >
      <div style={{ height: totalHeight, position: 'relative' }}>
        {visibleProducts.map((product, index) => {
          const actualIndex = visibleRange.start + index;
          return (
            <div
              key={product.id}
              style={getItemStyle(actualIndex)}
              onClick={() => onProductSelect(product)}
            >
              <ProductItem product={product} />
            </div>
          );
        })}
      </div>
    </div>
  );
};

/**
 * Optimized inventory grid for large datasets
 */
export const VirtualizedInventoryGrid = ({
  inventory,
  columns = 4,
  itemHeight = 120,
  itemWidth = 200,
  containerHeight = 600,
  containerWidth = 800,
}) => {
  const rowCount = Math.ceil(inventory.length / columns);

  const {
    visibleRanges,
    totalHeight,
    totalWidth,
    handleScroll,
    getCellStyle,
  } = useGridVirtualization({
    rowCount,
    columnCount: columns,
    rowHeight: itemHeight,
    columnWidth: itemWidth,
    containerHeight,
    containerWidth,
  });

  const visibleItems = [];
  for (let row = visibleRanges.rowStart; row <= visibleRanges.rowEnd; row++) {
    for (let col = visibleRanges.colStart; col <= visibleRanges.colEnd; col++) {
      const index = row * columns + col;
      if (index < inventory.length) {
        visibleItems.push({
          item: inventory[index],
          rowIndex: row,
          colIndex: col,
          index,
        });
      }
    }
  }

  return (
    <div
      style={{
        height: containerHeight,
        width: containerWidth,
        overflow: 'auto',
        position: 'relative',
      }}
      onScroll={handleScroll}
    >
      <div
        style={{
          height: totalHeight,
          width: totalWidth,
          position: 'relative',
        }}
      >
        {visibleItems.map(({ item, rowIndex, colIndex, index }) => (
          <div
            key={item.id}
            style={getCellStyle(rowIndex, colIndex)}
          >
            <InventoryCard item={item} />
          </div>
        ))}
      </div>
    </div>
  );
};

// Utility function for throttling
function throttle(func, delay) {
  let timeoutId;
  let lastExecTime = 0;
  
  return function (...args) {
    const currentTime = Date.now();
    
    if (currentTime - lastExecTime > delay) {
      func.apply(this, args);
      lastExecTime = currentTime;
    } else {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        func.apply(this, args);
        lastExecTime = Date.now();
      }, delay - (currentTime - lastExecTime));
    }
  };
}

// Placeholder components (would be implemented elsewhere)
const ProductItem = ({ product }) => (
  <div style={{ padding: '10px', border: '1px solid #ccc' }}>
    <div>{product.name}</div>
    <div>${product.price}</div>
  </div>
);

const InventoryCard = ({ item }) => (
  <div style={{ padding: '5px', border: '1px solid #ddd' }}>
    <div>{item.name}</div>
    <div>Qty: {item.quantity}</div>
  </div>
);