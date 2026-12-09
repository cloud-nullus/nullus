/**
 * 시드 마이그레이션이 만드는 기본 조직이다.
 *
 * 서버 internal/shared/domain.SeededDefaultOrgID 와 반드시 같은 값이어야 한다.
 * 서버는 토큰에 조직 클레임이 없으면 이 조직을 쓰고, 화면도 같은 값으로 맞춘다.
 */
export const SEEDED_DEFAULT_ORG_ID = '11111111-1111-1111-1111-111111111111'

// 서버 internal/auth/adapter/middleware/jwt_middleware.go 의 orgIDClaimKeys 와 같은 순서다.
// IdP 마다 사용자 속성 매퍼의 클레임 이름이 달라 몇 가지를 함께 본다.
const ORG_ID_CLAIM_KEYS = ['org_id', 'organization_id', 'organization', 'org'] as const

/**
 * 토큰 클레임에서 조직 식별자를 찾는다. 서버 orgIDFromClaims 와 같은 규칙이다 —
 * 문자열만 보고, 앞뒤 공백을 잘라 비어 있지 않은 첫 값을 쓴다.
 *
 * 없으면 빈 문자열을 돌려준다. 기본 조직으로 채울지는 호출하는 쪽이 정한다.
 */
export function orgIdFromClaims(claims: Record<string, unknown> | null | undefined): string {
  if (!claims) return ''
  for (const key of ORG_ID_CLAIM_KEYS) {
    const value = claims[key]
    if (typeof value !== 'string') continue
    const trimmed = value.trim()
    if (trimmed) return trimmed
  }
  return ''
}
