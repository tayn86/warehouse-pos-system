import { memo, useState, useMemo, useCallback } from 'react'
import { Search, Plus, Minus, Trash2, CreditCard, Receipt } from 'lucide-react'
import { useProducts, useCart, useCartTotal, usePOS } from '@/contexts/POSContext'
import { formatCurrency, generateId } from '@/lib/utils'

const Sales = memo(function Sales() {
  const products = useProducts()
  const cart = useCart()
  const cartTotal = useCartTotal()
  const { addToCart, removeFromCart, clearCart, addSale } = usePOS()
  const [searchTerm, setSearchTerm] = useState('')
  const [showCheckout, setShowCheckout] = useState(false)

  // Memoized filtered products for performance
  const filteredProducts = useMemo(() => {
    if (!searchTerm) return products
    
    const term = searchTerm.toLowerCase()
    return products.filter(product =>
      product.name.toLowerCase().includes(term) ||
      product.sku.toLowerCase().includes(term) ||
      product.category.toLowerCase().includes(term)
    )
  }, [products, searchTerm])

  // Memoized cart items with product details
  const cartItems = useMemo(() => {
    return cart.map(item => {
      const product = products.find(p => p.id === item.productId)
      return {
        ...item,
        product,
        total: (product?.price || 0) * item.quantity
      }
    }).filter(item => item.product) // Only show items with valid products
  }, [cart, products])

  const handleAddToCart = useCallback((productId: string) => {
    addToCart(productId, 1)
  }, [addToCart])

  const handleRemoveFromCart = useCallback((productId: string) => {
    removeFromCart(productId)
  }, [removeFromCart])

  const handleUpdateQuantity = useCallback((productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId)
    } else {
      // Remove current item and add with new quantity
      removeFromCart(productId)
      addToCart(productId, quantity)
    }
  }, [addToCart, removeFromCart])

  const handleCheckout = useCallback(() => {
    if (cartItems.length === 0) return

    const sale = {
      id: generateId(),
      products: cartItems.map(item => ({
        productId: item.productId,
        quantity: item.quantity,
        price: item.product!.price
      })),
      total: cartTotal,
      date: new Date(),
    }

    addSale(sale)
    clearCart()
    setShowCheckout(false)
  }, [cartItems, cartTotal, addSale, clearCart])

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-full">
      {/* Product Selection */}
      <div className="lg:col-span-2 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Sales</h1>
          <p className="text-gray-600">Select products to add to cart</p>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Search products..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
          />
        </div>

        {/* Products Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredProducts.map((product) => (
            <div
              key={product.id}
              className="bg-white p-4 rounded-lg border border-gray-200 hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between mb-2">
                <div className="flex-1">
                  <h3 className="font-medium text-gray-900 truncate">{product.name}</h3>
                  <p className="text-sm text-gray-500">{product.sku}</p>
                </div>
                <span className="text-lg font-bold text-gray-900">
                  {formatCurrency(product.price)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className={`text-sm px-2 py-1 rounded-full ${
                  product.quantity === 0 
                    ? 'bg-danger-100 text-danger-800'
                    : product.quantity < 10
                    ? 'bg-warning-100 text-warning-800'
                    : 'bg-success-100 text-success-800'
                }`}>
                  {product.quantity} in stock
                </span>
                <button
                  onClick={() => handleAddToCart(product.id)}
                  disabled={product.quantity === 0}
                  className="p-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 disabled:bg-gray-300 disabled:cursor-not-allowed"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Cart */}
      <div className="bg-white rounded-lg border border-gray-200 p-6 h-fit">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-medium text-gray-900">Cart</h2>
          {cartItems.length > 0 && (
            <button
              onClick={clearCart}
              className="text-sm text-danger-600 hover:text-danger-700"
            >
              Clear
            </button>
          )}
        </div>

        {cartItems.length === 0 ? (
          <div className="text-center py-8">
            <Receipt className="w-12 h-12 mx-auto mb-4 text-gray-300" />
            <p className="text-gray-500">Cart is empty</p>
            <p className="text-sm text-gray-400">Add products to get started</p>
          </div>
        ) : (
          <>
            <div className="space-y-3 mb-6">
              {cartItems.map((item) => (
                <div key={item.productId} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex-1">
                    <h4 className="font-medium text-gray-900">{item.product!.name}</h4>
                    <p className="text-sm text-gray-500">{formatCurrency(item.product!.price)} each</p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => handleUpdateQuantity(item.productId, item.quantity - 1)}
                      className="p-1 text-gray-500 hover:text-gray-700"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="w-8 text-center font-medium">{item.quantity}</span>
                    <button
                      onClick={() => handleUpdateQuantity(item.productId, item.quantity + 1)}
                      disabled={item.quantity >= item.product!.quantity}
                      className="p-1 text-gray-500 hover:text-gray-700 disabled:text-gray-300"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleRemoveFromCart(item.productId)}
                      className="p-1 text-danger-500 hover:text-danger-700 ml-2"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t pt-4">
              <div className="flex justify-between text-lg font-bold mb-4">
                <span>Total:</span>
                <span>{formatCurrency(cartTotal)}</span>
              </div>
              <button
                onClick={() => setShowCheckout(true)}
                className="w-full bg-primary-600 text-white py-3 px-4 rounded-md hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
              >
                <CreditCard className="w-5 h-5 inline mr-2" />
                Checkout
              </button>
            </div>
          </>
        )}
      </div>

      {/* Checkout Modal */}
      {showCheckout && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-lg font-medium text-gray-900 mb-4">Confirm Checkout</h2>
            <div className="space-y-4 mb-6">
              {cartItems.map((item) => (
                <div key={item.productId} className="flex justify-between">
                  <span>{item.product!.name} x {item.quantity}</span>
                  <span>{formatCurrency(item.total)}</span>
                </div>
              ))}
              <div className="border-t pt-2">
                <div className="flex justify-between font-bold">
                  <span>Total:</span>
                  <span>{formatCurrency(cartTotal)}</span>
                </div>
              </div>
            </div>
            <div className="flex space-x-3">
              <button
                onClick={() => setShowCheckout(false)}
                className="flex-1 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleCheckout}
                className="flex-1 px-4 py-2 text-sm font-medium text-white bg-primary-600 border border-transparent rounded-md hover:bg-primary-700"
              >
                Complete Sale
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
})

export default Sales