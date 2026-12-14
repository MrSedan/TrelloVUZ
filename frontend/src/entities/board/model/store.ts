import { create } from 'zustand'
import { devtools } from 'zustand/middleware'
import { boardsAction } from '../api'
import type { Board } from './types'

const initial = { boards: null, isLoading: false, loadError: false }

type BoardStore = {
  session: symbol
  boards: Board[] | null
  isLoading: boolean
  loadError: boolean
  load: () => Promise<void>
  upsertBoard: (board: Board) => void
  removeBoard: (boardId: number) => void
  reset: () => void
}

export const useBoardStore = create<BoardStore>()(
  devtools(
    (set, get) => {
      let request: symbol | undefined
      return {
        ...initial,
        session: Symbol(),
        async load() {
          if (get().isLoading) return

          const currentRequest = Symbol()
          request = currentRequest
          set({ isLoading: true, loadError: false }, false, 'load')
          try {
            const boards = await boardsAction()
            if (request === currentRequest) set({ boards, isLoading: false }, false, 'loaded')
          } catch {
            if (request === currentRequest) {
              set({ loadError: true, isLoading: false }, false, 'loadError')
            }
          }
        },
        upsertBoard(board) {
          set(
            ({ boards }) => ({
              boards: boards?.some((item) => item.board_id === board.board_id)
                ? boards.map((item) => (item.board_id === board.board_id ? board : item))
                : [...(boards ?? []), board],
            }),
            false,
            'upsertBoard',
          )
        },
        removeBoard(boardId) {
          set(
            ({ boards }) => ({
              boards: boards?.filter((item) => item.board_id !== boardId) ?? [],
            }),
            false,
            'removeBoard',
          )
        },
        reset() {
          request = undefined
          set({ ...initial, session: Symbol() }, false, 'reset')
        },
      }
    },
    { name: 'board-store', enabled: import.meta.env.DEV },
  ),
)
