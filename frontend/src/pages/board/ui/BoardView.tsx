import { DragDropContext } from '@hello-pangea/dnd'
import type { DropResult } from '@hello-pangea/dnd'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useLayoutEffect, useRef, useState } from 'react'
import type { Board } from '../../../entities/board'
import { useBoardCards } from '../../../entities/card'
import type { Card } from '../../../entities/card'
import { ColumnItem, useBoardColumns } from '../../../entities/column'
import type { BoardColumn } from '../../../entities/column'
import { CreateCardDialog, useCreateCard } from '../../../features/create-card'
import { DeleteCardDialog } from '../../../features/delete-card'
import { EditCardDialog } from '../../../features/edit-card'
import { EditColumnDialog } from '../../../features/edit-column'
import { CreateColumnDialog, DeleteColumnDialog } from '../../../features/manage-column'
import { Alert, BoardActionButton, Button } from '../../../shared/ui'
import { ColumnCards } from './ColumnCards'

type BoardDialogTarget =
  | { subject: 'column'; action: 'create' }
  | { subject: 'column'; action: 'edit' | 'delete'; column: BoardColumn }
  | { subject: 'card'; action: 'create'; columnId: number }
  | { subject: 'card'; action: 'edit' | 'delete'; card: Card }

const arrowClasses =
  'grid size-8 place-items-center rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-indigo-500 aria-disabled:opacity-35'

