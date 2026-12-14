import { useEffect } from 'react'
import { useColumnStore } from './store'
import type { BoardColumn, BoardColumnFields, ColumnDirection } from './types'

export function useBoardColumns(boardId: number) {
  const entry = useColumnStore((state) => state.columnsByBoard[boardId])

  useEffect(() => {
    useColumnStore.getState().ensureLoaded(boardId)
  }, [boardId])

  const { load, createColumn, updateColumn, deleteColumn, moveColumn } = useColumnStore.getState()
  return {
    columns: entry?.columns ?? null,
    loadError: entry?.loadError ?? false,
    reorderError: entry?.reorderError ?? false,
    isReordering: entry?.isReordering ?? false,
    isSaving: entry?.isSaving ?? false,
    reload: () => load(boardId),
    createColumn: (fields: Omit<BoardColumnFields, 'ordinal_position'>) =>
      createColumn(boardId, fields),
    updateColumn: (updated: BoardColumn) => {
      if (useColumnStore.getState().columnsByBoard[boardId]?.key === entry?.key) {
        updateColumn(boardId, updated)
      }
    },
    deleteColumn: (columnId: number) => deleteColumn(boardId, columnId),
    moveColumn: (columnId: number, direction: ColumnDirection) =>
      moveColumn(boardId, columnId, direction),
  }
}
