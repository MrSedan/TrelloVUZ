import { request } from '../../shared/api'
import type { Card, CardFields } from './model/types'

export async function cardsAction(boardId: number): Promise<Card[]> {
  const query = new URLSearchParams({ board_id: String(boardId) })
  const { cards } = await request<{ cards: Card[] }>(`/cards?${query}`)
  return cards
}

export async function createCardInColumn(boardId: number, columnId: number, fields: CardFields) {
  const { cards } = await request<{ cards: [Card] }>('/create-card', {
    method: 'POST',
    body: { ...fields, board_id: boardId, column_id: columnId },
  })
  return cards[0]
}

export async function editCard(card: Card, fields: CardFields) {
  const { cards } = await request<{ cards: [Card] }>('/edit-card', {
    method: 'POST',
    body: { ...fields, board_id: card.board_id, column_id: card.column_id, card_id: card.card_id },
  })
  return cards[0]
}

export async function deleteCard(card: Card): Promise<void> {
  await request('/delete-card', {
    method: 'POST',
    body: { board_id: card.board_id, column_id: card.column_id, card_id: card.card_id },
  })
}

export async function orderColumnCards(
  boardId: number,
  cardId: number,
  columnId: number,
  beforeCardId: number | null,
) {
  const { cards } = await request<{ cards: Card[] }>('/order-column-cards', {
    method: 'POST',
    body: {
      board_id: boardId,
      card_id: cardId,
      target_column_id: columnId,
      before_card_id: beforeCardId,
    },
  })
  return cards
}
