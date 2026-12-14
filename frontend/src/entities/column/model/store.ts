import { create } from 'zustand'
import { devtools } from 'zustand/middleware'
import { createBoardResource } from '../../../shared/lib/board-resource'
import type { BoardEntries } from '../../../shared/lib/board-resource'
import {
  boardColumnsAction,
  createBoardColumnAction,
  deleteBoardColumnAction,
  moveBoardColumn,
  newOrdinalPositionsAction,
} from '../api'
import type { BoardColumn, BoardColumnFields, ColumnDirection } from './types'

const maxOrdinalPosition = 32767

function swapWithNeighbor(columns: BoardColumn[], columnId: number, direction: ColumnDirection) {
  const index = columns.findIndex((column) => column.column_id === columnId)
  const column = columns[index]
  const neighbor = columns[index + direction]
  if (!column || !neighbor) return columns

  const next = [...columns]
  next[index] = { ...neighbor, ordinal_position: column.ordinal_position }
  next[index + direction] = { ...column, ordinal_position: neighbor.ordinal_position }
  return next
}

type BoardColumns = {
  columns: BoardColumn[] | null
  isLoading: boolean
  loadError: boolean
  reorderError: boolean
  isReordering: boolean
  isSaving: boolean
}

type ColumnStore = {
  columnsByBoard: BoardEntries<BoardColumns>
  ensureLoaded: (boardId: number) => void
  load: (boardId: number) => Promise<void>
  clearBoard: (boardId: number) => void
  reset: () => void
  createColumn: (
    boardId: number,
    fields: Omit<BoardColumnFields, 'ordinal_position'>,
  ) => Promise<void>
  updateColumn: (boardId: number, updated: BoardColumn) => void
  deleteColumn: (boardId: number, columnId: number) => Promise<boolean>
  moveColumn: (boardId: number, columnId: number, direction: ColumnDirection) => Promise<void>
}

export const useColumnStore = create<ColumnStore>()(
  devtools(
    (set, get) => {
      const resource = createBoardResource<BoardColumns>(
        () => get().columnsByBoard,
        (columnsByBoard, action) => set({ columnsByBoard }, false, action),
        {
          columns: null,
          isLoading: false,
          loadError: false,
          reorderError: false,
          isReordering: false,
          isSaving: false,
        },
        async (boardId) => ({ columns: await boardColumnsAction(boardId) }),
      )

      return {
        columnsByBoard: {},
        ensureLoaded: resource.ensureLoaded,
        async load(boardId) {
          const entry = get().columnsByBoard[boardId]
          if (!entry?.isSaving && !entry?.isReordering) await resource.load(boardId)
        },
        clearBoard: resource.clearBoard,
        reset: resource.reset,
        async createColumn(boardId, fields) {
          const entry = get().columnsByBoard[boardId]
          if (!entry?.columns || entry.isSaving || entry.isReordering) {
            throw new Error('Column update unavailable')
          }

          resource.update(boardId, entry, { isSaving: true }, 'createColumn/saving')
          try {
            const current = await boardColumnsAction(boardId)
            if (get().columnsByBoard[boardId]?.key !== entry.key) return
            resource.update(boardId, entry, { columns: current }, 'createColumn/loaded')
            let ordinal = (current.at(-1)?.ordinal_position ?? -1) + 1
            if (ordinal > maxOrdinalPosition) {
              const first = Math.min(0, maxOrdinalPosition - current.length)
              const ordered = current.map((column, index) => ({
                ...column,
                ordinal_position: first + index,
              }))
              await newOrdinalPositionsAction(
                boardId,
                Object.fromEntries(
                  ordered.map((column) => [column.column_id, column.ordinal_position]),
                ),
              )
              resource.update(boardId, entry, { columns: ordered }, 'createColumn/reordered')
              ordinal = first + current.length
            }

            if (get().columnsByBoard[boardId]?.key !== entry.key) return
            const [created] = await createBoardColumnAction(boardId, {
              ...fields,
              ordinal_position: ordinal,
            })
            const latest = get().columnsByBoard[boardId]?.columns ?? []
            resource.update(boardId, entry, { columns: [...latest, created] }, 'createColumn')
          } finally {
            resource.update(boardId, entry, { isSaving: false }, 'createColumn/finished')
          }
        },
        updateColumn(boardId, updated) {
          const entry = get().columnsByBoard[boardId]
          if (entry?.columns) {
            resource.update(
              boardId,
              entry,
              {
                columns: entry.columns.map((column) =>
                  column.column_id === updated.column_id ? updated : column,
                ),
              },
              'updateColumn',
            )
          }
        },
        async deleteColumn(boardId, columnId) {
          const entry = get().columnsByBoard[boardId]
          if (!entry?.columns || entry.isSaving || entry.isReordering) {
            throw new Error('Column update unavailable')
          }

          resource.update(boardId, entry, { isSaving: true }, 'deleteColumn/saving')
          try {
            await deleteBoardColumnAction(boardId, columnId)
            const current = get().columnsByBoard[boardId]
            if (current?.key !== entry.key) return false
            resource.update(
              boardId,
              entry,
              {
                columns: current.columns?.filter((column) => column.column_id !== columnId) ?? null,
              },
              'deleteColumn',
            )
            return true
          } finally {
            resource.update(boardId, entry, { isSaving: false }, 'deleteColumn/finished')
          }
        },
        async moveColumn(boardId, columnId, direction) {
          const entry = get().columnsByBoard[boardId]
          if (!entry?.columns || entry.isReordering || entry.isSaving) return

          const optimistic = swapWithNeighbor(entry.columns, columnId, direction)
          if (optimistic === entry.columns) return

          resource.update(
            boardId,
            entry,
            {
              columns: optimistic,
              isReordering: true,
              reorderError: false,
            },
            'moveColumn',
          )
          try {
            const columns = await moveBoardColumn(boardId, columnId, direction)
            resource.update(boardId, entry, { columns, isReordering: false }, 'moveColumn/saved')
          } catch {
            resource.update(
              boardId,
              entry,
              {
                columns: entry.columns,
                isReordering: false,
                reorderError: true,
              },
              'moveColumn/rollback',
            )
          }
        },
      }
    },
    { name: 'column-store', enabled: import.meta.env.DEV },
  ),
)
