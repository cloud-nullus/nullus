import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import type { TFunction } from 'i18next'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { GitBranch, Link2, LoaderCircle, Mail, Pencil, Plus, Server, Shield, Trash2, UserPlus, Users } from 'lucide-react'
import { iconProps } from '../../../components/ui/icon'
import type { ColumnDef } from '@tanstack/react-table'
import { useMembers, useInviteMember, useUpdateUserRole, useUpdateMember, useDeactivateUser, useOrganization, useSearchUser, useCreateInviteLink, useInviteLinks, useRevokeInviteLink } from '../api/admin-api'
import type { MemberRole, MemberStatus, InviteLink } from '../api/admin-api'
import { Button } from '../../../components/ui/button'
import { Tabs } from '../../../components/ui/tabs'
import { Select } from '../../../components/ui/select'
import { Input } from '../../../components/ui/input'
import { Modal } from '../../../components/ui/modal'
import { ConfirmDialog } from '../../../components/shared/confirm-dialog'
import { DataTable } from '../../../components/shared/data-table'
import { cn } from '../../../lib/utils'
import { formatDateTime, resolveLocale } from '../../../lib/locale'
import { PageHeader } from '../../../components/layout/page-header'
import { SearchInput } from '../../../components/ui/search-input'
import { tableHeadRowClass, thClass } from '../../../components/shared/table-chrome'
import { Badge } from '../../../components/ui/badge'
import { apiErrorMessage } from '../utils/api-error-message'

type ActiveRoleTab = 'all' | MemberRole

type MenuCategory = 'stack' | 'cicd' | 'observability' | 'admin'

const MENU_CATEGORY_LABEL: Record<MenuCategory, string> = {
  stack: 'DevSecOps Stack',
  cicd: 'CI/CD',
  observability: 'Observability',
  admin: 'Admin',
}

interface MenuAccess {
  name: string
  access: 'View' | 'Edit'
  category: MenuCategory
}

interface ButtonGroup {
  category: MenuCategory
  items: string[]
}

interface RolePermission {
  role: MemberRole
  color: { bg: string; text: string; border: string; accessEdit: string; accessView: string }
  icon: typeof Shield
  menus: MenuAccess[]
  buttons: ButtonGroup[]
}

const ROLE_PERMISSIONS: RolePermission[] = [
  {
    role: 'admin',
    color: {
      bg: 'color-mix(in srgb, var(--color-error) 7%, transparent)',
      text: 'var(--color-error)',
      border: 'color-mix(in srgb, var(--color-error) 22%, transparent)',
      accessEdit: 'bg-[color-mix(in_srgb,_var(--color-error)_15%,_transparent)] text-[var(--color-error)]',
      accessView: 'bg-[color-mix(in_srgb,_var(--color-error)_8%,_transparent)] text-[var(--color-error)]',
    },
    icon: Shield,
    menus: [
      { name: 'Stack Template', access: 'Edit', category: 'stack' },
      { name: 'Stack List', access: 'Edit', category: 'stack' },
      { name: 'Stack Install', access: 'Edit', category: 'stack' },
      { name: 'Stack History', access: 'View', category: 'stack' },
      { name: 'CI/CD Template', access: 'Edit', category: 'cicd' },
      { name: 'CI/CD List', access: 'Edit', category: 'cicd' },
      { name: 'CI/CD History', access: 'View', category: 'cicd' },
      { name: 'Monitoring', access: 'View', category: 'observability' },
      { name: 'Alert Rules', access: 'Edit', category: 'observability' },
      { name: 'Security Dashboard', access: 'View', category: 'observability' },
      { name: 'Organization', access: 'Edit', category: 'admin' },
      { name: 'User Management', access: 'Edit', category: 'admin' },
      { name: 'Clusters', access: 'Edit', category: 'admin' },
      { name: 'Known Issues', access: 'Edit', category: 'admin' },
    ],
    buttons: [
      { category: 'stack', items: ['Install Stack', 'Deploy Stack'] },
      { category: 'cicd', items: ['Create / Edit / Delete Template', 'Create Pipeline', 'Deploy Pipeline'] },
      { category: 'admin', items: ['Invite / Remove Member', 'Create / Delete Cluster', 'New Organization'] },
    ],
  },
  {
    role: 'devops',
    color: {
      bg: 'color-mix(in srgb, var(--color-primary) 7%, transparent)',
      text: 'var(--color-primary)',
      border: 'color-mix(in srgb, var(--color-primary) 22%, transparent)',
      accessEdit: 'bg-[color-mix(in_srgb,_var(--color-primary)_20%,_transparent)] text-[var(--color-primary)]',
      accessView: 'bg-[color-mix(in_srgb,_var(--color-primary)_8%,_transparent)] text-[var(--color-primary)]',
    },
    icon: Server,
    menus: [
      { name: 'Stack Template', access: 'View', category: 'stack' },
      { name: 'Stack List', access: 'Edit', category: 'stack' },
      { name: 'Stack Install', access: 'Edit', category: 'stack' },
      { name: 'Stack History', access: 'View', category: 'stack' },
      { name: 'CI/CD Template', access: 'View', category: 'cicd' },
      { name: 'CI/CD List', access: 'Edit', category: 'cicd' },
      { name: 'CI/CD History', access: 'View', category: 'cicd' },
      { name: 'Monitoring', access: 'View', category: 'observability' },
      { name: 'Alert Rules', access: 'View', category: 'observability' },
      { name: 'Security Dashboard', access: 'View', category: 'observability' },
    ],
    buttons: [
      { category: 'stack', items: ['Install Stack', 'Deploy Stack'] },
      { category: 'cicd', items: ['Create Pipeline', 'Deploy Pipeline'] },
    ],
  },
  {
    role: 'developer',
    color: {
      bg: 'color-mix(in srgb, var(--color-success) 7%, transparent)',
      text: 'var(--color-success)',
      border: 'color-mix(in srgb, var(--color-success) 22%, transparent)',
      accessEdit: 'bg-[color-mix(in_srgb,_var(--color-success)_20%,_transparent)] text-[var(--color-success)]',
      accessView: 'bg-[color-mix(in_srgb,_var(--color-success)_8%,_transparent)] text-[var(--color-success)]',
    },
    icon: GitBranch,
    menus: [
      { name: 'Developer Deploy', access: 'Edit', category: 'cicd' },
      { name: 'CI/CD List', access: 'View', category: 'cicd' },
      { name: 'CI/CD History', access: 'View', category: 'cicd' },
      { name: 'Monitoring', access: 'View', category: 'observability' },
      { name: 'Alert History', access: 'View', category: 'observability' },
      // 개발자도 보안 대시보드를 본다 — 앱 탭만이다(설치 OSS 는 admin · devops).
      { name: 'Security Dashboard', access: 'View', category: 'observability' },
    ],
    buttons: [
      { category: 'cicd', items: ['Developer Self-Service Deploy'] },
    ],
  },
]

