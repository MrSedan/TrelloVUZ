import { useCardStore } from '../../../entities/card'
import type { CardFields } from '../../../entities/card'

export function useCreateCard(boardId: number) {
  const createCard = useCardStore((state) => state.createCard)
  return (columnId: number, fields: CardFields) => createCard(boardId, columnId, fields)
}
