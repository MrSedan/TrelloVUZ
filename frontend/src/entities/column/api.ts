import { request } from '../../shared/api'
import type { BoardColumn, BoardColumnFields, ColumnDirection } from './model/types'

export async function boardColumnsAction(boardId: number): Promise<BoardColumn[]> {
  const query = new URLSearchParams({ board_id: String(boardId) })
  const { board_columns } = await request<{ board_columns: BoardColumn[] }>(
    `/board-columns?${query}`,
  )
  return board_columns
}

export async function createBoardColumnAction(
  boardId: number,
  fields: BoardColumnFields,
): Promise<[BoardColumn]> {
  const { board_columns } = await request<{ board_columns: [BoardColumn] }>(
    '/create-board-column',
    {
      method: 'POST',
      body: { ...fields, board_id: boardId },
    },
  )
  return board_columns
}

export async function editBoardColumnAction(
  boardId: number,
  columnId: number,
  fields: Partial<BoardColumnFields>,
): Promise<[BoardColumn]> {
  const { board_columns } = await request<{ board_columns: [BoardColumn] }>('/edit-board-column', {
    method: 'POST',
    body: { ...fields, board_id: boardId, column_id: columnId },
  })
  return board_columns
}

export async function deleteBoardColumnAction(boardId: number, columnId: number): Promise<[]> {
  await request('/delete-board-column', {
    method: 'POST',
    body: { board_id: boardId, column_id: columnId },
  })
  return []
}

export async function newOrdinalPositionsAction(
  boardId: number,
  ordinalPositions: Record<number, number>,
): Promise<[]> {
  await request('/new-ordinal-positions', {
    method: 'POST',
    body: { board_id: boardId, ordinal_positions: ordinalPositions },
  })
  return []
}

export async function moveBoardColumn(
  boardId: number,
  columnId: number,
  direction: ColumnDirection,
) {
  const path =
    direction === -1 ? '/frontend/move-board-column-left' : '/frontend/move-board-column-right'
  const { board_columns } = await request<{ board_columns: BoardColumn[] }>(path, {
    method: 'POST',
    body: { board_id: boardId, column_id: columnId },
  })
  return board_columns
}
