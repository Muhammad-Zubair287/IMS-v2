import { useEffect, useState } from 'react'

/**
 * Returns a debounced copy of a value after the provided delay.
 */
export function useDebounce<T>(value: T, delay = 500): T {
  const [debounced, setDebounced] = useState(value)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebounced(value)
    }, delay)

    return () => window.clearTimeout(timer)
  }, [value, delay])

  return debounced
}
