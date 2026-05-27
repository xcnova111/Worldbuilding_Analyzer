import type { WorldviewType } from '../types'

export default function TypeBadge({ type }: { type: WorldviewType }) {
  const isDeconstruction = type === 'deconstruction'
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
        isDeconstruction
          ? 'bg-primary-50 text-primary-700'
          : 'bg-sky-50 text-sky-700'
      }`}
    >
      {isDeconstruction ? '拆解' : '搭建'}
    </span>
  )
}
