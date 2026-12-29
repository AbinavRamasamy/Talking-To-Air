const POINTS = {
  up: '6 15 12 9 18 15',
  down: '6 9 12 15 18 9',
  left: '15 6 9 12 15 18',
  right: '9 18 15 12 9 6',
}

export default function Chevron({ direction = 'right', size = 14, strokeWidth = 2, style }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={style}
    >
      <polyline points={POINTS[direction] || POINTS.right} />
    </svg>
  )
}
