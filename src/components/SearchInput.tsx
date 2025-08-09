import { memo, useState, useEffect, useCallback } from 'react'
import clsx from 'clsx'

interface SearchInputProps {
  placeholder?: string
  value: string
  onChange: (value: string) => void
  debounceMs?: number
  className?: string
}

const SearchInput = memo(({ 
  placeholder = 'Search...', 
  value, 
  onChange, 
  debounceMs = 300,
  className 
}: SearchInputProps) => {
  const [inputValue, setInputValue] = useState(value)

  // Performance optimization: Debounced search
  const debouncedOnChange = useCallback(
    (() => {
      let timeoutId: NodeJS.Timeout
      return (newValue: string) => {
        clearTimeout(timeoutId)
        timeoutId = setTimeout(() => {
          onChange(newValue)
        }, debounceMs)
      }
    })(),
    [onChange, debounceMs]
  )

  // Update internal value when external value changes
  useEffect(() => {
    setInputValue(value)
  }, [value])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value
    setInputValue(newValue)
    debouncedOnChange(newValue)
  }

  return (
    <div className={clsx('relative', className)}>
      <input
        type="text"
        placeholder={placeholder}
        value={inputValue}
        onChange={handleChange}
        className="w-full px-4 py-2 pl-10 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
      />
      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
        <span className="text-gray-400">🔍</span>
      </div>
    </div>
  )
})

SearchInput.displayName = 'SearchInput'

export default SearchInput