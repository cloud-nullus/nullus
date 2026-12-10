import { beforeEach, describe, expect, it, vi } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { fireEvent, screen } from '@testing-library/react'
import { renderWithProviders } from '../../../__tests__/test-utils'
import { UserManagementPage } from './user-management-page'

const mockNavigate = vi.hoisted(() => vi.fn())
const mockUseOrganization = vi.hoisted(() => vi.fn())
const mockUseMembers = vi.hoisted(() => vi.fn())
const mockUseInviteMember = vi.hoisted(() => vi.fn())
const mockUseUpdateUserRole = vi.hoisted(() => vi.fn())
const mockUseUpdateMember = vi.hoisted(() => vi.fn())
const mockUseDeactivateUser = vi.hoisted(() => vi.fn())
const mockUseCreateInviteLink = vi.hoisted(() => vi.fn())
const mockUseInviteLinks = vi.hoisted(() => vi.fn())
const mockUseRevokeInviteLink = vi.hoisted(() => vi.fn())
const mockUseSearchUser = vi.hoisted(() => vi.fn())

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom')
  return {
    ...actual,
    useNavigate: () => mockNavigate,
    useLocation: () => ({ pathname: '/admin/user-management', search: '', hash: '', state: null, key: 'test' }),
  }
})

vi.mock('../../../stores/auth-store', () => ({
  useAuthStore: vi.fn(() => ({ role: 'admin', user: null, isAuthenticated: true })),
}))

vi.mock('../api/admin-api', () => ({
  useOrganization: (...args: unknown[]) => mockUseOrganization(...args),
  useMembers: (...args: unknown[]) => mockUseMembers(...args),
  useInviteMember: (...args: unknown[]) => mockUseInviteMember(...args),
  useUpdateUserRole: (...args: unknown[]) => mockUseUpdateUserRole(...args),
  useUpdateMember: (...args: unknown[]) => mockUseUpdateMember(...args),
  useDeactivateUser: (...args: unknown[]) => mockUseDeactivateUser(...args),
  useCreateInviteLink: (...args: unknown[]) => mockUseCreateInviteLink(...args),
  useInviteLinks: (...args: unknown[]) => mockUseInviteLinks(...args),
  useRevokeInviteLink: (...args: unknown[]) => mockUseRevokeInviteLink(...args),
  useSearchUser: (...args: unknown[]) => mockUseSearchUser(...args),
}))

describe('UserManagementPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()

    mockUseOrganization.mockReturnValue({ data: { id: 'org-1' } })
    mockUseMembers.mockReturnValue({
      data: {
        items: [
          {
            id: 'm1',
            name: 'Alice Kim',
            email: 'alice@nullus.io',
            role: 'admin',
            status: 'active',
            joinedAt: '2026-01-01T00:00:00Z',
          },
        ],
        total: 1,
      },
      isLoading: false,
    })
    mockUseInviteMember.mockReturnValue({ mutate: vi.fn(), isPending: false })
    mockUseUpdateUserRole.mockReturnValue({ mutate: vi.fn(), isPending: false })
    mockUseUpdateMember.mockReturnValue({ mutate: vi.fn(), isPending: false })
    mockUseDeactivateUser.mockReturnValue({ mutate: vi.fn(), isPending: false })
    mockUseCreateInviteLink.mockReturnValue({ mutate: vi.fn(), isPending: false })
    mockUseInviteLinks.mockReturnValue({ data: { items: [] } })
    mockUseRevokeInviteLink.mockReturnValue({ mutate: vi.fn(), isPending: false })
    mockUseSearchUser.mockReturnValue({ data: { found: false }, isFetching: false })
  })

  it('renders without crash', () => {
    renderWithProviders(<UserManagementPage />)

    expect(screen.getAllByText('User Management').length).toBeGreaterThan(0)
  })

  it('shows loading state in users tab', () => {
    mockUseMembers.mockReturnValue({ data: undefined, isLoading: true })

    renderWithProviders(<UserManagementPage />)
    fireEvent.click(screen.getByRole('button', { name: 'Users' }))

    expect(screen.queryAllByText('Loading users...').length).toBeGreaterThan(0)
  })

  it('renders user data in users tab', () => {
    renderWithProviders(<UserManagementPage />)
    fireEvent.click(screen.getByRole('button', { name: 'Users' }))

    expect(screen.getByText('Alice Kim')).toBeInTheDocument()
    expect(screen.getByText('alice@nullus.io')).toBeInTheDocument()
    expect(screen.getByText('Pending Invites')).toBeInTheDocument()
  })

  it('shows empty state when no users exist', () => {
    mockUseMembers.mockReturnValue({ data: { items: [], total: 0 }, isLoading: false })

    renderWithProviders(<UserManagementPage />)
    fireEvent.click(screen.getByRole('button', { name: 'Users' }))

    expect(screen.queryAllByText(/No users found\.|사용자가 없습니다\./).length).toBeGreaterThan(0)
  })

  it('renders edit action button in users table', () => {
    renderWithProviders(<UserManagementPage />)
    fireEvent.click(screen.getByRole('button', { name: 'Users' }))

    expect(screen.getByRole('button', { name: /Edit/i })).toBeInTheDocument()
  })

  // 초대가 하나도 없으면 화면 코드에 박힌 예시 초대 두 건(inv-1 · inv-2)을 대신 보였다.
  it('shows the empty state instead of sample invites when there are no invites', () => {
    renderWithProviders(<UserManagementPage />)
    fireEvent.click(screen.getByRole('button', { name: 'Users' }))

    expect(screen.getByText('No pending invites.')).toBeInTheDocument()
  })

  // 링크 만들기가 실패하면 가짜 토큰으로 만든 링크를 클립보드에 넣고 성공한 것처럼 창을 닫았다.
  it('keeps the invite-link modal open with an error and copies nothing when creation fails', () => {
    const writeText = vi.fn()
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    mockUseCreateInviteLink.mockReturnValue({
      mutate: (_req: unknown, opts: { onError?: (e: unknown) => void }) => opts.onError?.(new Error('quota exceeded')),
      isPending: false,
    })

    renderWithProviders(<UserManagementPage />)
    fireEvent.click(screen.getByRole('button', { name: /Generate Invite Link/ }))
    fireEvent.click(screen.getByRole('button', { name: /^Generate$/ }))

    expect(writeText).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent(/Couldn't create the invite link\..*quota exceeded/)
    expect(screen.getByRole('button', { name: /^Generate$/ })).toBeInTheDocument()
  })

  // 서버의 초대 엔드포인트는 아직 자리막음이라 빈 토큰 · 빈 주소로 "성공" 한다. 그걸 성공으로
  // 받아 빈 문자열을 복사하고 창을 닫았다.
  it('tells the admin invite links are unavailable when the server returns no link', () => {
    const writeText = vi.fn()
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    mockUseCreateInviteLink.mockReturnValue({
      mutate: (_req: unknown, opts: { onSuccess?: (d: unknown) => void }) =>
        opts.onSuccess?.({ token: '', url: '', role: 'developer', expiresAt: '' }),
      isPending: false,
    })

    renderWithProviders(<UserManagementPage />)
    fireEvent.click(screen.getByRole('button', { name: /Generate Invite Link/ }))
    fireEvent.click(screen.getByRole('button', { name: /^Generate$/ }))

    expect(writeText).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent("Invite links aren't available on this server yet.")
  })
})
