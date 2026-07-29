import { useEffect } from 'preact/hooks'
import { gsap } from 'gsap'

export function useGsap(effect: () => void | (() => void), deps: unknown[] = []) {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const ctx = gsap.context(() => effect())
    return () => ctx.revert()
  }, deps)
}
