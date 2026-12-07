import { useEffect, useState } from 'react'
import type { CSSProperties } from 'react'
import {
  boardColumnsAction,
  createBoardColumnAction,
  deleteBoardColumnAction,
  editBoardColumnAction,
  newOrdinalPositionsAction,
} from '../../../shared/api'
import type { BoardColumn } from '../../../shared/api'
import { Alert, Button } from '../../../shared/ui'
import { BoardActionButton } from './BoardActionButton'
import { BoardDialog, BoardTextField } from './BoardDialog'

type ColumnEdit = { action: 'create' } | { action: 'edit' | 'delete'; column: BoardColumn }

const dialogTitles = {
  create: 'Новая колонка',
  edit: 'Изменить колонку',
  delete: 'Удалить колонку?',
}
const dialogActions = { create: 'Добавить', edit: 'Сохранить', delete: 'Удалить' }
const maxOrdinalPosition = 32767
const hexColor = /^[\da-f]{6}$/i
const arrowClasses =
  'grid size-8 place-items-center rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-indigo-500 aria-disabled:opacity-35'

export function BoardColumns({ boardId }: { boardId: number }) {
  const [columns, setColumns] = useState<BoardColumn[] | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [reorderError, setReorderError] = useState(false)
  const [isReordering, setIsReordering] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [dialog, setDialog] = useState<ColumnEdit | null>(null)

  useEffect(() => {
    let active = true
    boardColumnsAction(boardId).then(
      (items) => {
        if (active) setColumns(items)
      },
      () => {
        if (active) setLoadError(true)
      },
    )
    return () => {
      active = false
    }
  }, [boardId, attempt])

  function reloadColumns() {
    setColumns(null)
    setLoadError(false)
    setReorderError(false)
    setAttempt((value) => value + 1)
  }

  async function saveOrder(
    ordered: BoardColumn[],
    first = Math.min(0, maxOrdinalPosition + 1 - ordered.length),
  ) {
    const next = ordered.map((column, index) => ({ ...column, ordinal_position: first + index }))
    await newOrdinalPositionsAction(
      boardId,
      Object.fromEntries(next.map((column) => [column.column_id, column.ordinal_position])),
    )
    setColumns(next)
  }

  async function moveColumn(index: number, offset: -1 | 1) {
    const other = index + offset
    if (!columns || isReordering || other < 0 || other >= columns.length) return

    const next = [...columns]
    const moved = next[index]
    next[index] = next[other]
    next[other] = moved
    setReorderError(false)
    setIsReordering(true)
    try {
      await saveOrder(next)
    } catch {
      setReorderError(true)
    } finally {
      setIsReordering(false)
    }
  }

  async function saveColumn(target: ColumnEdit, data: FormData) {
    if (target.action === 'delete') {
      await deleteBoardColumnAction(boardId, target.column.column_id)
      setColumns(
        (items) => items?.filter((item) => item.column_id !== target.column.column_id) ?? [],
      )
      return
    }

    const value = String(data.get('color'))
    const previousColor = target.action === 'edit' ? target.column.color : null
    const color = value === previousColor ? previousColor : value.trim() || null
    if (color && color !== previousColor && !hexColor.test(color)) {
      return 'Введите шесть шестнадцатеричных цифр или оставьте поле цвета пустым.'
    }
    const fields = { title: String(data.get('title')).trim(), color }
    if (target.action === 'edit') {
      const [updated] = await editBoardColumnAction(boardId, target.column.column_id, fields)
      setColumns(
        (items) =>
          items?.map((item) => (item.column_id === updated.column_id ? updated : item)) ?? [],
      )
      return
    }

    const current = await boardColumnsAction(boardId)
    setColumns(current)
    let ordinal = (current.at(-1)?.ordinal_position ?? -1) + 1
    if (ordinal > maxOrdinalPosition) {
      const first = Math.min(0, maxOrdinalPosition - current.length)
      await saveOrder(current, first)
      ordinal = first + current.length
    }
    const [created] = await createBoardColumnAction(boardId, {
      ...fields,
      ordinal_position: ordinal,
    })
    setColumns((items) => [...(items ?? []), created])
  }

  const editingColumn = dialog?.action === 'edit' ? dialog.column : undefined

  return (
    <div className="rounded-b-xl bg-slate-50 p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold text-slate-900">Колонки</h3>
        <Button
          type="button"
          variant="secondary"
          disabled={!columns || isReordering}
          onClick={() => setDialog({ action: 'create' })}
        >
          Добавить колонку
        </Button>
      </div>

      {(loadError || reorderError) && (
        <div className="mb-4 flex flex-col items-start gap-2">
          <Alert
            message={
              loadError ? 'Не удалось загрузить колонки.' : 'Не удалось изменить порядок колонок.'
            }
          />
          <Button type="button" variant="secondary" onClick={reloadColumns}>
            Обновить колонки
          </Button>
        </div>
      )}

      {!columns ? (
        !loadError && (
          <p role="status" className="text-sm text-slate-600">
            Загрузка колонок…
          </p>
        )
      ) : columns.length === 0 ? (
        <p className="rounded-lg border border-dashed border-slate-300 bg-white p-5 text-sm text-slate-600">
          В этой доске пока нет колонок.
        </p>
      ) : (
        <ul
          aria-label="Колонки доски"
          aria-busy={isReordering}
          tabIndex={0}
          className="flex items-start gap-3 overflow-x-auto px-0.5 pb-2 pt-0.5 focus-visible:outline-2 focus-visible:outline-indigo-500"
        >
          {columns.map((column, index) => (
            <li
              key={column.column_id}
              style={
                {
                  '--column-color':
                    column.color && hexColor.test(column.color)
                      ? `#${column.color}`
                      : 'var(--color-slate-300)',
                } as CSSProperties
              }
              className="min-h-28 w-72 max-w-full shrink-0 rounded-xl bg-(--column-color)/25 p-3"
            >
              <div className="flex items-start gap-2">
                <div className="flex shrink-0 gap-1">
                  <button
                    type="button"
                    className={arrowClasses}
                    aria-label={`Переместить «${column.title}» влево`}
                    aria-disabled={isReordering || index === 0}
                    onClick={() => {
                      void moveColumn(index, -1)
                    }}
                  >
                    ←
                  </button>
                  <button
                    type="button"
                    className={arrowClasses}
                    aria-label={`Переместить «${column.title}» вправо`}
                    aria-disabled={isReordering || index === columns.length - 1}
                    onClick={() => {
                      void moveColumn(index, 1)
                    }}
                  >
                    →
                  </button>
                </div>
                <h4 className="min-w-0 flex-1 wrap-anywhere text-center font-medium text-slate-900">
                  {column.title}
                </h4>
                <div className="flex shrink-0 gap-1">
                  <BoardActionButton
                    action="edit"
                    label={`Изменить колонку «${column.title}»`}
                    disabled={isReordering}
                    onClick={() => setDialog({ action: 'edit', column })}
                  />
                  <BoardActionButton
                    action="delete"
                    label={`Удалить колонку «${column.title}»`}
                    disabled={isReordering}
                    onClick={() => setDialog({ action: 'delete', column })}
                  />
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {dialog && (
        <BoardDialog
          title={dialogTitles[dialog.action]}
          submitLabel={dialogActions[dialog.action]}
          destructive={dialog.action === 'delete'}
          onClose={() => setDialog(null)}
          onSubmit={(data) => saveColumn(dialog, data)}
        >
          {dialog.action === 'delete' ? (
            <p className="text-sm text-slate-700 [overflow-wrap:anywhere]">
              Колонка «{dialog.column.title}» и её карточки будут удалены.
            </p>
          ) : (
            <>
              <BoardTextField
                name="title"
                label="Название"
                defaultValue={editingColumn?.title}
                required
              />
              <BoardTextField
                name="color"
                label="Цвет (HEX, необязательно)"
                defaultValue={editingColumn?.color ?? ''}
                placeholder="6366f1"
                maxLength={6}
              />
            </>
          )}
        </BoardDialog>
      )}
    </div>
  )
}
