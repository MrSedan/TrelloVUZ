import { useEffect } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { useBoardStore } from './store'
import type { Board } from './types'

export function useBoards() {
  const { boards, loadError, session, load } = useBoardStore(
    useShallow(({ boards, loadError, session, load }) => ({ boards, loadError, session, load })),
  )

  useEffect(() => {
    if (!useBoardStore.getState().boards) void load()
  }, [load])

  function upsertBoard(board: Board) {
    const state = useBoardStore.getState()
    if (state.session !== session) return false
    state.upsertBoard(board)
    return true
  }

  return { boards, loadError, reload: load, upsertBoard }
}
