import { RefObject, useEffect, useState } from 'react'

/** Returns true while the observed element intersects the viewport. */
export function useIntersectionObserver(
  ref: RefObject<Element>,
  options?: IntersectionObserverInit,
): boolean {
  const [isIntersecting, setIsIntersecting] = useState(true)

  useEffect(() => {
    const el = ref.current
    if (!el) return

    const observer = new IntersectionObserver(
      ([entry]) => setIsIntersecting(entry.isIntersecting),
      options,
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [ref, options])

  return isIntersecting
}
