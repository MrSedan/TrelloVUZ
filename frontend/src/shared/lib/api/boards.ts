import { request } from './api'

export type Board = {
  board_id: number
  owner_user_id: number
  title: string
  created_datetime: string
  updated_datetime: string | null
}

export type BoardColumn = {
  column_id: number
  board_id: number
  title: string
  ordinal_position: number
  color: string | null
}

export type BoardFields = Pick<Board, 'title'>
export type BoardColumnFields = Pick<BoardColumn, 'title' | 'ordinal_position'> &
  Partial<Pick<BoardColumn, 'color'>>

export async function boardsAction(): Promise<Board[]> {
  const { boards } = await request<{ boards: Board[] }>('/api/boards')
  return boards
}

export async function createBoardAction(fields: BoardFields): Promise<[Board]> {
  const { boards } = await request<{ boards: [Board] }>('/api/create-board', {
    method: 'POST',
    body: fields,
  })
  return boards
}

export async function editBoardAction(
  boardId: number,
  fields: Partial<BoardFields>,
): Promise<[Board]> {
  const { boards } = await request<{ boards: [Board] }>('/api/edit-board', {
    method: 'POST',
    body: { ...fields, board_id: boardId },
  })
  return boards
}

export async function deleteBoardAction(boardId: number): Promise<[]> {
  await request('/api/delete-board', { method: 'POST', body: { board_id: boardId } })
  return []
}

export async function boardColumnsAction(boardId: number): Promise<BoardColumn[]> {
  const query = new URLSearchParams({ board_id: String(boardId) })
  const { board_columns } = await request<{ board_columns: BoardColumn[] }>(
    `/api/board-columns?${query}`,
  )
  return board_columns
}

export async function createBoardColumnAction(
  boardId: number,
  fields: BoardColumnFields,
): Promise<[BoardColumn]> {
  const { board_columns } = await request<{ board_columns: [BoardColumn] }>(
    '/api/create-board-column',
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
  const { board_columns } = await request<{ board_columns: [BoardColumn] }>(
    '/api/edit-board-column',
    {
      method: 'POST',
      body: { ...fields, board_id: boardId, column_id: columnId },
    },
  )
  return board_columns
}

export async function deleteBoardColumnAction(boardId: number, columnId: number): Promise<[]> {
  await request('/api/delete-board-column', {
    method: 'POST',
    body: { board_id: boardId, column_id: columnId },
  })
  return []
}

export async function newOrdinalPositionsAction(
  boardId: number,
  ordinalPositions: Record<number, number>,
): Promise<[]> {
  await request('/api/new-ordinal-positions', {
    method: 'POST',
    body: { board_id: boardId, ordinal_positions: ordinalPositions },
  })
  return []
}
