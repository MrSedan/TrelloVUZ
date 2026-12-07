import type { ReactNode } from 'react'
import type { Card } from '../model/types'

export function CardItem({ card, actions }: { card: Card; actions: ReactNode }) {
  return (
    <article className="rounded-lg bg-white px-3 py-2 shadow-sm">
      <div className="flex items-start gap-1">
        <h5 className="min-w-0 flex-1 wrap-anywhere py-1 text-sm font-medium text-slate-900">
          {card.title}
        </h5>
        {actions}
      </div>
      {card.content && (
        <p className="mb-1 wrap-anywhere text-sm whitespace-pre-wrap text-slate-600">
          {card.content}
        </p>
      )}
    </article>
  )
}
