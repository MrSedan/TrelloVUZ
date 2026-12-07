export type Board = {
  board_id: number
  owner_user_id: number
  title: string
  created_datetime: string
  updated_datetime: string | null
}

export type BoardFields = Pick<Board, 'title'>
