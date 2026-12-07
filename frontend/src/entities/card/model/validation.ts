import { validateTitle } from '../../../shared/forms'
import type { CardFields } from './types'

export function toCardPayload(data: FormData): CardFields {
  return {
    title: String(data.get('title')).trim(),
    content: String(data.get('content')).trim() || null,
  }
}

export function validateCardForm(data: FormData): string | undefined {
  const { title } = toCardPayload(data)
  return validateTitle(title)
}
