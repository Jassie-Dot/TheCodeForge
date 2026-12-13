export function CodeForgersMark({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
      <rect
        x="1"
        y="1"
        width="62"
        height="62"
        rx="14"
        fill="#111216"
        stroke="rgba(255,255,255,0.16)"
        strokeWidth="2"
      />
      <path d="M20 20H44V26.5H26.5V37.5H44V44H20V20Z" fill="#f5f5f7" />
      <rect x="35" y="29" width="9" height="6" fill="#d96b38" />
    </svg>
  )
}
