import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import {
  boardsAction,
  createBoardAction,
  deleteBoardAction,
  editBoardAction,
} from '../../../shared/api'
import type { Board } from '../../../shared/api'
import { cn } from '../../../shared/lib/cn'
import { Alert, Button } from '../../../shared/ui'
import { BoardActionButton } from './BoardActionButton'
import { BoardColumns } from './BoardColumns'
import { BoardDialog, BoardTextField } from './BoardDialog'

type BoardEdit = { action: 'create' } | { action: 'edit' | 'delete'; board: Board }

const dialogTitles = { create: 'Новая доска', edit: 'Изменить доску', delete: 'Удалить доску?' }
const dialogActions = { create: 'Создать', edit: 'Сохранить', delete: 'Удалить' }

export function MainPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [boards, setBoards] = useState<Board[] | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [dialog, setDialog] = useState<BoardEdit | null>(null)
  const activeTab = useRef<HTMLLIElement>(null)

  useEffect(() => {
    let active = true
    boardsAction().then(
      (items) => {
        if (active) setBoards(items)
      },
      () => {
        if (active) setLoadError(true)
      },
    )
    return () => {
      active = false
    }
  }, [attempt])

  const boardId = searchParams.get('board_id')
  const board =
    boardId === null ? boards?.[0] : boards?.find((item) => String(item.board_id) === boardId)
  const editingBoard = dialog?.action === 'edit' ? dialog.board : undefined

  useEffect(() => {
    const options = { block: 'nearest', inline: 'nearest', container: 'nearest' } as const
    activeTab.current?.scrollIntoView(options)
  }, [board?.board_id])

  async function saveBoard(target: BoardEdit, data: FormData) {
    if (target.action === 'delete') {
      await deleteBoardAction(target.board.board_id)
      setBoards((items) => items?.filter((item) => item.board_id !== target.board.board_id) ?? [])
      const current = new URLSearchParams(window.location.search)
      if (
        window.location.pathname === '/' &&
        current.get('board_id') === String(target.board.board_id)
      ) {
        current.delete('board_id')
        setSearchParams(current, { replace: true })
      }
      return
    }

    const fields = { title: String(data.get('title')).trim() }
    if (target.action === 'edit') {
      const [updated] = await editBoardAction(target.board.board_id, fields)
      setBoards(
        (items) =>
          items?.map((item) => (item.board_id === updated.board_id ? updated : item)) ?? [],
      )
    } else {
      const search = window.location.search
      const [created] = await createBoardAction(fields)
      setBoards((items) => [...(items ?? []), created])
      if (window.location.pathname === '/' && window.location.search === search) {
        setSearchParams({ board_id: String(created.board_id) })
      }
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-3xl font-semibold tracking-tight text-slate-900">Доски</h1>
      <div className="flex min-h-11 items-center gap-2 border-b border-slate-200">
        {!!boards?.length && (
          <nav aria-label="Список досок" className="min-w-0">
            <ul className="flex gap-1 overflow-x-auto px-0.5 pt-0.5">
              {boards.map((item) => {
                const active = item.board_id === board?.board_id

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
                      onClick={() => setDialog({ action: 'edit', board: item })}
                    />
                    <BoardActionButton
                      action="delete"
                      label={`Удалить доску «${item.title}»`}
                      onClick={() => setDialog({ action: 'delete', board: item })}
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
          onClick={() => setDialog({ action: 'create' })}
        />
      </div>

      {loadError ? (
        <div className="flex flex-col items-start gap-3">
          <Alert message="Не удалось загрузить доски." />
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              setLoadError(false)
              setAttempt((value) => value + 1)
            }}
          >
            Повторить
          </Button>
        </div>
      ) : !boards ? (
        <p role="status" className="text-sm text-slate-600">
          Загрузка досок…
        </p>
      ) : boards.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <p className="font-medium text-slate-800">Досок пока нет</p>
        </div>
      ) : board ? (
        <section
          aria-label="Выбранная доска"
          className="min-w-0 rounded-xl border border-slate-200 bg-white shadow-sm"
        >
          <h2 className="wrap-anywhere border-b border-slate-200 p-4 text-xl font-semibold text-slate-900 sm:p-5">
            {board.title}
          </h2>
          <BoardColumns key={board.board_id} boardId={board.board_id} />
        </section>
      ) : (
        <p className="rounded-xl border border-slate-200 bg-white p-5 text-slate-600">
          Доска недоступна.
        </p>
      )}

      {dialog && (
        <BoardDialog
          title={dialogTitles[dialog.action]}
          submitLabel={dialogActions[dialog.action]}
          destructive={dialog.action === 'delete'}
          onClose={() => setDialog(null)}
          onSubmit={(data) => saveBoard(dialog, data)}
        >
          {dialog.action === 'delete' ? (
            <p className="text-sm text-slate-700 [overflow-wrap:anywhere]">
              Доска «{dialog.board.title}», её колонки и карточки будут удалены.
            </p>
          ) : (
            <BoardTextField
              name="title"
              label="Название"
              defaultValue={editingBoard?.title}
              required
            />
          )}
        </BoardDialog>
      )}
    </div>
  )
}
