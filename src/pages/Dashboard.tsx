import { memo, useMemo } from 'react'
import { 
  TrendingUp, 
  Package, 
  DollarSign, 
  AlertTriangle,
  BarChart3,
  ShoppingCart
} from 'lucide-react'
import { useProducts, useSales, useCartTotal } from '@/contexts/POSContext'
import { formatCurrency, formatDate } from '@/lib/utils'

const Dashboard = memo(function Dashboard() {
  const products = useProducts()
  const sales = useSales()
  const cartTotal = useCartTotal()

  // Memoized calculations for performance
  const stats = useMemo(() => {
    const totalProducts = products.length
    const lowStockProducts = products.filter(p => p.quantity < 10).length
    const totalSales = sales.reduce((sum, sale) => sum + sale.total, 0)
    const todaySales = sales
      .filter(sale => {
        const today = new Date()
        const saleDate = new Date(sale.date)
        return saleDate.toDateString() === today.toDateString()
      })
      .reduce((sum, sale) => sum + sale.total, 0)

    return {
      totalProducts,
      lowStockProducts,
      totalSales,
      todaySales,
    }
  }, [products, sales])

  const recentSales = useMemo(() => {
    return sales
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 5)
  }, [sales])

  const lowStockItems = useMemo(() => {
    return products
      .filter(p => p.quantity < 10)
      .sort((a, b) => a.quantity - b.quantity)
      .slice(0, 5)
  }, [products])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-600">Overview of your warehouse operations</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center">
            <div className="p-2 bg-primary-50 rounded-lg">
              <Package className="w-6 h-6 text-primary-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Products</p>
              <p className="text-2xl font-bold text-gray-900">{stats.totalProducts}</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center">
            <div className="p-2 bg-warning-50 rounded-lg">
              <AlertTriangle className="w-6 h-6 text-warning-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Low Stock Items</p>
              <p className="text-2xl font-bold text-gray-900">{stats.lowStockProducts}</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center">
            <div className="p-2 bg-success-50 rounded-lg">
              <DollarSign className="w-6 h-6 text-success-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Today's Sales</p>
              <p className="text-2xl font-bold text-gray-900">{formatCurrency(stats.todaySales)}</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center">
            <div className="p-2 bg-primary-50 rounded-lg">
              <TrendingUp className="w-6 h-6 text-primary-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Sales</p>
              <p className="text-2xl font-bold text-gray-900">{formatCurrency(stats.totalSales)}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Sales */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <h3 className="text-lg font-medium text-gray-900 flex items-center">
              <ShoppingCart className="w-5 h-5 mr-2" />
              Recent Sales
            </h3>
          </div>
          <div className="p-6">
            {recentSales.length === 0 ? (
              <p className="text-gray-500 text-center py-4">No recent sales</p>
            ) : (
              <div className="space-y-4">
                {recentSales.map((sale) => (
                  <div key={sale.id} className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        Sale #{sale.id.slice(-6)}
                      </p>
                      <p className="text-sm text-gray-500">
                        {formatDate(sale.date)}
                      </p>
                    </div>
                    <p className="text-sm font-medium text-gray-900">
                      {formatCurrency(sale.total)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Low Stock Items */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <h3 className="text-lg font-medium text-gray-900 flex items-center">
              <AlertTriangle className="w-5 h-5 mr-2" />
              Low Stock Items
            </h3>
          </div>
          <div className="p-6">
            {lowStockItems.length === 0 ? (
              <p className="text-gray-500 text-center py-4">All items are well stocked</p>
            ) : (
              <div className="space-y-4">
                {lowStockItems.map((product) => (
                  <div key={product.id} className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-900">{product.name}</p>
                      <p className="text-sm text-gray-500">SKU: {product.sku}</p>
                    </div>
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                      product.quantity === 0 
                        ? 'bg-danger-100 text-danger-800'
                        : 'bg-warning-100 text-warning-800'
                    }`}>
                      {product.quantity} left
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
})

export default Dashboard