'use client'

import { useEffect, useRef, useState } from 'react'

/**
 * Fades a block up, slowly, the first time it scrolls into view. The motion
 * is the `.scroll-reveal` rule in globals.css, so reduced motion switches it
 * off. State is set from the observer callback rather than the effect body,
 * which keeps react-hooks/set-state-in-effect quiet.
 */
export function ScrollReveal({
  children,
  className = '',
}: {
  children: React.ReactNode
  className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [shown, setShown] = useState(false)

  useEffect(() => {
    const node = ref.current
    if (!node) return
    const observer = new IntersectionObserver(
      (records) => {
        if (records[0]?.isIntersecting) {
          setShown(true)
          observer.disconnect()
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -8% 0px' }
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={ref} data-shown={shown} className={`scroll-reveal ${className}`}>
      {children}
    </div>
  )
}
