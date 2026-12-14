import { deleteBoardAction, useBoardStore } from '../../../entities/board'
import { useCardStore } from '../../../entities/card'
import { useColumnStore } from '../../../entities/column'

export function useDeleteBoard() {
  return async function deleteWithCleanup(boardId: number) {
    const { session } = useBoardStore.getState()
    await deleteBoardAction(boardId)

    const state = useBoardStore.getState()
    if (state.session !== session) return false

    state.removeBoard(boardId)
    useColumnStore.getState().clearBoard(boardId)
    useCardStore.getState().clearBoard(boardId)
    return true
  }
}
