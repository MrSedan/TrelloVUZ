import type { CSSProperties, ReactNode } from 'react'
import type { BoardColumn } from '../model/types'
import { hexColor } from '../model/validation'

export function ColumnItem({
  column,
  actionsBefore,
  actionsAfter,
  children,
}: {
  column: BoardColumn
  actionsBefore: ReactNode
  actionsAfter: ReactNode
  children: ReactNode
}) {
  const color =
    column.color && hexColor.test(column.color) ? `#${column.color}` : 'var(--color-slate-300)'

  return (
    <li
      style={{ '--column-color': color } as CSSProperties}
      className="min-h-28 w-72 max-w-full shrink-0 rounded-xl bg-(--column-color)/25 p-3"
    >
      <div className="flex items-start gap-2">
        <div className="flex shrink-0 gap-1">{actionsBefore}</div>
        <h4 className="min-w-0 flex-1 wrap-anywhere text-center font-medium text-slate-900">
          {column.title}
        </h4>
        <div className="flex shrink-0 gap-1">{actionsAfter}</div>
      </div>
      {children}
    </li>
  )
}
