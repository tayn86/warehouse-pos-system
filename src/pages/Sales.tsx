import { memo, useState, useMemo } from 'react'
import { useSales, useProducts, useStore } from '@/store'
import { format } from 'date-fns'

const Sales = memo(() => {
  const sales = useSales()
  const products = useProducts()
  const { addSale } = useStore()
  const [selectedProducts, setSelectedProducts] = useState<Array<{
    productId: string
    quantity: number
  }>>([])

  // Performance optimization: Memoized total calculation
  const total = useMemo(() => {
    return selectedProducts.reduce((sum, item) => {
      const product = products.find(p => p.id === item.productId)
      return sum + (product?.price || 0) * item.quantity
    }, 0)
  }, [selectedProducts, products])

  const handleAddProduct = (productId: string) => {
    setSelectedProducts(prev => {
      const existing = prev.find(item => item.productId === productId)
      if (existing) {
        return prev.map(item =>
          item.productId === productId
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      }
      return [...prev, { productId, quantity: 1 }]
    })
  }

  const handleUpdateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      setSelectedProducts(prev => prev.filter(item => item.productId !== productId))
    } else {
      setSelectedProducts(prev =>
        prev.map(item =>
          item.productId === productId ? { ...item, quantity } : item
        )
      )
    }
  }

  const handleCheckout = () => {
    if (selectedProducts.length === 0) return

    const sale = {
      id: Date.now().toString(),
      products: selectedProducts.map(item => {
        const product = products.find(p => p.id === item.productId)!
        return {
          productId: item.productId,
          name: product.name,
          quantity: item.quantity,
          price: product.price
        }
      }),
      total,
      date: new Date()
    }

    addSale(sale)
    setSelectedProducts([])
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Sales</h1>
        <p className="text-gray-600">Process transactions and manage sales</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Product Selection */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h2 className="text-lg font-medium text-gray-900 mb-4">Select Products</h2>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {products.map((product) => (
              <div
                key={product.id}
                className="flex items-center justify-between p-3 border border-gray-200 rounded-lg hover:bg-gray-50"
              >
                <div>
                  <h3 className="font-medium text-gray-900">{product.name}</h3>
                  <p className="text-sm text-gray-500">
                    ${product.price.toFixed(2)} • Stock: {product.quantity}
                  </p>
                </div>
                <button
                  onClick={() => handleAddProduct(product.id)}
                  disabled={product.quantity === 0}
                  className="px-3 py-1 bg-primary-500 text-white rounded-md hover:bg-primary-600 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Add
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Cart */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h2 className="text-lg font-medium text-gray-900 mb-4">Cart</h2>
          {selectedProducts.length === 0 ? (
            <p className="text-gray-500 text-center py-8">No products selected</p>
          ) : (
            <>
              <div className="space-y-3 mb-4">
                {selectedProducts.map((item) => {
                  const product = products.find(p => p.id === item.productId)!
                  return (
                    <div key={item.productId} className="flex items-center justify-between">
                      <div>
                        <h3 className="font-medium text-gray-900">{product.name}</h3>
                        <p className="text-sm text-gray-500">
                          ${product.price.toFixed(2)} each
                        </p>
                      </div>
                      <div className="flex items-center space-x-2">
                        <input
                          type="number"
                          min="1"
                          max={product.quantity}
                          value={item.quantity}
                          onChange={(e) => handleUpdateQuantity(item.productId, parseInt(e.target.value) || 0)}
                          className="w-16 px-2 py-1 border border-gray-300 rounded text-center"
                        />
                        <span className="text-sm text-gray-500">
                          ${(product.price * item.quantity).toFixed(2)}
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
              <div className="border-t pt-4">
                <div className="flex justify-between items-center mb-4">
                  <span className="text-lg font-medium text-gray-900">Total:</span>
                  <span className="text-2xl font-bold text-gray-900">
                    ${total.toFixed(2)}
                  </span>
                </div>
                <button
                  onClick={handleCheckout}
                  className="w-full bg-green-500 text-white py-3 px-4 rounded-md hover:bg-green-600 font-medium"
                >
                  Complete Sale
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Recent Sales */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h2 className="text-lg font-medium text-gray-900 mb-4">Recent Sales</h2>
        <div className="space-y-3">
          {sales.slice(-5).reverse().map((sale) => (
            <div key={sale.id} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
              <div>
                <p className="font-medium text-gray-900">
                  {sale.products.length} item(s)
                </p>
                <p className="text-sm text-gray-500">
                  {format(sale.date, 'MMM dd, yyyy HH:mm')}
                </p>
              </div>
              <span className="font-bold text-gray-900">
                ${sale.total.toFixed(2)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
})

Sales.displayName = 'Sales'

export default Sales