import { describe, it, expect } from 'vitest'
import { SEEDED_DEFAULT_ORG_ID, orgIdFromClaims } from './org'

// 서버 internal/auth/adapter/middleware/jwt_middleware.go 의 orgIDFromClaims 와
// 같은 규칙으로 읽어야 화면이 보내는 조직과 서버가 토큰에서 읽는 조직이 같아진다.
describe('orgIdFromClaims', () => {
  it('should read org_id claim', () => {
    expect(orgIdFromClaims({ org_id: 'org-a' })).toBe('org-a')
  })

  it('should follow server key order org_id → organization_id → organization → org', () => {
    expect(
      orgIdFromClaims({ org: 'org-d', organization: 'org-c', organization_id: 'org-b', org_id: 'org-a' }),
    ).toBe('org-a')
    expect(orgIdFromClaims({ org: 'org-d', organization: 'org-c', organization_id: 'org-b' })).toBe('org-b')
    expect(orgIdFromClaims({ org: 'org-d', organization: 'org-c' })).toBe('org-c')
    expect(orgIdFromClaims({ org: 'org-d' })).toBe('org-d')
  })

  it('should trim whitespace and skip blank values', () => {
    expect(orgIdFromClaims({ org_id: '  org-a  ' })).toBe('org-a')
    expect(orgIdFromClaims({ org_id: '   ', organization_id: 'org-b' })).toBe('org-b')
  })

  it('should ignore non-string claim values', () => {
    expect(orgIdFromClaims({ org_id: 42, organization_id: ['org-x'], organization: { id: 'org-y' }, org: 'org-d' })).toBe(
      'org-d',
    )
    expect(orgIdFromClaims({ org_id: null })).toBe('')
  })

  it('should return empty string when no org claim exists', () => {
    expect(orgIdFromClaims({ sub: 'user-1' })).toBe('')
    expect(orgIdFromClaims(undefined)).toBe('')
    expect(orgIdFromClaims(null)).toBe('')
  })
})

describe('SEEDED_DEFAULT_ORG_ID', () => {
  it('should match the server seeded default organization', () => {
    expect(SEEDED_DEFAULT_ORG_ID).toBe('11111111-1111-1111-1111-111111111111')
  })
})
