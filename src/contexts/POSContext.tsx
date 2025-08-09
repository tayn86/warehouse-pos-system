import { createContext, useContext, useMemo, ReactNode } from 'react'
import { create } from 'zustand'
import { devtools } from 'zustand/middleware'

// Types
export interface Product {
  id: string
  name: string
  sku: string
  price: number
  cost: number
  quantity: number
  category: string
  supplier: string
  lastUpdated: Date
}

export interface Sale {
  id: string
  products: Array<{
    productId: string
    quantity: number
    price: number
  }>
  total: number
  date: Date
  customerId?: string
}

export interface POSState {
  products: Product[]
  sales: Sale[]
  cart: Array<{
    productId: string
    quantity: number
  }>
  isLoading: boolean
  error: string | null
  
  // Actions
  addProduct: (product: Product) => void
  updateProduct: (id: string, updates: Partial<Product>) => void
  deleteProduct: (id: string) => void
  addSale: (sale: Sale) => void
  addToCart: (productId: string, quantity: number) => void
  removeFromCart: (productId: string) => void
  clearCart: () => void
  setLoading: (loading: boolean) => void
  setError: (error: string | null) => void
}

// Zustand store with performance optimizations
const usePOSStore = create<POSState>()(
  devtools(
    (set, get) => ({
      products: [],
      sales: [],
      cart: [],
      isLoading: false,
      error: null,

      addProduct: (product) =>
        set((state) => ({
          products: [...state.products, product],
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

      addSale: (sale) =>
        set((state) => ({
          sales: [...state.sales, sale],
          cart: [], // Clear cart after sale
        })),

      addToCart: (productId, quantity) =>
        set((state) => {
          const existingItem = state.cart.find((item) => item.productId === productId)
          
          if (existingItem) {
            return {
              cart: state.cart.map((item) =>
                item.productId === productId
                  ? { ...item, quantity: item.quantity + quantity }
                  : item
              ),
            }
          }
          
          return {
            cart: [...state.cart, { productId, quantity }],
          }
        }),

      removeFromCart: (productId) =>
        set((state) => ({
          cart: state.cart.filter((item) => item.productId !== productId),
        })),

      clearCart: () => set({ cart: [] }),

      setLoading: (loading) => set({ isLoading: loading }),

      setError: (error) => set({ error }),
    }),
    {
      name: 'pos-store',
    }
  )
)

// Context for React components
const POSContext = createContext<ReturnType<typeof usePOSStore> | null>(null)

export function POSProvider({ children }: { children: ReactNode }) {
  const store = usePOSStore()
  
  const value = useMemo(() => store, [store])
  
  return <POSContext.Provider value={value}>{children}</POSContext.Provider>
}

export function usePOS() {
  const context = useContext(POSContext)
  if (!context) {
    throw new Error('usePOS must be used within a POSProvider')
  }
  return context
}

// Selector hooks for performance optimization
export function useProducts() {
  return usePOSStore((state) => state.products)
}

export function useProduct(id: string) {
  return usePOSStore((state) => state.products.find((p) => p.id === id))
}

export function useSales() {
  return usePOSStore((state) => state.sales)
}

export function useCart() {
  return usePOSStore((state) => state.cart)
}

export function useCartTotal() {
  return usePOSStore((state) => {
    return state.cart.reduce((total, item) => {
      const product = state.products.find((p) => p.id === item.productId)
      return total + (product?.price || 0) * item.quantity
    }, 0)
  })
}

export function useLoading() {
  return usePOSStore((state) => state.isLoading)
}

export function useError() {
  return usePOSStore((state) => state.error)
}