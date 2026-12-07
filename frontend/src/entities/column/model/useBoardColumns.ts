import { useEffect, useRef, useState } from 'react'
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

export function useBoardColumns(boardId: number) {
  const [columns, setColumns] = useState<BoardColumn[] | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [reorderError, setReorderError] = useState(false)
  const [isReordering, setIsReordering] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const reordering = useRef(false)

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

  function reload() {
    setColumns(null)
    setLoadError(false)
    setReorderError(false)
    setAttempt((value) => value + 1)
  }

  async function createColumn(fields: Omit<BoardColumnFields, 'ordinal_position'>) {
    const current = await boardColumnsAction(boardId)
    setColumns(current)
    let ordinal = (current.at(-1)?.ordinal_position ?? -1) + 1
    if (ordinal > maxOrdinalPosition) {
      const first = Math.min(0, maxOrdinalPosition - current.length)
      const ordered = current.map((column, index) => ({
        ...column,
        ordinal_position: first + index,
      }))
      await newOrdinalPositionsAction(
        boardId,
        Object.fromEntries(ordered.map((column) => [column.column_id, column.ordinal_position])),
      )
      setColumns(ordered)
      ordinal = first + current.length
    }

    const [created] = await createBoardColumnAction(boardId, {
      ...fields,
      ordinal_position: ordinal,
    })
    setColumns((items) => [...(items ?? []), created])
  }

  function updateColumn(updated: BoardColumn) {
    setColumns(
      (items) =>
        items?.map((column) => (column.column_id === updated.column_id ? updated : column)) ?? null,
    )
  }

  async function deleteColumn(columnId: number) {
    await deleteBoardColumnAction(boardId, columnId)
    setColumns((items) => items?.filter((column) => column.column_id !== columnId) ?? null)
  }

  async function moveColumn(columnId: number, direction: ColumnDirection) {
    if (!columns || reordering.current) return

    const snapshot = columns
    const optimistic = swapWithNeighbor(snapshot, columnId, direction)
    if (optimistic === snapshot) return

    reordering.current = true
    setIsReordering(true)
    setReorderError(false)
    setColumns(optimistic)
    try {
      setColumns(await moveBoardColumn(boardId, columnId, direction))
    } catch {
      setColumns((items) => (items === optimistic ? snapshot : items))
      setReorderError(true)
    } finally {
      reordering.current = false
      setIsReordering(false)
    }
  }

  return {
    columns,
    loadError,
    reorderError,
    isReordering,
    reload,
    createColumn,
    updateColumn,
    deleteColumn,
    moveColumn,
  }
}