const STATUS_BADGE: Record<MemberStatus, { className: string; label: string }> = {
  active: { className: 'bg-[color-mix(in_srgb,_var(--color-success)_15%,_transparent)] text-[var(--color-success)]', label: 'Active' },
  pending: { className: 'bg-[color-mix(in_srgb,_var(--color-warning)_15%,_transparent)] text-[var(--color-warning)]', label: 'Pending' },
  inactive: { className: 'bg-[color-mix(in_srgb,_var(--color-text-muted)_15%,_transparent)] text-[var(--color-text-muted)]', label: 'Inactive' },
}

function getMemberStatusLabel(t: TFunction, status: MemberStatus) {
  if (status === 'active') return t('userManagementPage.status.active', 'Active')
  if (status === 'pending') return t('userManagementPage.status.pending', 'Pending')
  return t('userManagementPage.status.inactive', 'Inactive')
}

const ROLE_BADGE: Record<MemberRole, { className: string }> = {
  admin: { className: 'bg-[color-mix(in_srgb,_var(--color-error)_15%,_transparent)] text-[var(--color-error)]' },
  devops: { className: 'bg-[color-mix(in_srgb,_var(--color-primary)_15%,_transparent)] text-[var(--color-primary)]' },
  developer: { className: 'bg-[color-mix(in_srgb,_var(--color-success)_15%,_transparent)] text-[var(--color-success)]' },
}

const inviteUserSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.string().min(1, 'Email is required').email('Invalid email format'),
  role: z.enum(['admin', 'devops', 'developer']),
})

type InviteUserFormData = z.infer<typeof inviteUserSchema>

const editUserSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.string().min(1, 'Email is required').email('Invalid email format'),
  role: z.enum(['admin', 'devops', 'developer']),
})

type EditUserFormData = z.infer<typeof editUserSchema>

const INVITE_USER_DEFAULTS: InviteUserFormData = {
  name: '',
  email: '',
  role: 'developer',
}


const EXPIRY_OPTIONS = [
  { value: 1, label: '1 day' },
  { value: 3, label: '3 days' },
  { value: 7, label: '7 days' },
  { value: 30, label: '30 days' },
]

