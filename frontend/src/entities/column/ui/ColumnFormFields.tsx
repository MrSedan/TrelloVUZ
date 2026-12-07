import { BoardTextField } from '../../../shared/forms'
import type { BoardColumn } from '../model/types'

export function ColumnFormFields({ column }: { column?: BoardColumn }) {
  return (
    <>
      <BoardTextField name="title" label="Название" defaultValue={column?.title} required />
      <BoardTextField
        name="color"
        label="Цвет (HEX, необязательно)"
        defaultValue={column?.color ?? ''}
        placeholder="6366f1"
        maxLength={6}
      />
    </>
  )
}
