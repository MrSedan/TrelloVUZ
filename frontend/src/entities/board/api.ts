import { request } from '../../shared/api'
import type { Board, BoardFields } from './model/types'

export async function boardsAction(): Promise<Board[]> {
  const { boards } = await request<{ boards: Board[] }>('/boards')
  return boards
}

export async function createBoardAction(fields: BoardFields): Promise<[Board]> {
  const { boards } = await request<{ boards: [Board] }>('/create-board', {
    method: 'POST',
    body: fields,
  })
  return boards
}

export async function editBoardAction(
  boardId: number,
  fields: Partial<BoardFields>,
): Promise<[Board]> {
  const { boards } = await request<{ boards: [Board] }>('/edit-board', {
    method: 'POST',
    body: { ...fields, board_id: boardId },
  })
  return boards
}

export async function deleteBoardAction(boardId: number): Promise<[]> {
  await request('/delete-board', { method: 'POST', body: { board_id: boardId } })
  return []
}
