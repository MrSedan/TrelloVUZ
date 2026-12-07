import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import type { Board } from '../../../entities/board'
import { cn } from '../../../shared/lib/cn'
import { BoardActionButton } from '../../../shared/ui'

export function BoardsList({
  boards,
  boardId,
  onCreate,
  onEdit,
}: {
  boards: Board[] | null
  boardId?: number
  onCreate: () => void
  onEdit: (action: 'edit' | 'delete', board: Board) => void
}) {
  const activeTab = useRef<HTMLLIElement>(null)

  useEffect(() => {
    const options = { block: 'nearest', inline: 'nearest', container: 'nearest' } as const
    activeTab.current?.scrollIntoView(options)
  }, [boardId])

  return (
    <div className="flex min-h-11 items-center gap-2 border-b border-slate-200">
      {!!boards?.length && (
        <nav aria-label="Список досок" className="min-w-0">
          <ul className="flex gap-1 overflow-x-auto px-0.5 pt-0.5">
            {boards.map((item) => {
              const active = item.board_id === boardId

              return (
                <li
                  key={item.board_id}
                  ref={active ? activeTab : undefined}
                  className={cn(
                    'flex w-52 max-w-full shrink-0 items-center gap-1 rounded-t-lg border border-b-2 border-slate-200 bg-slate-100 p-1',
                    active && 'border-b-indigo-600 bg-white',
                  )}
                >
                  <Link
                    to={{
                      search: `?${new URLSearchParams({ board_id: String(item.board_id) })}`,
                    }}
                    aria-current={active ? 'page' : undefined}
                    title={item.title}
                    className="min-w-0 flex-1 truncate rounded px-2 py-1.5 text-sm font-medium text-slate-700 hover:text-indigo-800 focus-visible:outline-2 focus-visible:outline-indigo-500 aria-[current=page]:text-indigo-800"
                  >
                    {item.title}
                  </Link>
                  <BoardActionButton
                    action="edit"
                    label={`Изменить доску «${item.title}»`}
                    onClick={() => onEdit('edit', item)}
                  />
                  <BoardActionButton
                    action="delete"
                    label={`Удалить доску «${item.title}»`}
                    onClick={() => onEdit('delete', item)}
                  />
                </li>
              )
            })}
          </ul>
        </nav>
      )}
      <BoardActionButton
        action="create"
        label="Создать доску"
        disabled={!boards}
        onClick={onCreate}
      />
    </div>
  )
}