export function BoardView({ board }: { board: Board }) {
  const {
    columns,
    loadError: columnLoadError,
    reorderError,
    isReordering,
    isSaving: isSavingColumn,
    reload: reloadColumns,
    createColumn,
    updateColumn,
    deleteColumn,
    moveColumn,
  } = useBoardColumns(board.board_id)
  const {
    cards,
    loadError: cardLoadError,
    moveError,
    isSaving,
    reload: reloadCards,
    updateCard,
    removeCard,
    removeColumnCards,
    moveCard,
  } = useBoardCards(board.board_id)
  const createCard = useCreateCard(board.board_id)
  const [dialog, setDialog] = useState<BoardDialogTarget | null>(null)
  const [cardStatus, setCardStatus] = useState('')
  const focusColumnId = useRef<number | null>(null)
  const focusCardId = useRef<string | null>(null)
  const busy = isSaving || isReordering || isSavingColumn
  const onClose = () => setDialog(null)

  useLayoutEffect(() => {
    if (!dialog && focusColumnId.current !== null) {
      document.getElementById(`add-card-${focusColumnId.current}`)?.focus()
      focusColumnId.current = null
    }
  }, [dialog])

  useLayoutEffect(() => {
    if (!isSaving && focusCardId.current !== null) {
      if (document.activeElement === document.body) {
        document.getElementById(`card-${focusCardId.current}-drag`)?.focus()
      }
      focusCardId.current = null
    }
  }, [cards, isSaving])

  function handleDragEnd(result: DropResult) {
    const { destination, source } = result
    if (!destination || busy) return
    if (source.droppableId === destination.droppableId && source.index === destination.index) return

    if (result.mode === 'SNAP') focusCardId.current = result.draggableId
    void moveCard(Number(result.draggableId), Number(destination.droppableId), destination.index)
  }

  return (
    <section
      aria-label="Выбранная доска"
      className="min-w-0 rounded-xl border border-slate-200 bg-white shadow-sm"
    >
      <h2 className="wrap-anywhere border-b border-slate-200 p-4 text-xl font-semibold text-slate-900 sm:p-5">
        {board.title}
      </h2>
      <div className="rounded-b-xl bg-slate-50 p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-semibold text-slate-900">Колонки</h3>
          <Button
            type="button"
            variant="secondary"
            disabled={!columns || busy}
            onClick={() => setDialog({ subject: 'column', action: 'create' })}
          >
            Добавить колонку
          </Button>
        </div>

        {(columnLoadError || reorderError) && (
          <div className="mb-4 flex flex-col items-start gap-2">
            <Alert
              message={
                columnLoadError
                  ? 'Не удалось загрузить колонки.'
                  : 'Не удалось изменить порядок колонок.'
              }
            />
            <Button type="button" variant="secondary" disabled={busy} onClick={reloadColumns}>
              Обновить колонки
            </Button>
          </div>
        )}
        {cardLoadError && (
          <div className="mb-4 flex flex-col items-start gap-2">
            <Alert message="Не удалось загрузить карточки." />
            <Button type="button" variant="secondary" onClick={reloadCards}>
              Обновить карточки
            </Button>
          </div>
        )}
        {columns && !cards && !cardLoadError && (
          <p role="status" className="mb-4 text-sm text-slate-600">
            Загрузка карточек…
          </p>
        )}
        {moveError && <Alert message="Не удалось переместить карточку. Попробуйте ещё раз." />}
        <p role="status" className="sr-only">
          {cardStatus}
        </p>

        {!columns ? (
          !columnLoadError && (
            <p role="status" className="text-sm text-slate-600">
              Загрузка колонок…
            </p>
          )
        ) : columns.length === 0 ? (
          <p className="rounded-lg border border-dashed border-slate-300 bg-white p-5 text-sm text-slate-600">
            В этой доске пока нет колонок.
          </p>
        ) : (
          <DragDropContext
            onDragEnd={handleDragEnd}
            dragHandleUsageInstructions="Нажмите пробел, чтобы взять или отпустить карточку. Используйте стрелки для перемещения и Escape для отмены."
          >
            <ul
              aria-label="Колонки доски"
              aria-busy={isReordering}
              tabIndex={0}
              className="flex items-start gap-3 overflow-x-auto px-0.5 pb-2 pt-0.5 focus-visible:outline-2 focus-visible:outline-indigo-500"
            >
              {columns.map((column, index) => (
                <ColumnItem
                  key={column.column_id}
                  column={column}
                  actionsBefore={
                    <>
                      <button
                        type="button"
                        className={arrowClasses}
                        aria-label={`Переместить «${column.title}» влево`}
                        aria-disabled={busy || index === 0}
                        onClick={() => {
                          if (!busy) void moveColumn(column.column_id, -1)
                        }}
                      >
                        <ChevronLeft size={16} aria-hidden />
                      </button>
                      <button
                        type="button"
                        className={arrowClasses}
                        aria-label={`Переместить «${column.title}» вправо`}
                        aria-disabled={busy || index === columns.length - 1}
                        onClick={() => {
                          if (!busy) void moveColumn(column.column_id, 1)
                        }}
                      >
                        <ChevronRight size={16} aria-hidden />
                      </button>
                    </>
                  }
                  actionsAfter={
                    <>
                      <BoardActionButton
                        action="edit"
                        label={`Изменить колонку «${column.title}»`}
                        disabled={busy}
                        onClick={() => setDialog({ subject: 'column', action: 'edit', column })}
                      />
                      <BoardActionButton
                        action="delete"
                        label={`Удалить колонку «${column.title}»`}
                        disabled={busy}
                        onClick={() => setDialog({ subject: 'column', action: 'delete', column })}
                      />
                    </>
                  }
                >
                  {cards && (
                    <ColumnCards
                      columnId={column.column_id}
                      title={column.title}
                      cards={cards.filter((card) => card.column_id === column.column_id)}
                      busy={busy}
                      onAction={(action, card) => setDialog({ subject: 'card', action, card })}
                    />
                  )}
                  <Button
                    id={`add-card-${column.column_id}`}
                    type="button"
                    variant="secondary"
                    className="mt-3 w-full"
                    aria-label={`Добавить карточку в колонку «${column.title}»`}
                    disabled={!cards || busy}
                    onClick={() =>
                      setDialog({ subject: 'card', action: 'create', columnId: column.column_id })
                    }
                  >
                    Добавить карточку
                  </Button>
                </ColumnItem>
              ))}
            </ul>
          </DragDropContext>
        )}
      </div>

      {dialog?.subject === 'column' && dialog.action === 'create' && (
        <CreateColumnDialog onClose={onClose} onCreate={createColumn} />
      )}
      {dialog?.subject === 'column' && dialog.action === 'edit' && (
        <EditColumnDialog column={dialog.column} onClose={onClose} onUpdated={updateColumn} />
      )}
      {dialog?.subject === 'column' && dialog.action === 'delete' && (
        <DeleteColumnDialog
          column={dialog.column}
          onClose={onClose}
          onDelete={async (columnId) => {
            if (await deleteColumn(columnId)) removeColumnCards(columnId)
          }}
        />
      )}
      {dialog?.subject === 'card' && dialog.action === 'create' && (
        <CreateCardDialog
          onClose={onClose}
          onCreate={async (fields) => {
            await createCard(dialog.columnId, fields)
            setCardStatus(`Карточка «${fields.title}» добавлена.`)
          }}
        />
      )}
      {dialog?.subject === 'card' && dialog.action === 'edit' && (
        <EditCardDialog
          card={dialog.card}
          onClose={onClose}
          onEdit={async (card, fields) => {
            await updateCard(card, fields)
            setCardStatus(`Карточка «${fields.title}» сохранена.`)
          }}
        />
      )}
      {dialog?.subject === 'card' && dialog.action === 'delete' && (
        <DeleteCardDialog
          card={dialog.card}
          onClose={onClose}
          onDelete={async (card) => {
            await removeCard(card)
            focusColumnId.current = card.column_id
            setCardStatus(`Карточка «${card.title}» удалена.`)
          }}
        />
      )}
    </section>
  )
}
