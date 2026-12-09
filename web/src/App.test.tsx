import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { OidcGate } from './App'
import { useAuthStore } from './stores/auth-store'

// OidcGate 는 OIDC 사용자를 auth-store 로 옮긴다. 화면의 조직(user.orgId)은
// 모든 요청의 X-Org-ID·X-User-OrgID 헤더로 실려 가므로, 토큰의 조직 클레임을
// 따라야 한다(nullus-plan#122). 예전에는 시드 조직으로 고정돼 있었다.

let authState: Record<string, unknown> = {}

vi.mock('react-oidc-context', () => ({
  useAuth: () => authState,
}))

// 라우트 트리 전체를 끌어오지 않도록 라우터를 비운다 — OidcGate 만 본다.
vi.mock('./app/routes', () => ({ router: {} }))

function oidcAuth(profile: Record<string, unknown>, accessToken = 'access-token-1') {
  return {
    isLoading: false,
    isAuthenticated: true,
    activeNavigator: undefined,
    error: undefined,
    signinRedirect: vi.fn(),
    user: { profile, access_token: accessToken },
  }
}

describe('OidcGate', () => {
  beforeEach(() => {
    useAuthStore.getState().logout()
  })

  it('should use org_id claim from OIDC token as user orgId', async () => {
    const orgId = '22222222-2222-2222-2222-222222222222'
    authState = oidcAuth({ sub: 'user-a', email: 'a@example.com', org_id: orgId })

    render(
      <OidcGate>
        <div>app</div>
      </OidcGate>,
    )

    await waitFor(() => expect(screen.getByText('app')).toBeInTheDocument())
    expect(useAuthStore.getState().user?.orgId).toBe(orgId)
  })

  // 배포 전에 로그인한 탭은 세션 저장소에 시드 조직으로 채운 사용자와 같은 토큰을
  // 들고 있다. 토큰·사용자가 같다고 건너뛰면 토큰이 갱신될 때까지 시드 조직이 남는다.
  it('should replace stale stored orgId when token is unchanged', async () => {
    const orgId = '22222222-2222-2222-2222-222222222222'
    useAuthStore.getState().login(
      {
        id: 'user-a',
        name: 'A',
        email: 'a@example.com',
        role: 'developer',
        orgId: '11111111-1111-1111-1111-111111111111',
      },
      'access-token-1',
    )
    authState = oidcAuth({ sub: 'user-a', email: 'a@example.com', org_id: orgId }, 'access-token-1')

    render(
      <OidcGate>
        <div>app</div>
      </OidcGate>,
    )

    await waitFor(() => expect(useAuthStore.getState().user?.orgId).toBe(orgId))
  })

  it('should fall back to seeded default org when token has no org claim', async () => {
    authState = oidcAuth({ sub: 'user-b', email: 'b@example.com' })

    render(
      <OidcGate>
        <div>app</div>
      </OidcGate>,
    )

    await waitFor(() => expect(screen.getByText('app')).toBeInTheDocument())
    expect(useAuthStore.getState().user?.orgId).toBe('11111111-1111-1111-1111-111111111111')
  })
})
