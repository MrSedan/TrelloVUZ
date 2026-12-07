export type BoardColumn = {
  column_id: number
  board_id: number
  title: string
  ordinal_position: number
  color: string | null
}

export type BoardColumnFields = Pick<BoardColumn, 'title' | 'ordinal_position'> &
  Partial<Pick<BoardColumn, 'color'>>

export type ColumnDirection = -1 | 1