export function UserManagementPage() {
  const { t, i18n } = useTranslation()
  const locale = resolveLocale(i18n.resolvedLanguage || i18n.language)
  const { data: orgData } = useOrganization()
  const ORG_ID = orgData?.id ?? ''
  const { data: membersData, isLoading } = useMembers(ORG_ID)
  const users = membersData?.items ?? []
  const inviteMember = useInviteMember(ORG_ID)
  const updateUserRole = useUpdateUserRole(ORG_ID)
  const updateMember = useUpdateMember(ORG_ID)
  const deactivateUser = useDeactivateUser(ORG_ID)
  const createInviteLink = useCreateInviteLink(ORG_ID)
  const { data: inviteLinksData } = useInviteLinks(ORG_ID)
  const revokeInviteLink = useRevokeInviteLink(ORG_ID)

  const inviteLinks: InviteLink[] = inviteLinksData?.items ?? []

  const [activeMainTab, setActiveMainTab] = useState<'roles' | 'users'>('users')
  const [activeRoleTab, setActiveRoleTab] = useState<ActiveRoleTab>('all')
  const [inviteModal, setInviteModal] = useState(false)
  const [editUserModal, setEditUserModal] = useState(false)
  const [editingUserId, setEditingUserId] = useState<string | null>(null)
  const [inviteLinkModal, setInviteLinkModal] = useState(false)
  const [inviteLinkRole, setInviteLinkRole] = useState<MemberRole>('developer')
  const [inviteLinkExpiry, setInviteLinkExpiry] = useState(7)
  const [inviteLinkError, setInviteLinkError] = useState<string | null>(null)
  const [revokeToken, setRevokeToken] = useState<string | null>(null)
  const [menuAccessOverrides, setMenuAccessOverrides] = useState<
    Partial<Record<MemberRole, Record<string, 'View' | 'Edit'>>>
  >({})
  const [permissionSaved, setPermissionSaved] = useState(false)

  const hasRoleChanges = Object.values(menuAccessOverrides).some(
    (r) => Object.keys(r ?? {}).length > 0
  )

  useEffect(() => {
    const stored = localStorage.getItem('nullus-role-permission-overrides')
    if (stored) {
      try {
        setMenuAccessOverrides(JSON.parse(stored))
      } catch {
        // Ignore parse errors
      }
    }
  }, [])

  const getMenuAccess = (role: MemberRole, menuName: string, defaultAccess: 'View' | 'Edit'): 'View' | 'Edit' =>
    menuAccessOverrides[role]?.[menuName] ?? defaultAccess

  const toggleMenuAccess = (role: MemberRole, menuName: string, currentAccess: 'View' | 'Edit') => {
    setMenuAccessOverrides((prev) => ({
      ...prev,
      [role]: {
        ...prev[role],
        [menuName]: currentAccess === 'Edit' ? 'View' : 'Edit',
      },
    }))
  }

  const handleSaveRoleChanges = () => {
    if (Object.keys(menuAccessOverrides).length > 0) {
      localStorage.setItem('nullus-role-permission-overrides', JSON.stringify(menuAccessOverrides))
    }
    setPermissionSaved(true)
    setTimeout(() => setPermissionSaved(false), 3000)
  }
  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isValid, isSubmitting },
  } = useForm<InviteUserFormData>({
    resolver: zodResolver(inviteUserSchema),
    defaultValues: INVITE_USER_DEFAULTS,
    mode: 'onChange',
  })
  const {
    register: registerEdit,
    control: controlEdit,
    handleSubmit: handleEditSubmit,
    reset: resetEdit,
    formState: { errors: editErrors, isValid: isEditValid, isSubmitting: isEditSubmitting },
  } = useForm<EditUserFormData>({
    resolver: zodResolver(editUserSchema),
    defaultValues: { name: '', email: '', role: 'developer' },
    mode: 'onChange',
  })
  const [search, setSearch] = useState('')

  const watchedEmail = watch('email')
  const [debouncedEmail, setDebouncedEmail] = useState('')
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedEmail(watchedEmail), 300)
    return () => clearTimeout(timer)
  }, [watchedEmail])
  const { data: searchResult, isFetching: isSearching } = useSearchUser(debouncedEmail)
  const existingUser = searchResult?.found ? searchResult.user : null

  useEffect(() => {
    if (existingUser) {
      setValue('name', existingUser.name, { shouldValidate: true })
    }
  }, [existingUser, setValue])
  const [deactivateUserId, setDeactivateUserId] = useState<string | null>(null)
  const [roleOverrides, setRoleOverrides] = useState<Record<string, MemberRole>>({})

  const filteredUsers = users.filter((user) => {
    const query = search.trim().toLowerCase()
    const matchesSearch = !query || user.name.toLowerCase().includes(query) || user.email.toLowerCase().includes(query)
    const matchesRole = activeRoleTab === 'all' || user.role === activeRoleTab
    return matchesSearch && matchesRole
  })

  const handleInvite = (data: InviteUserFormData) => {
    inviteMember.mutate({ name: data.name, email: data.email, role: data.role }, {
      onSuccess: () => {
        setInviteModal(false)
        reset(INVITE_USER_DEFAULTS)
        setDebouncedEmail('')
      },
    })
  }

  const handleRoleChange = (memberId: string, role: MemberRole) => {
    setRoleOverrides((prev) => ({ ...prev, [memberId]: role }))
    updateUserRole.mutate({ memberId, role })
  }

  const handleDeactivate = () => {
    if (!deactivateUserId) return
    deactivateUser.mutate(deactivateUserId, {
      onSuccess: () => {
        setDeactivateUserId(null)
      },
    })
  }

  const handleOpenEditUser = (memberId: string) => {
    const user = users.find((item) => item.id === memberId)
    if (!user) {
      return
    }
    setEditingUserId(memberId)
    resetEdit({
      name: user.name,
      email: user.email,
      role: user.role,
    })
    setEditUserModal(true)
  }

  const handleEditUser = (data: EditUserFormData) => {
    if (!editingUserId) {
      return
    }
    updateMember.mutate(
      {
        memberId: editingUserId,
        data: {
          name: data.name,
          email: data.email,
          role: data.role,
        },
      },
      {
        onSuccess: () => {
          setEditUserModal(false)
          setEditingUserId(null)
          resetEdit({ name: '', email: '', role: 'developer' })
        },
      }
    )
  }

  const handleGenerateLink = () => {
    setInviteLinkError(null)
    createInviteLink.mutate(
      { role: inviteLinkRole, expiresInDays: inviteLinkExpiry },
      {
        onSuccess: async (data) => {
          // 서버의 초대 엔드포인트는 아직 자리막음이라 빈 토큰으로 응답한다. 복사할 링크가 없다.
          if (!data.url && !data.token) {
            setInviteLinkError(
              t('userManagementPage.errors.inviteLinkUnavailable', "Invite links aren't available on this server yet."),
            )
            return
          }
          const inviteURL = data.url || `${window.location.origin}/invite/${data.token}`
          await navigator.clipboard.writeText(inviteURL)
          handleCloseInviteLinkModal()
        },
        // 실패하면 창을 닫지 않고 이유를 보인다. 복사할 링크가 없다.
        onError: (error) => {
          const detail = apiErrorMessage(error)
          const base = t('userManagementPage.errors.inviteLinkFailed', "Couldn't create the invite link.")
          setInviteLinkError(detail ? `${base} ${detail}` : base)
        },
      }
    )
  }

  const handleCloseInviteLinkModal = () => {
    setInviteLinkModal(false)
    setInviteLinkError(null)
    setInviteLinkRole('developer')
    setInviteLinkExpiry(7)
  }

  const handleRevokeInvite = () => {
    if (!revokeToken) return
    revokeInviteLink.mutate(revokeToken, {
      onSuccess: () => setRevokeToken(null),
    })
  }

  const isInviteExpired = (expiresAt: string) => new Date(expiresAt) < new Date()

  const columns: ColumnDef<(typeof filteredUsers)[number], unknown>[] = [
    {
      accessorKey: 'name',
      header: t('userManagementPage.table.name', 'Name'),
      cell: ({ row }) => <span className="font-semibold">{row.original.name}</span>,
    },
    {
      accessorKey: 'email',
      header: t('userManagementPage.table.email', 'Email'),
      cell: ({ row }) => <span className="text-[var(--color-text-secondary)]">{row.original.email}</span>,
    },
    {
      accessorKey: 'role',
      header: t('userManagementPage.table.role', 'Role'),
      cell: ({ row }) => {
        const selectedRole = roleOverrides[row.original.id] ?? row.original.role
        const role = ROLE_BADGE[selectedRole]
        return (
          <Select
            value={selectedRole}
            onChange={(event) => handleRoleChange(row.original.id, event.target.value as MemberRole)}
            className={cn('text-xs font-semibold [&_fieldset]:border-0', role.className)}
          >
            <option value="admin">Admin</option>
            <option value="devops">DevOps</option>
            <option value="developer">Developer</option>
          </Select>
        )
      },
    },
    {
      accessorKey: 'status',
      header: t('userManagementPage.table.status', 'Status'),
      cell: ({ row }) => {
        const st = STATUS_BADGE[row.original.status]
        return (
          <span className={cn('rounded-md px-[9px] py-[3px] text-xs font-semibold', st.className)}>
            {getMemberStatusLabel(t, row.original.status)}
          </span>
        )
      },
    },
    {
      id: 'actions',
      header: t('userManagementPage.table.actions', 'Actions'),
      enableSorting: false,
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <Button variant="danger" size="sm" type="button" onClick={() => setDeactivateUserId(row.original.id)}>
            {t('userManagementPage.actions.deactivate', 'Deactivate')}
          </Button>
          <Button variant="outline" size="sm" type="button" onClick={() => handleOpenEditUser(row.original.id)}>
            <Pencil {...iconProps('xs')} />
            {t('userManagementPage.actions.edit', 'Edit')}
          </Button>
        </div>
      ),
    },
  ]

  return (
    <div>
      <PageHeader
        breadcrumb={[{ label: t('sidebar.userManagement', 'User Management') }]}
        icon={<Users {...iconProps('sm')} />}
        tone="accent"
        title={t('sidebar.userManagement', 'User Management')}
        subtitle={t('userManagementPage.description', 'User list and role management')}
      />

      {/* Main tabs */}
      <Tabs
        className="mb-6"
        value={activeMainTab}
        onChange={setActiveMainTab}
        items={[
          { id: 'users' as const, label: 'Users' },
          { id: 'roles' as const, label: 'Role Permissions' },
        ]}
        trailing={
          <div className="flex items-center gap-3">
           {activeMainTab === 'roles' && (
             <>
               <Button
                 variant="primary"
                 size="sm"
                 type="button"
                 disabled={!hasRoleChanges}
                 onClick={handleSaveRoleChanges}
               >
                 Save Changes
               </Button>
               {permissionSaved && (
                 <span className="text-xs font-medium text-[var(--color-success)]">Changes saved</span>
               )}
             </>
           )}
           {activeMainTab === 'users' && (
             <div className="flex gap-2 pb-0">
              <Button
                variant="outline"
                size="sm"
                type="button"
                onClick={() => setInviteLinkModal(true)}
              >
                <Link2 {...iconProps('xs')} />
                {t('userManagementPage.actions.generateInviteLink', 'Generate Invite Link')}
              </Button>
              <Button
                variant="primary"
                size="sm"
                type="button"
                onClick={() => {
                  reset(INVITE_USER_DEFAULTS)
                  setInviteModal(true)
                }}
              >
                <Plus {...iconProps('xs')} />
                {t('userManagementPage.actions.inviteUser', 'Invite User')}
              </Button>
            </div>
          )}
          </div>
        }
      />

      {/* Role Permissions tab */}
      {activeMainTab === 'roles' && (
        <div className="grid grid-cols-3 gap-4">
          {ROLE_PERMISSIONS.map((perm) => {
            const Icon = perm.icon
            const menuCategories = (Object.keys(MENU_CATEGORY_LABEL) as MenuCategory[]).filter(
              (cat) => perm.menus.some((m) => m.category === cat)
            )
            return (
              <div
                key={perm.role}
                className="flex flex-col gap-3 rounded-[var(--card-radius)] border p-4"
                style={{ backgroundColor: perm.color.bg, borderColor: perm.color.border }}
              >
                <div className="flex items-center gap-2">
                  <Icon {...iconProps('xs')} style={{ color: perm.color.text }} />
                  <span className="text-sm font-bold capitalize" style={{ color: perm.color.text }}>
                    {perm.role}
                  </span>
                  <span className="ml-auto text-[11px] text-[var(--color-text-muted)]">
                    {users.filter((u) => u.role === perm.role).length} users
                  </span>
                </div>

                <div className="h-px bg-[color-mix(in_srgb,_var(--color-text-primary)_6%,_transparent)]" />

                <div className="flex flex-col gap-2">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[var(--color-text-muted)]">
                    {t('userManagementPage.permissions.menu', 'Menu')}
                  </span>
                  {menuCategories.map((cat) => (
                    <div key={cat} className="flex flex-col gap-1">
                      <span className="text-[10px] font-semibold uppercase tracking-[0.04em] text-[var(--color-text-muted)] opacity-60">
                        {MENU_CATEGORY_LABEL[cat]}
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {perm.menus.filter((m) => m.category === cat).map((menu) => {
                          const effectiveAccess = getMenuAccess(perm.role, menu.name, menu.access)
                          return (
                            <button
                              key={menu.name}
                              type="button"
                              title={`Toggle to ${effectiveAccess === 'Edit' ? 'View' : 'Edit'}`}
                              onClick={() => toggleMenuAccess(perm.role, menu.name, effectiveAccess)}
                              className={cn(
                                'flex cursor-pointer items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-medium transition-all duration-150 hover:opacity-80',
                                effectiveAccess === 'Edit'
                                  ? `${perm.color.accessEdit} border-transparent`
                                  : `${perm.color.accessView} border-dashed border-current opacity-70`
                              )}
                            >
                              {menu.name}
                              {/* 칩은 자기 글자색(메뉴 강조색)으로 틴트한다. 글자색을 면으로
                                  쓰면 라이트 테마에서 회색 덩어리가 된다. */}
                              <span className={cn('rounded px-[3px] py-px text-[9px] font-bold', effectiveAccess === 'Edit' ? 'bg-[color-mix(in_srgb,_currentColor_22%,_transparent)]' : 'bg-[color-mix(in_srgb,_currentColor_12%,_transparent)]')}>
                                {effectiveAccess}
                              </span>
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="h-px bg-[color-mix(in_srgb,_var(--color-text-primary)_6%,_transparent)]" />

                <div className="flex flex-col gap-2">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[var(--color-text-muted)]">
                    {t('userManagementPage.permissions.buttons', 'Buttons')}
                  </span>
                  {perm.buttons.length === 0 ? (
                    <span className="text-[11px] text-[var(--color-text-muted)]">—</span>
                  ) : (
                    perm.buttons.map((group) => (
                      <div key={group.category} className="flex flex-col gap-0.5">
                        <span className="text-[10px] font-semibold uppercase tracking-[0.04em] text-[var(--color-text-muted)] opacity-60">
                          {MENU_CATEGORY_LABEL[group.category]}
                        </span>
                        {group.items.map((btn) => (
                          <div key={btn} className="flex items-center gap-1.5">
                            <span className="h-1 w-1 shrink-0 rounded-full" style={{ backgroundColor: perm.color.text }} />
                            <span className="text-[12px] text-[var(--color-text-secondary)]">{btn}</span>
                          </div>
                        ))}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Users tab */}
      {activeMainTab === 'users' && (
        <div>
          <div className="mb-4 flex items-center justify-between gap-3">
            <Tabs
              value={activeRoleTab}
              onChange={setActiveRoleTab}
              items={(['all', 'admin', 'devops', 'developer'] as ActiveRoleTab[]).map((tab) => {
                const count = tab === 'all' ? users.length : users.filter((u) => u.role === tab).length
                const active = activeRoleTab === tab
                return {
                  id: tab,
                  label: <span className="capitalize">{tab === 'all' ? 'All' : tab}</span>,
                  badge: (
                    <span className={cn('rounded-full px-1.5 py-0.5 text-[11px] font-bold', active ? 'bg-[color-mix(in_srgb,_var(--color-primary)_20%,_transparent)] text-[var(--color-primary)]' : 'bg-[color-mix(in_srgb,_var(--color-text-primary)_6%,_transparent)] text-[var(--color-text-muted)]')}>
                      {count}
                    </span>
                  ),
                }
              })}
            />
            <SearchInput
              wrapperClassName="w-[220px]"
              placeholder={t('userManagementPage.searchPlaceholder', 'Search name/email...')}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          {isLoading ? (
            <div className="rounded-[var(--card-radius)] border border-[var(--color-border-default)] bg-[var(--color-surface-card)] px-4 py-8 text-center text-sm text-[var(--color-text-secondary)]">
              {t('userManagementPage.loadingUsers', 'Loading users...')}
            </div>
          ) : (
            <DataTable columns={columns} data={filteredUsers} getRowKey={(row) => row.id} emptyMessage={t('userManagementPage.emptyUsers', 'No users found.')} />
          )}

          {/* Pending Invites */}
          <div className="mt-6">
            <h3 className="mb-3 text-sm font-semibold text-[var(--color-text-primary)]">{t('userManagementPage.pendingInvites.title', 'Pending Invites')}</h3>
            <div className="overflow-hidden rounded-[var(--card-radius)] border border-[var(--color-border-default)] bg-[var(--color-surface-card)]">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className={cn(tableHeadRowClass, "border-b border-[var(--color-border-default)]")}>
                    <th className={cn(thClass, "text-xs tracking-wider text-[var(--color-text-muted)]")}>{t('userManagementPage.pendingInvites.table.role', 'Role')}</th>
                    <th className={cn(thClass, "text-xs tracking-wider text-[var(--color-text-muted)]")}>{t('userManagementPage.pendingInvites.table.expiresAt', 'Expires At')}</th>
                    <th className={cn(thClass, "text-xs tracking-wider text-[var(--color-text-muted)]")}>{t('userManagementPage.pendingInvites.table.status', 'Status')}</th>
                    <th className={cn(thClass, "text-xs tracking-wider text-[var(--color-text-muted)]")}>{t('userManagementPage.pendingInvites.table.actions', 'Actions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {inviteLinks.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-4 py-6 text-center text-[var(--color-text-muted)]">
                        {t('userManagementPage.pendingInvites.empty', 'No pending invites.')}
                      </td>
                    </tr>
                  ) : (
                    inviteLinks.map((invite) => {
                      const expired = isInviteExpired(invite.expiresAt)
                      return (
                        <tr key={invite.token} className="border-b border-[var(--color-border-default)] last:border-b-0">
                          <td className="px-4 py-2.5">
                            <Badge className={cn('rounded-md px-2.5 py-1 text-xs font-semibold capitalize', ROLE_BADGE[invite.role].className)}>
                              {invite.role}
                            </Badge>
                          </td>
                          <td className="px-4 py-2.5 text-[var(--color-text-secondary)]">
                            {formatDateTime(invite.expiresAt, locale)}
                          </td>
                          <td className="px-4 py-2.5">
                            {expired ? (
                              <span className="rounded-md px-2.5 py-1 text-xs font-semibold bg-[color-mix(in_srgb,_var(--color-text-muted)_15%,_transparent)] text-[var(--color-text-muted)]">{t('userManagementPage.pendingInvites.expired', 'Expired')}</span>
                            ) : (
                              <span className="rounded-md px-2.5 py-1 text-xs font-semibold bg-[color-mix(in_srgb,_var(--color-success)_15%,_transparent)] text-[var(--color-success)]">{t('userManagementPage.pendingInvites.active', 'Active')}</span>
                            )}
                          </td>
                          <td className="px-4 py-2.5">
                            <Button
                              variant="danger"
                              size="sm"
                              type="button"
                              disabled={expired}
                              onClick={() => setRevokeToken(invite.token)}
                            >
                              <Trash2 {...iconProps('xs')} />
                              {t('userManagementPage.actions.revoke', 'Revoke')}
                            </Button>
                          </td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Invite modal */}
      <Modal
        open={inviteModal}
        onClose={() => {
          setInviteModal(false)
          reset(INVITE_USER_DEFAULTS)
          setDebouncedEmail('')
        }}
        title={existingUser ? t('userManagementPage.modal.addExistingMember', 'Add Existing Member') : t('userManagementPage.modal.inviteUser', 'Invite User')}
        footer={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setInviteModal(false)
                reset(INVITE_USER_DEFAULTS)
              }}
            >
              {t('common.cancel', 'Cancel')}
            </Button>
            <Button
              variant="primary"
              size="sm"
              loading={inviteMember.isPending || isSubmitting}
              onClick={handleSubmit(handleInvite)}
              disabled={!isValid || isSubmitting}
              type="button"
            >
              {existingUser
                ? <><UserPlus {...iconProps('xs')} /> {t('userManagementPage.actions.addMember', 'Add Member')}</>
                : <><Mail {...iconProps('xs')} /> {t('userManagementPage.actions.sendInvite', 'Send Invite')}</>}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3.5">
          <div className="relative">
            <Input
              label={t('userManagementPage.form.email', 'Email')}
              type="email"
              placeholder="user@example.com"
              {...register('email')}
            />
            {isSearching && (
              <LoaderCircle {...iconProps('sm')} className="absolute right-3 top-[34px] animate-spin text-[var(--color-text-secondary)]" />
            )}
          </div>
          {errors.email && <span className="text-xs text-[var(--color-error)]">{errors.email.message}</span>}
          {existingUser && (
            <div className="rounded-lg border border-[color-mix(in_srgb,_var(--color-success)_30%,_transparent)] bg-[color-mix(in_srgb,_var(--color-success)_8%,_transparent)] px-3 py-2 text-[13px] text-[var(--color-success)]">
              ✓ {t('userManagementPage.form.existingUser', 'Existing user')}: {existingUser.name} ({existingUser.email})
            </div>
          )}
          {!existingUser && debouncedEmail.includes('@') && debouncedEmail.length > 3 && !isSearching && (
            <span className="text-xs text-[var(--color-text-secondary)]">{t('userManagementPage.form.inviteAsNew', 'Will invite as a new user')}</span>
          )}
          {!existingUser && (
            <>
              <Input
                label={t('userManagementPage.form.name', 'Name')}
                placeholder="User name"
                {...register('name')}
              />
              {errors.name && <span className="text-xs text-[var(--color-error)]">{errors.name.message}</span>}
            </>
          )}
          {/* register() 로는 못 쓴다 — Select 의 값은 React 상태라 reset()/setValue() 가 안 닿는다. */}
          <Controller
            name="role"
            control={control}
            render={({ field }) => (
              <Select label={t('userManagementPage.form.role', 'Role')} {...field}>
                <option value="developer">Developer</option>
                <option value="devops">DevOps</option>
                <option value="admin">Admin</option>
              </Select>
            )}
          />
          {errors.role && <span className="text-xs text-[var(--color-error)]">{errors.role.message}</span>}
        </div>
      </Modal>

      <ConfirmDialog
        open={deactivateUserId !== null}
        onClose={() => setDeactivateUserId(null)}
        onConfirm={handleDeactivate}
        title={t('userManagementPage.confirm.deactivateTitle', 'Deactivate User')}
        description={t('userManagementPage.confirm.deactivateDescription', 'Deactivating this user will restrict login and deployment actions. Continue?')}
        confirmLabel={t('userManagementPage.actions.deactivate', 'Deactivate')}
        loading={deactivateUser.isPending}
      />

      <Modal
        open={inviteLinkModal}
        onClose={handleCloseInviteLinkModal}
        title={t('userManagementPage.modal.generateInviteLink', 'Generate Invite Link')}
        footer={
          <>
            <Button variant="outline" size="sm" onClick={handleCloseInviteLinkModal}>
              {t('common.cancel', 'Cancel')}
            </Button>
            <Button
              variant="primary"
              size="sm"
              type="button"
              loading={createInviteLink.isPending}
              onClick={handleGenerateLink}
            >
              <Link2 {...iconProps('xs')} />
              {t('userManagementPage.actions.generate', 'Generate')}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3.5">
          <Select
            label={t('userManagementPage.form.role', 'Role')}
            value={inviteLinkRole}
            onChange={(e) => setInviteLinkRole(e.target.value as MemberRole)}
          >
            <option value="developer">Developer</option>
            <option value="devops">DevOps</option>
            <option value="admin">Admin</option>
          </Select>
          <Select
            label={t('userManagementPage.form.expiryPeriod', 'Expiry Period')}
            value={inviteLinkExpiry}
            onChange={(e) => setInviteLinkExpiry(Number(e.target.value))}
          >
            {EXPIRY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </Select>
          {inviteLinkError && (
            <p role="alert" className="m-0 text-xs text-[var(--color-error)]">
              {inviteLinkError}
            </p>
          )}
        </div>
      </Modal>

      <Modal
        open={editUserModal}
        onClose={() => {
          setEditUserModal(false)
          setEditingUserId(null)
          resetEdit({ name: '', email: '', role: 'developer' })
        }}
        title={t('userManagementPage.modal.editUser', 'Edit User')}
        footer={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setEditUserModal(false)
                setEditingUserId(null)
                resetEdit({ name: '', email: '', role: 'developer' })
              }}
              type="button"
            >
              {t('common.cancel', 'Cancel')}
            </Button>
            <Button
              variant="primary"
              size="sm"
              type="button"
              loading={updateMember.isPending || isEditSubmitting}
              onClick={handleEditSubmit(handleEditUser)}
              disabled={!isEditValid || isEditSubmitting}
            >
              {t('common.save', 'Save')}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3.5">
          <Input label={t('userManagementPage.form.name', 'Name')} placeholder="User name" {...registerEdit('name')} />
          {editErrors.name && <span className="text-xs text-[var(--color-error)]">{editErrors.name.message}</span>}
          <Input label={t('userManagementPage.form.email', 'Email')} type="email" placeholder="user@example.com" {...registerEdit('email')} />
          {editErrors.email && <span className="text-xs text-[var(--color-error)]">{editErrors.email.message}</span>}
          <Controller
            name="role"
            control={controlEdit}
            render={({ field }) => (
              <Select label={t('userManagementPage.form.role', 'Role')} {...field}>
                <option value="developer">Developer</option>
                <option value="devops">DevOps</option>
                <option value="admin">Admin</option>
              </Select>
            )}
          />
          {editErrors.role && <span className="text-xs text-[var(--color-error)]">{editErrors.role.message}</span>}
        </div>
      </Modal>

      <ConfirmDialog
        open={revokeToken !== null}
        onClose={() => setRevokeToken(null)}
        onConfirm={handleRevokeInvite}
        title={t('userManagementPage.confirm.revokeTitle', 'Revoke Invite Link')}
        description={t('userManagementPage.confirm.revokeDescription', 'Revoking this invite link will make it unusable. Continue?')}
        confirmLabel={t('userManagementPage.actions.revoke', 'Revoke')}
        loading={revokeInviteLink.isPending}
      />
    </div>
  )
}
