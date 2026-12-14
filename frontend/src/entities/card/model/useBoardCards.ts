import { useEffect } from 'react'
import { useCardStore } from './store'
import type { Card, CardFields } from './types'

export function useBoardCards(boardId: number) {
  const entry = useCardStore((state) => state.cardsByBoard[boardId])

  useEffect(() => {
    useCardStore.getState().ensureLoaded(boardId)
  }, [boardId])

  const { load, updateCard, removeCard, removeColumnCards, moveCard } = useCardStore.getState()
  return {
    cards: entry?.cards ?? null,
    loadError: entry?.loadError ?? false,
    moveError: entry?.moveError ?? false,
    isSaving: entry?.isSaving ?? false,
    reload: () => load(boardId),
    updateCard: (card: Card, fields: CardFields) => updateCard(boardId, card, fields),
    removeCard: (card: Card) => removeCard(boardId, card),
    removeColumnCards: (columnId: number) => removeColumnCards(boardId, columnId),
    moveCard: (cardId: number, columnId: number, index: number) =>
      moveCard(boardId, cardId, columnId, index),
  }
}
