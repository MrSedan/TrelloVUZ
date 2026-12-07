import { createBoardAction, deleteBoardAction, editBoardAction } from '../../../entities/board'
import type { Board } from '../../../entities/board'
import { BoardDialog, BoardTextField, validateTitle } from '../../../shared/forms'

export type BoardEdit = { action: 'create' } | { action: 'edit' | 'delete'; board: Board }

const dialogTitles = { create: 'Новая доска', edit: 'Изменить доску', delete: 'Удалить доску?' }
const dialogActions = { create: 'Создать', edit: 'Сохранить', delete: 'Удалить' }

export function ManageBoardDialog({
  target,
  onClose,
  onCreated,
  onUpdated,
  onDeleted,
}: {
  target: BoardEdit
  onClose: () => void
  onCreated: (board: Board) => void
  onUpdated: (board: Board) => void
  onDeleted: (boardId: number) => void
}) {
  async function saveBoard(data: FormData) {
    if (target.action === 'delete') {
      await deleteBoardAction(target.board.board_id)
      onDeleted(target.board.board_id)
      return
    }

    const fields = { title: String(data.get('title')).trim() }
    if (target.action === 'edit') {
      const [updated] = await editBoardAction(target.board.board_id, fields)
      onUpdated(updated)
    } else {
      const [created] = await createBoardAction(fields)
      onCreated(created)
    }
  }

  return (
    <BoardDialog
      title={dialogTitles[target.action]}
      submitLabel={dialogActions[target.action]}
      destructive={target.action === 'delete'}
      onClose={onClose}
      validate={
        target.action === 'delete'
          ? undefined
          : (data) => validateTitle(String(data.get('title')).trim())
      }
      onSubmit={saveBoard}
    >
      {target.action === 'delete' ? (
        <p className="text-sm text-slate-700 [overflow-wrap:anywhere]">
          Доска «{target.board.title}», её колонки и карточки будут удалены.
        </p>
      ) : (
        <BoardTextField
          name="title"
          label="Название"
          defaultValue={target.action === 'edit' ? target.board.title : undefined}
          required
        />
      )}
    </BoardDialog>
  )
}
