import { useRef, type MouseEvent, type ReactNode } from 'react'

export function SpotlightPanel({
  children,
  className = '',
  disabled = false,
}: {
  children: ReactNode
  className?: string
  disabled?: boolean
}) {
  const panelRef = useRef<HTMLDivElement | null>(null)
  const glowRef = useRef<HTMLDivElement | null>(null)

  const handleMouseMove = (event: MouseEvent<HTMLDivElement>) => {
    if (disabled || !panelRef.current || !glowRef.current) return
    const rect = panelRef.current.getBoundingClientRect()
    const x = event.clientX - rect.left
    const y = event.clientY - rect.top
    glowRef.current.style.opacity = '1'
    glowRef.current.style.background = `radial-gradient(420px circle at ${x}px ${y}px, rgba(255, 255, 255, 0.065), transparent 55%)`
  }

  const handleMouseLeave = () => {
    if (glowRef.current) {
      glowRef.current.style.opacity = '0'
    }
  }

  return (
    <div
      ref={panelRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`studio-surface relative overflow-hidden rounded-2xl ${className}`}
    >
      <div
        ref={glowRef}
        className="pointer-events-none absolute inset-0 z-0 opacity-0 transition-opacity duration-300"
        aria-hidden="true"
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  )
}
