import { memo, useMemo } from 'react'
import { BarChart3, TrendingUp, DollarSign, Package } from 'lucide-react'
import { useProducts, useSales } from '@/contexts/POSContext'
import { formatCurrency, formatDate } from '@/lib/utils'

const Reports = memo(function Reports() {
  const products = useProducts()
  const sales = useSales()

  // Memoized calculations for performance
  const reportData = useMemo(() => {
    const totalRevenue = sales.reduce((sum, sale) => sum + sale.total, 0)
    const totalProducts = products.length
    const lowStockProducts = products.filter(p => p.quantity < 10).length
    const outOfStockProducts = products.filter(p => p.quantity === 0).length

    // Sales by date (last 30 days)
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
    
    const recentSales = sales.filter(sale => new Date(sale.date) >= thirtyDaysAgo)
    const recentRevenue = recentSales.reduce((sum, sale) => sum + sale.total, 0)

    // Top selling products
    const productSales = new Map<string, number>()
    sales.forEach(sale => {
      sale.products.forEach(item => {
        const current = productSales.get(item.productId) || 0
        productSales.set(item.productId, current + item.quantity)
      })
    })

    const topProducts = Array.from(productSales.entries())
      .map(([productId, quantity]) => {
        const product = products.find(p => p.id === productId)
        return {
          name: product?.name || 'Unknown Product',
          quantity,
          revenue: quantity * (product?.price || 0)
        }
      })
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5)

    // Sales by category
    const categorySales = new Map<string, number>()
    sales.forEach(sale => {
      sale.products.forEach(item => {
        const product = products.find(p => p.id === item.productId)
        if (product) {
          const current = categorySales.get(product.category) || 0
          categorySales.set(product.category, current + item.quantity)
        }
      })
    })

    const topCategories = Array.from(categorySales.entries())
      .map(([category, quantity]) => ({ category, quantity }))
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5)

    return {
      totalRevenue,
      recentRevenue,
      totalProducts,
      lowStockProducts,
      outOfStockProducts,
      topProducts,
      topCategories,
      recentSales: recentSales.length
    }
  }, [products, sales])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Reports</h1>
        <p className="text-gray-600">Analytics and insights for your business</p>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center">
            <div className="p-2 bg-success-50 rounded-lg">
              <DollarSign className="w-6 h-6 text-success-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Revenue</p>
              <p className="text-2xl font-bold text-gray-900">{formatCurrency(reportData.totalRevenue)}</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center">
            <div className="p-2 bg-primary-50 rounded-lg">
              <TrendingUp className="w-6 h-6 text-primary-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">30-Day Revenue</p>
              <p className="text-2xl font-bold text-gray-900">{formatCurrency(reportData.recentRevenue)}</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center">
            <div className="p-2 bg-warning-50 rounded-lg">
              <Package className="w-6 h-6 text-warning-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Low Stock Items</p>
              <p className="text-2xl font-bold text-gray-900">{reportData.lowStockProducts}</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center">
            <div className="p-2 bg-danger-50 rounded-lg">
              <BarChart3 className="w-6 h-6 text-danger-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Out of Stock</p>
              <p className="text-2xl font-bold text-gray-900">{reportData.outOfStockProducts}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Detailed Reports */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Selling Products */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <h3 className="text-lg font-medium text-gray-900">Top Selling Products</h3>
          </div>
          <div className="p-6">
            {reportData.topProducts.length === 0 ? (
              <p className="text-gray-500 text-center py-4">No sales data available</p>
            ) : (
              <div className="space-y-4">
                {reportData.topProducts.map((product, index) => (
                  <div key={index} className="flex items-center justify-between">
                    <div className="flex items-center">
                      <span className="w-6 h-6 bg-primary-100 text-primary-600 text-xs font-medium rounded-full flex items-center justify-center mr-3">
                        {index + 1}
                      </span>
                      <div>
                        <p className="text-sm font-medium text-gray-900">{product.name}</p>
                        <p className="text-sm text-gray-500">{product.quantity} units sold</p>
                      </div>
                    </div>
                    <p className="text-sm font-medium text-gray-900">
                      {formatCurrency(product.revenue)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Top Categories */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <h3 className="text-lg font-medium text-gray-900">Top Categories</h3>
          </div>
          <div className="p-6">
            {reportData.topCategories.length === 0 ? (
              <p className="text-gray-500 text-center py-4">No category data available</p>
            ) : (
              <div className="space-y-4">
                {reportData.topCategories.map((category, index) => (
                  <div key={index} className="flex items-center justify-between">
                    <div className="flex items-center">
                      <span className="w-6 h-6 bg-success-100 text-success-600 text-xs font-medium rounded-full flex items-center justify-center mr-3">
                        {index + 1}
                      </span>
                      <p className="text-sm font-medium text-gray-900">{category.category}</p>
                    </div>
                    <p className="text-sm font-medium text-gray-900">
                      {category.quantity} units
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Inventory Summary */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="p-6 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">Inventory Summary</h3>
        </div>
        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center">
              <p className="text-2xl font-bold text-gray-900">{reportData.totalProducts}</p>
              <p className="text-sm text-gray-600">Total Products</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-warning-600">{reportData.lowStockProducts}</p>
              <p className="text-sm text-gray-600">Low Stock Items</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-danger-600">{reportData.outOfStockProducts}</p>
              <p className="text-sm text-gray-600">Out of Stock</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
})

export default Reports