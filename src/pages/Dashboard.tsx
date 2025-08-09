import { memo, useEffect } from 'react'
import { useStore, useDashboardStats, useLowStockProducts } from '@/store'
import StatCard from '@/components/StatCard'
import ProductList from '@/components/ProductList'

// Performance optimization: Memoized dashboard component
const Dashboard = memo(() => {
  const { setProducts, setSales, setLoading, setError } = useStore()
  const stats = useDashboardStats()
  const lowStockProducts = useLowStockProducts()

  // Simulate data loading with performance optimization
  useEffect(() => {
    const loadData = async () => {
      setLoading(true)
      setError(null)
      
      try {
        // Simulate API call with artificial delay
        await new Promise(resolve => setTimeout(resolve, 500))
        
        // Mock data for demonstration
        const mockProducts = [
          {
            id: '1',
            name: 'Laptop',
            sku: 'LAP001',
            price: 999.99,
            quantity: 15,
            category: 'Electronics',
            lastUpdated: new Date(),
          },
          {
            id: '2',
            name: 'Mouse',
            sku: 'MOU001',
            price: 29.99,
            quantity: 8,
            category: 'Electronics',
            lastUpdated: new Date(),
          },
          {
            id: '3',
            name: 'Keyboard',
            sku: 'KEY001',
            price: 79.99,
            quantity: 12,
            category: 'Electronics',
            lastUpdated: new Date(),
          },
        ]

        const mockSales = [
          {
            id: '1',
            products: [
              { productId: '1', name: 'Laptop', quantity: 1, price: 999.99 }
            ],
            total: 999.99,
            date: new Date(),
          },
        ]

        setProducts(mockProducts)
        setSales(mockSales)
      } catch (error) {
        setError('Failed to load data')
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [setProducts, setSales, setLoading, setError])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-600">Overview of your warehouse operations</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Products"
          value={stats.totalProducts}
          icon="📦"
          color="blue"
        />
        <StatCard
          title="Low Stock Items"
          value={stats.lowStockProducts}
          icon="⚠️"
          color="yellow"
        />
        <StatCard
          title="Total Sales"
          value={stats.totalSales}
          icon="💰"
          color="green"
        />
        <StatCard
          title="Revenue"
          value={`$${stats.revenue.toLocaleString()}`}
          icon="📈"
          color="purple"
        />
      </div>

      {/* Low Stock Alert */}
      {lowStockProducts.length > 0 && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <h3 className="text-lg font-medium text-yellow-800 mb-2">
            Low Stock Alert
          </h3>
          <p className="text-yellow-700 mb-4">
            {lowStockProducts.length} product(s) are running low on stock.
          </p>
          <ProductList products={lowStockProducts} compact />
        </div>
      )}
    </div>
  )
})

Dashboard.displayName = 'Dashboard'

export default Dashboard