import { useState } from 'react'
import type { ReactNode } from 'react'
import { useSearchParams } from 'react-router'
import { useBoards } from '../../../entities/board'
import type { Board } from '../../../entities/board'
import { useDeleteBoard } from '../../../features/delete-board'
import { ManageBoardDialog } from '../../../features/manage-board'
import type { BoardEdit } from '../../../features/manage-board'
import { Alert, Button } from '../../../shared/ui'
import { BoardsList } from '../../../widgets/boards-list'

export function MainPage({ renderBoard }: { renderBoard: (board: Board) => ReactNode }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const { boards, loadError, reload, upsertBoard } = useBoards()
  const deleteWithCleanup = useDeleteBoard()
  const [dialog, setDialog] = useState<BoardEdit | null>(null)
  const [searchAtCreate, setSearchAtCreate] = useState('')

  const boardId = searchParams.get('board_id')
  const board =
    boardId === null ? boards?.[0] : boards?.find((item) => String(item.board_id) === boardId)

  function onCreated(created: Board) {
    if (!upsertBoard(created)) return
    if (window.location.pathname === '/' && window.location.search === searchAtCreate) {
      setSearchParams({ board_id: String(created.board_id) })
    }
  }

  async function onDelete(deletedId: number) {
    if (!(await deleteWithCleanup(deletedId))) return
    const current = new URLSearchParams(window.location.search)
    if (window.location.pathname === '/' && current.get('board_id') === String(deletedId)) {
      current.delete('board_id')
      setSearchParams(current, { replace: true })
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-3xl font-semibold tracking-tight text-slate-900">Доски</h1>
      <BoardsList
        boards={boards}
        boardId={board?.board_id}
        onCreate={() => {
          setSearchAtCreate(window.location.search)
          setDialog({ action: 'create' })
        }}
        onEdit={(action, item) => setDialog({ action, board: item })}
      />

      {loadError ? (
        <div className="flex flex-col items-start gap-3">
          <Alert message="Не удалось загрузить доски." />
          <Button type="button" variant="secondary" onClick={reload}>
            Повторить
          </Button>
        </div>
      ) : !boards ? (
        <p role="status" className="text-sm text-slate-600">
          Загрузка досок…
        </p>
      ) : boards.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <p className="font-medium text-slate-800">Досок пока нет</p>
        </div>
      ) : board ? (
        renderBoard(board)
      ) : (
        <p className="rounded-xl border border-slate-200 bg-white p-5 text-slate-600">
          Доска недоступна.
        </p>
      )}

      {dialog && (
        <ManageBoardDialog
          target={dialog}
          onClose={() => setDialog(null)}
          onCreated={onCreated}
          onUpdated={upsertBoard}
          onDelete={onDelete}
        />
      )}
    </div>
  )
}
