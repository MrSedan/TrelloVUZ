import { useId, useLayoutEffect, useRef, useState } from 'react'
import type { ComponentPropsWithoutRef, ReactNode, SubmitEvent } from 'react'
import { ApiError, formatParameterErrors, formatRequestError } from '../../../shared/api'
import { Alert, Button } from '../../../shared/ui'

type BoardDialogProps = {
  title: string
  submitLabel: string
  destructive?: boolean
  onClose: () => void
  onSubmit: (data: FormData) => Promise<string | void>
  children: ReactNode
}

export function BoardDialog({
  title,
  submitLabel,
  destructive = false,
  onClose,
  onSubmit,
  children,
}: BoardDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  useLayoutEffect(() => {
    const dialog = dialogRef.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isSubmitting) return

    const data = new FormData(event.currentTarget)
    setError('')
    setIsSubmitting(true)
    try {
      const message = await onSubmit(data)
      if (message) setError(message)
      else onClose()
    } catch (error) {
      if (error instanceof ApiError) {
        const errors = Object.values(formatParameterErrors(error.parameterErrors))
        setError(errors.length ? errors.join('. ') : formatRequestError(error))
      } else {
        setError('Не удалось выполнить запрос. Попробуйте ещё раз')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        if (!isSubmitting) onClose()
      }}
      className="m-auto w-11/12 max-w-md rounded-xl border border-slate-200 bg-white p-6 text-slate-900 shadow-xl backdrop:bg-slate-950/40"
    >
      <h2 id={titleId} className="mb-5 text-xl font-semibold">
        {title}
      </h2>
      <form onSubmit={submit} aria-busy={isSubmitting} className="flex flex-col gap-4">
        <Alert message={error} />
        <fieldset disabled={isSubmitting} className="flex min-w-0 flex-col gap-4">
          <legend className="sr-only">{title}</legend>
          {children}
        </fieldset>
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Отмена
          </Button>
          <Button
            type="submit"
            variant={destructive ? 'danger' : 'primary'}
            isLoading={isSubmitting}
          >
            {submitLabel}
          </Button>
        </div>
      </form>
    </dialog>
  )
}

export function BoardTextField({
  label,
  ...inputProps
}: Pick<
  ComponentPropsWithoutRef<'input'>,
  'name' | 'defaultValue' | 'required' | 'placeholder' | 'maxLength'
> & {
  label: string
}) {
  return (
    <label className="flex flex-col gap-1.5 text-sm font-medium text-slate-700">
      {label}
      <input
        type="text"
        {...inputProps}
        className="w-full rounded-md border border-slate-300 px-3 py-2 text-slate-900 shadow-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
      />
    </label>
  )
}
