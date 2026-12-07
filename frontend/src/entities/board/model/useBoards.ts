import { useEffect, useState } from 'react'
import { boardsAction } from '../api'
import type { Board } from './types'

export function useBoards() {
  const [boards, setBoards] = useState<Board[] | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    boardsAction().then(
      (items) => {
        if (active) setBoards(items)
      },
      () => {
        if (active) setLoadError(true)
      },
    )
    return () => {
      active = false
    }
  }, [attempt])

  function reload() {
    setLoadError(false)
    setAttempt((value) => value + 1)
  }

  function upsertBoard(board: Board) {
    setBoards((items) => {
      if (!items?.some((item) => item.board_id === board.board_id)) {
        return [...(items ?? []), board]
      }
      return items.map((item) => (item.board_id === board.board_id ? board : item))
    })
  }

  function removeBoard(boardId: number) {
    setBoards((items) => items?.filter((item) => item.board_id !== boardId) ?? [])
  }

  return { boards, loadError, reload, upsertBoard, removeBoard }
}
