interface SpinningTextProps {
  text: string
  size?: number
  fontSize?: number
  className?: string
  duration?: number
}

export function SpinningText({
  text,
  size = 130,
  fontSize = 9,
  className = '',
  duration = 14,
}: SpinningTextProps) {
  const r = size / 2 - fontSize * 1.4
  const id = `st-${text.replace(/[^a-z0-9]/gi, '').toLowerCase().slice(0, 12)}`

  return (
    <div
      className={className}
      style={{
        width: size,
        height: size,
        animation: `spin-slow ${duration}s linear infinite`,
      }}
    >
      <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size}>
        <defs>
          <path
            id={id}
            d={`M ${size / 2},${size / 2} m -${r},0 a ${r},${r} 0 1,1 ${r * 2},0 a ${r},${r} 0 1,1 -${r * 2},0`}
          />
        </defs>
        <text fontSize={fontSize} letterSpacing="2.5" fill="currentColor" fontFamily="inherit">
          <textPath href={`#${id}`}>{text}</textPath>
        </text>
      </svg>
    </div>
  )
}
