import { BoardTextField } from '../../../shared/forms'
import type { CardFields } from '../model/types'

export function CardFormFields({ card }: { card?: CardFields }) {
  return (
    <>
      <BoardTextField
        name="title"
        label="Название"
        defaultValue={card?.title}
        maxLength={255}
        required
      />
      <label className="flex flex-col gap-1.5 text-sm font-medium text-slate-700">
        Описание
        <textarea
          name="content"
          rows={4}
          defaultValue={card?.content ?? ''}
          className="w-full resize-y rounded-md border border-slate-300 px-3 py-2 text-base text-slate-900 shadow-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
        />
      </label>
    </>
  )
}
