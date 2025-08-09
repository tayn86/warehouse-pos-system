import { memo } from 'react'
import { Product } from '@/store'
import { format } from 'date-fns'
import clsx from 'clsx'

interface ProductListProps {
  products: Product[]
  compact?: boolean
  onProductClick?: (product: Product) => void
}

const ProductList = memo(({ products, compact = false, onProductClick }: ProductListProps) => {
  if (products.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        No products found
      </div>
    )
  }

  return (
    <div className={compact ? 'space-y-2' : 'space-y-3'}>
      {products.map((product) => (
        <div
          key={product.id}
          className={clsx(
            'bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer',
            compact && 'p-3'
          )}
          onClick={() => onProductClick?.(product)}
        >
          <div className="flex items-center justify-between">
            <div className="flex-1 min-w-0">
              <h3 className={clsx(
                'font-medium text-gray-900 truncate',
                compact ? 'text-sm' : 'text-base'
              )}>
                {product.name}
              </h3>
              <p className={clsx(
                'text-gray-500',
                compact ? 'text-xs' : 'text-sm'
              )}>
                SKU: {product.sku} • {product.category}
              </p>
            </div>
            <div className="flex items-center space-x-4 ml-4">
              <div className="text-right">
                <p className={clsx(
                  'font-medium text-gray-900',
                  compact ? 'text-sm' : 'text-base'
                )}>
                  ${product.price.toFixed(2)}
                </p>
                <p className={clsx(
                  'text-gray-500',
                  compact ? 'text-xs' : 'text-sm'
                )}>
                  Qty: {product.quantity}
                </p>
              </div>
              {!compact && (
                <div className="text-right text-xs text-gray-400">
                  {format(product.lastUpdated, 'MMM dd, yyyy')}
                </div>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
})

ProductList.displayName = 'ProductList'

export default ProductList