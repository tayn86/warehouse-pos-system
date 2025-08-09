import { memo, useMemo } from 'react'
import { useSales, useProducts } from '@/store'
import { format, startOfDay, endOfDay, isWithinInterval } from 'date-fns'

const Reports = memo(() => {
  const sales = useSales()
  const products = useProducts()

  // Performance optimization: Memoized report calculations
  const reports = useMemo(() => {
    const now = new Date()
    const today = { start: startOfDay(now), end: endOfDay(now) }
    const lastWeek = {
      start: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000),
      end: now
    }
    const lastMonth = {
      start: new Date(now.getFullYear(), now.getMonth() - 1, now.getDate()),
      end: now
    }

    const todaySales = sales.filter(sale => 
      isWithinInterval(sale.date, today)
    )
    const weekSales = sales.filter(sale => 
      isWithinInterval(sale.date, lastWeek)
    )
    const monthSales = sales.filter(sale => 
      isWithinInterval(sale.date, lastMonth)
    )

    const topProducts = products
      .map(product => {
        const productSales = sales.flatMap(sale => 
          sale.products.filter(p => p.productId === product.id)
        )
        const totalQuantity = productSales.reduce((sum, p) => sum + p.quantity, 0)
        const totalRevenue = productSales.reduce((sum, p) => sum + (p.price * p.quantity), 0)
        return { ...product, totalQuantity, totalRevenue }
      })
      .sort((a, b) => b.totalRevenue - a.totalRevenue)
      .slice(0, 5)

    return {
      today: {
        sales: todaySales.length,
        revenue: todaySales.reduce((sum, sale) => sum + sale.total, 0)
      },
      week: {
        sales: weekSales.length,
        revenue: weekSales.reduce((sum, sale) => sum + sale.total, 0)
      },
      month: {
        sales: monthSales.length,
        revenue: monthSales.reduce((sum, sale) => sum + sale.total, 0)
      },
      topProducts
    }
  }, [sales, products])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Reports</h1>
        <p className="text-gray-600">Analytics and performance insights</p>
      </div>

      {/* Period Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Today</h3>
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-gray-600">Sales:</span>
              <span className="font-medium">{reports.today.sales}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Revenue:</span>
              <span className="font-medium">${reports.today.revenue.toFixed(2)}</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">This Week</h3>
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-gray-600">Sales:</span>
              <span className="font-medium">{reports.week.sales}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Revenue:</span>
              <span className="font-medium">${reports.week.revenue.toFixed(2)}</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">This Month</h3>
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-gray-600">Sales:</span>
              <span className="font-medium">{reports.month.sales}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Revenue:</span>
              <span className="font-medium">${reports.month.revenue.toFixed(2)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Top Products */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Top Performing Products</h3>
        <div className="space-y-3">
          {reports.topProducts.map((product, index) => (
            <div key={product.id} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
              <div className="flex items-center space-x-3">
                <span className="text-lg font-bold text-gray-400">#{index + 1}</span>
                <div>
                  <h4 className="font-medium text-gray-900">{product.name}</h4>
                  <p className="text-sm text-gray-500">SKU: {product.sku}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="font-medium text-gray-900">
                  ${product.totalRevenue.toFixed(2)}
                </p>
                <p className="text-sm text-gray-500">
                  {product.totalQuantity} units sold
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Sales Table */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Recent Sales</h3>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Items
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Total
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {sales.slice(-10).reverse().map((sale) => (
                <tr key={sale.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {format(sale.date, 'MMM dd, yyyy HH:mm')}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {sale.products.length} items
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    ${sale.total.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
})

Reports.displayName = 'Reports'

export default Reports