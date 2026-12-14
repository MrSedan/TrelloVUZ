import { create } from 'zustand'
import { devtools } from 'zustand/middleware'
import { createBoardResource } from '../../../shared/lib/board-resource'
import type { BoardEntries } from '../../../shared/lib/board-resource'
import { cardsAction, createCardInColumn, deleteCard, editCard, orderColumnCards } from '../api'
import type { Card, CardFields } from './types'

type BoardCards = {
  cards: Card[] | null
  isLoading: boolean
  loadError: boolean
  isSaving: boolean
  moveError: boolean
}

type CardStore = {
  cardsByBoard: BoardEntries<BoardCards>
  ensureLoaded: (boardId: number) => void
  load: (boardId: number) => Promise<void>
  clearBoard: (boardId: number) => void
  reset: () => void
  createCard: (boardId: number, columnId: number, fields: CardFields) => Promise<void>
  updateCard: (boardId: number, card: Card, fields: CardFields) => Promise<void>
  removeCard: (boardId: number, card: Card) => Promise<void>
  removeColumnCards: (boardId: number, columnId: number) => void
  moveCard: (boardId: number, cardId: number, columnId: number, index: number) => Promise<void>
}

export const useCardStore = create<CardStore>()(
  devtools(
    (set, get) => {
      const resource = createBoardResource<BoardCards>(
        () => get().cardsByBoard,
        (cardsByBoard, action) => set({ cardsByBoard }, false, action),
        { cards: null, isLoading: false, loadError: false, isSaving: false, moveError: false },
        async (boardId) => ({ cards: await cardsAction(boardId) }),
      )

      async function save(
        boardId: number,
        next: Card[],
        action: string,
        persist: () => Promise<Card[]>,
      ) {
        const entry = get().cardsByBoard[boardId]
        if (!entry?.cards || entry.isSaving) throw new Error('Card update unavailable')

        const { update } = resource
        update(boardId, entry, { cards: next, isSaving: true, moveError: false }, action)
        try {
          update(boardId, entry, { cards: await persist(), isSaving: false }, `${action}/saved`)
        } catch (error) {
          update(boardId, entry, { cards: entry.cards, isSaving: false }, `${action}/rollback`)
          throw error
        }
      }

      async function createCard(boardId: number, columnId: number, fields: CardFields) {
        const current = get().cardsByBoard[boardId]?.cards ?? []
        const pending: Card = {
          ...fields,
          card_id: -1,
          board_id: boardId,
          column_id: columnId,
          sort_index:
            (current.filter((card) => card.column_id === columnId).at(-1)?.sort_index ?? -1) + 1,
          color: null,
          is_archived: false,
        }
        await save(boardId, [...current, pending], 'createCard', async () => [
          ...current,
          await createCardInColumn(boardId, columnId, fields),
        ])
      }

      async function updateCard(boardId: number, card: Card, fields: CardFields) {
        const cards = get().cardsByBoard[boardId]?.cards ?? []
        const replace = (updated: Card) =>
          cards.map((item) => (item.card_id === card.card_id ? updated : item))
        await save(boardId, replace({ ...card, ...fields }), 'updateCard', async () =>
          replace(await editCard(card, fields)),
        )
      }

      async function removeCard(boardId: number, card: Card) {
        const cards = get().cardsByBoard[boardId]?.cards ?? []
        const next = cards.filter((item) => item.card_id !== card.card_id)
        await save(boardId, next, 'removeCard', async () => {
          await deleteCard(card)
          return next
        })
      }

      function removeColumnCards(boardId: number, columnId: number) {
        const entry = get().cardsByBoard[boardId]
        if (entry?.isLoading) {
          resource.clearBoard(boardId)
          void resource.load(boardId)
          return
        }

        if (entry?.cards) {
          resource.update(
            boardId,
            entry,
            {
              cards: entry.cards.filter((card) => card.column_id !== columnId),
            },
            'removeColumnCards',
          )
        }
      }

      async function moveCard(boardId: number, cardId: number, columnId: number, index: number) {
        const entry = get().cardsByBoard[boardId]
        if (!entry?.cards || entry.isSaving) return

        const { cards } = entry

        const card = cards.find((item) => item.card_id === cardId)
        if (!card) return

        const source = cards.filter((item) => item.column_id === card.column_id)
        if (card.column_id === columnId && source.indexOf(card) === index) return

        const next = cards.filter((item) => item.card_id !== cardId)
        const destination = next.filter((item) => item.column_id === columnId)
        const before = destination[index]
        next.splice(before ? next.indexOf(before) : next.length, 0, {
          ...card,
          column_id: columnId,
        })
        try {
          await save(boardId, next, 'moveCard', () =>
            orderColumnCards(boardId, cardId, columnId, before?.card_id ?? null),
          )
        } catch {
          resource.update(boardId, entry, { moveError: true }, 'moveCard/error')
        }
      }

      return {
        cardsByBoard: {},
        ensureLoaded: resource.ensureLoaded,
        async load(boardId) {
          if (!get().cardsByBoard[boardId]?.isSaving) await resource.load(boardId)
        },
        clearBoard: resource.clearBoard,
        reset: resource.reset,
        createCard,
        updateCard,
        removeCard,
        removeColumnCards,
        moveCard,
      }
    },
    { name: 'card-store', enabled: import.meta.env.DEV },
  ),
)
