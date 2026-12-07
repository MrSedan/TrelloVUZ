import { useState } from 'react'
import type { SubmitEvent } from 'react'
import { ApiError, formatParameterErrors, formatRequestError } from '../api'

export function useBoardForm({
  onClose,
  onSubmit,
  validate,
}: {
  onClose: () => void
  onSubmit: (data: FormData) => Promise<void>
  validate?: (data: FormData) => string | undefined
}) {
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isSubmitting) return

    const data = new FormData(event.currentTarget)
    const message = validate?.(data)
    setError(message ?? '')
    if (message) return

    setIsSubmitting(true)
    try {
      await onSubmit(data)
      onClose()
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

  return { error, isSubmitting, submit }
}
