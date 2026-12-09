import { describe, expect, it } from 'vitest'
import { apiErrorMessage } from './api-error-message'

describe('apiErrorMessage', () => {
  it('prefers the server error message', () => {
    expect(apiErrorMessage({ response: { data: { error: { message: 'slug taken' } } }, message: 'Request failed' })).toBe('slug taken')
  })

  it('falls back to the error message', () => {
    expect(apiErrorMessage(new Error('Network Error'))).toBe('Network Error')
  })

  it('returns an empty string when there is nothing to show', () => {
    expect(apiErrorMessage(null)).toBe('')
    expect(apiErrorMessage({})).toBe('')
  })
})
