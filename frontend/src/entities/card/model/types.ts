export type Card = {
  card_id: number
  board_id: number
  column_id: number
  sort_index: number
  title: string
  content: string | null
  color: string | null
  is_archived: boolean
}

export type CardFields = Pick<Card, 'title' | 'content'>
