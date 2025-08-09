import { memo, useState, useMemo } from 'react'
import { useProducts } from '@/store'
import ProductList from '@/components/ProductList'
import SearchInput from '@/components/SearchInput'
import { Product } from '@/store'

const Inventory = memo(() => {
  const products = useProducts()
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('all')

  // Performance optimization: Memoized filtered products
  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           product.sku.toLowerCase().includes(searchTerm.toLowerCase())
      const matchesCategory = selectedCategory === 'all' || product.category === selectedCategory
      return matchesSearch && matchesCategory
    })
  }, [products, searchTerm, selectedCategory])

  // Performance optimization: Memoized categories
  const categories = useMemo(() => {
    const uniqueCategories = [...new Set(products.map(p => p.category))]
    return ['all', ...uniqueCategories]
  }, [products])

  const handleProductClick = (product: Product) => {
    // Handle product click - could open edit modal
    console.log('Product clicked:', product)
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Inventory</h1>
        <p className="text-gray-600">Manage your product inventory</p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1">
          <SearchInput
            placeholder="Search products by name or SKU..."
            value={searchTerm}
            onChange={setSearchTerm}
          />
        </div>
        <div className="sm:w-48">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          >
            {categories.map((category) => (
              <option key={category} value={category}>
                {category === 'all' ? 'All Categories' : category}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Results count */}
      <div className="text-sm text-gray-600">
        {filteredProducts.length} of {products.length} products
      </div>

      {/* Product list */}
      <ProductList
        products={filteredProducts}
        onProductClick={handleProductClick}
      />
    </div>
  )
})

Inventory.displayName = 'Inventory'

export default Inventory