import { create } from 'zustand'
import { subscribeWithSelector } from 'zustand/middleware'

// Types for better performance and type safety
export interface Product {
  id: string
  name: string
  sku: string
  price: number
  quantity: number
  category: string
  lastUpdated: Date
}

export interface Sale {
  id: string
  products: Array<{
    productId: string
    name: string
    quantity: number
    price: number
  }>
  total: number
  date: Date
  customerId?: string
}

export interface DashboardStats {
  totalProducts: number
  lowStockProducts: number
  totalSales: number
  revenue: number
}

// Performance-optimized store with selective subscriptions
interface StoreState {
  // State
  products: Product[]
  sales: Sale[]
  loading: boolean
  error: string | null
  
  // Actions
  setProducts: (products: Product[]) => void
  addProduct: (product: Product) => void
  updateProduct: (id: string, updates: Partial<Product>) => void
  deleteProduct: (id: string) => void
  
  setSales: (sales: Sale[]) => void
  addSale: (sale: Sale) => void
  
  setLoading: (loading: boolean) => void
  setError: (error: string | null) => void
  
  // Computed values (memoized)
  getDashboardStats: () => DashboardStats
  getProductById: (id: string) => Product | undefined
  getLowStockProducts: () => Product[]
}

export const useStore = create<StoreState>()(
  subscribeWithSelector((set, get) => ({
    // Initial state
    products: [],
    sales: [],
    loading: false,
    error: null,
    
    // Actions
    setProducts: (products) => set({ products }),
    
    addProduct: (product) => 
      set((state) => ({ 
        products: [...state.products, product] 
      })),
    
    updateProduct: (id, updates) =>
      set((state) => ({
        products: state.products.map((product) =>
          product.id === id ? { ...product, ...updates } : product
        ),
      })),
    
    deleteProduct: (id) =>
      set((state) => ({
        products: state.products.filter((product) => product.id !== id),
      })),
    
    setSales: (sales) => set({ sales }),
    
    addSale: (sale) =>
      set((state) => ({ sales: [...state.sales, sale] })),
    
    setLoading: (loading) => set({ loading }),
    
    setError: (error) => set({ error }),
    
    // Computed values
    getDashboardStats: () => {
      const { products, sales } = get()
      const totalProducts = products.length
      const lowStockProducts = products.filter((p) => p.quantity < 10).length
      const totalSales = sales.length
      const revenue = sales.reduce((sum, sale) => sum + sale.total, 0)
      
      return {
        totalProducts,
        lowStockProducts,
        totalSales,
        revenue,
      }
    },
    
    getProductById: (id) => {
      const { products } = get()
      return products.find((product) => product.id === id)
    },
    
    getLowStockProducts: () => {
      const { products } = get()
      return products.filter((product) => product.quantity < 10)
    },
  }))
)

// Performance optimization: Create selectors for specific state slices
export const useProducts = () => useStore((state) => state.products)
export const useSales = () => useStore((state) => state.sales)
export const useLoading = () => useStore((state) => state.loading)
export const useError = () => useStore((state) => state.error)
export const useDashboardStats = () => useStore((state) => state.getDashboardStats())
export const useLowStockProducts = () => useStore((state) => state.getLowStockProducts())