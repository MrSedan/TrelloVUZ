import { useEffect, useRef, useState } from 'react'
import { cardsAction, createCardInColumn, deleteCard, editCard, orderColumnCards } from '../api'
import type { Card, CardFields } from './types'

export function useBoardCards(boardId: number) {
  const [cards, setCards] = useState<Card[] | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [isSaving, setIsSaving] = useState(false)
  const [moveError, setMoveError] = useState(false)
  const saving = useRef(false)

  useEffect(() => {
    let active = true
    cardsAction(boardId).then(
      (items) => {
        if (active) setCards(items)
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
    setLoadError(false)
    setAttempt((value) => value + 1)
  }

  async function save(next: Card[], persist: () => Promise<Card[]>) {
    if (saving.current) throw new Error('Card update already in progress')

    const snapshot = cards
    saving.current = true
    setIsSaving(true)
    setMoveError(false)
    setCards(next)
    try {
      setCards(await persist())
    } catch (error) {
      setCards(snapshot)
      throw error
    } finally {
      saving.current = false
      setIsSaving(false)
    }
  }

  async function createCard(columnId: number, fields: CardFields) {
    const current = cards ?? []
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
    await save([...current, pending], async () => [
      ...current,
      await createCardInColumn(boardId, columnId, fields),
    ])
  }

  async function updateCard(card: Card, fields: CardFields) {
    const replace = (updated: Card) =>
      (cards ?? []).map((item) => (item.card_id === card.card_id ? updated : item))
    await save(replace({ ...card, ...fields }), async () => replace(await editCard(card, fields)))
  }

  async function removeCard(card: Card) {
    const next = (cards ?? []).filter((item) => item.card_id !== card.card_id)
    await save(next, async () => {
      await deleteCard(card)
      return next
    })
  }

  function removeColumnCards(columnId: number) {
    setCards((items) => items?.filter((card) => card.column_id !== columnId) ?? null)
  }

  async function moveCard(cardId: number, columnId: number, index: number) {
    if (!cards || saving.current) return

    const card = cards.find((item) => item.card_id === cardId)
    if (!card) return

    const source = cards.filter((item) => item.column_id === card.column_id)
    if (card.column_id === columnId && source.indexOf(card) === index) return

    const next = cards.filter((item) => item.card_id !== cardId)
    const destination = next.filter((item) => item.column_id === columnId)
    const before = destination[index]
    next.splice(before ? next.indexOf(before) : next.length, 0, { ...card, column_id: columnId })
    try {
      await save(next, () => orderColumnCards(boardId, cardId, columnId, before?.card_id ?? null))
    } catch {
      setMoveError(true)
    }
  }

  return {
    cards,
    loadError,
    moveError,
    isSaving,
    reload,
    createCard,
    updateCard,
    removeCard,
    removeColumnCards,
    moveCard,
  }
}
