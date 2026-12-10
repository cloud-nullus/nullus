import { useState, useEffect, useRef } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../../stores/auth-store'
import { roleLandingPath } from '../role-landing'
import { isOidcMode, getProviderConfig } from '../../../lib/oidc-providers'
import { safeReturnPath, signinArgs } from '../../../lib/oidc-return-path'
import { NullusMark } from '../../../components/brand/nullus-mark'
import { loginWithPassword } from '../api/auth-api'
import type { User } from '../../../types'

const loginSchema = z.object({
  email: z.string().min(1, 'Email is required').email('Invalid email format'),
  password: z.string().min(1, 'Password is required').min(6, 'Password must be at least 6 characters'),
})

type LoginFormData = z.infer<typeof loginSchema>

// Must match the single local seed organization used by mock auth.
const ORG_ID = '11111111-1111-1111-1111-111111111111'

// 개발 서버(vite dev — 로컬 · e2e · 문서 캡처)에서만 쓰는 시험 계정이다. 비밀번호를 브라우저에서
// 대조하므로 운영 번들에 실리면 안 된다 — LoginPage 가 import.meta.env.DEV 일 때만 이 폼을
// 그리고, 운영 빌드에서는 그 분기와 함께 이 표가 번들에서 빠진다.
const TEST_ACCOUNTS: Record<string, { password: string; user: User }> = {
  'admin@nullus.dev': {
    password: 'admin123',
    user: { id: '1', name: 'Admin User', email: 'admin@nullus.dev', role: 'admin', orgId: ORG_ID },
  },
  'devops@nullus.dev': {
    password: 'devops123',
    user: { id: '2', name: 'DevOps Engineer', email: 'devops@nullus.dev', role: 'devops', orgId: ORG_ID },
  },
  'developer@nullus.dev': {
    password: 'developer123',
    user: { id: '3', name: 'Developer', email: 'developer@nullus.dev', role: 'developer', orgId: ORG_ID },
  },
}


import { useAuth } from 'react-oidc-context'
import { TextInput } from '../../../components/ui/text-input'

function OidcLoginContent() {
  const auth = useAuth()
  const providerLabel = getProviderConfig().type === 'authentik' ? 'Authentik' : 'Keycloak'
  const triedRef = useRef(false)
  // ProtectedRoute 가 넘긴, 로그인 전에 열려던 화면. IdP 를 다녀온 뒤 그리로 돌아간다(oidc-return-path).
  const location = useLocation()
  const returnTo = safeReturnPath((location.state as { from?: unknown } | null)?.from)

  // IdP 가 깨졌을 때가 비밀번호 경로가 필요한 순간이다. 사용자가 전환 버튼을
  // 찾아내야만 들어갈 수 있다면 break-glass 라고 할 수 없으므로, 오류가 나면
  // 곧바로 입력을 내준다.
  const [showPassword, setShowPassword] = useState(false)
  const usePassword = showPassword || Boolean(auth.error)

  // Seamless SSO: 로그인 안 됐으면 자동으로 IdP 로 redirect (버튼 클릭 불필요).
  // 비밀번호 경로로 전환했으면 멈춘다 — 뒤에서 튕겨 나가면 폼을 쓸 수 없다.
  useEffect(() => {
    if (
      !usePassword &&
      !auth.isLoading &&
      !auth.isAuthenticated &&
      !auth.activeNavigator &&
      !auth.error &&
      !triedRef.current
    ) {
      triedRef.current = true
      void auth.signinRedirect(signinArgs(returnTo))
    }
  }, [usePassword, auth.isLoading, auth.isAuthenticated, auth.activeNavigator, auth.error, returnTo])

  return (
    <>
      <p className="mb-4 text-center text-[13px] text-[var(--color-text-secondary)]">
        {auth.error
          ? `${providerLabel} 로그인 중 오류가 발생했습니다. 비밀번호로 로그인할 수 있습니다.`
          : usePassword
            ? 'Sign in with your Nullus account.'
            : `${providerLabel}(으)로 이동 중입니다…`}
      </p>
      {auth.error && (
        <div className="mb-4 rounded-lg border border-[color-mix(in_srgb,_var(--color-error)_30%,_transparent)] bg-[color-mix(in_srgb,_var(--color-error)_10%,_transparent)] px-3 py-2.5 text-[13px] text-[var(--color-error)]">
          {auth.error.message}
        </div>
      )}

      <button
        type="button"
        onClick={() => {
          triedRef.current = true
          void auth.signinRedirect(signinArgs(returnTo))
        }}
        className="w-full rounded-[10px] border-none bg-[var(--color-primary)] p-3 text-sm font-bold text-[var(--color-on-primary)]"
      >
        Sign in with {providerLabel}
      </button>

      {usePassword ? (
        <>
          <div className="my-5 flex items-center gap-3 text-[11px] uppercase tracking-wide text-[var(--color-text-muted)]">
            <span className="h-px flex-1 bg-[var(--color-border-default)]" />
            or
            <span className="h-px flex-1 bg-[var(--color-border-default)]" />
          </div>
          <PasswordLoginForm />
        </>
      ) : (
        <button
          type="button"
          onClick={() => setShowPassword(true)}
          className="mt-3 w-full rounded-[10px] border border-[var(--color-border-default)] bg-transparent p-3 text-sm font-medium text-[var(--color-text-secondary)]"
        >
          Sign in with a password
        </button>
      )}
    </>
  )
}

/**
 * ID/PW 로그인 폼. 서버(POST /auth/login)가 자격을 검증하고 세션 토큰을 준다.
 *
 * mock 모드의 MockLoginContent 와 달리 브라우저에서 비밀번호를 대조하지 않는다.
 */
function PasswordLoginForm() {
  const navigate = useNavigate()
  const login = useAuthStore((s) => s.login)
  const [error, setError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  })

  const onSubmit = async (data: LoginFormData) => {
    setError(null)
    try {
      const { token, user } = await loginWithPassword(data.email, data.password)
      login(user, token)
      navigate(roleLandingPath(user.role))
    } catch (err) {
      // 서버가 이미 "없는 계정" 과 "틀린 비밀번호" 를 구분하지 않는다.
      setError(err instanceof Error ? err.message : 'Invalid email or password.')
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <label htmlFor="password-email" className="text-xs font-medium text-[var(--color-text-secondary)]">
          Email
        </label>
        <TextInput id="password-email" type="email" {...register('email')} placeholder="you@example.com" />
        {errors.email && <span className="text-xs text-[var(--color-error)]">{errors.email.message}</span>}
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="password-password" className="text-xs font-medium text-[var(--color-text-secondary)]">
          Password
        </label>
        <TextInput id="password-password" type="password" {...register('password')} placeholder="••••••••" />
        {errors.password && <span className="text-xs text-[var(--color-error)]">{errors.password.message}</span>}
      </div>

      {error && (
        <div className="rounded-lg border border-[color-mix(in_srgb,_var(--color-error)_30%,_transparent)] bg-[color-mix(in_srgb,_var(--color-error)_10%,_transparent)] px-3 py-2.5 text-[13px] text-[var(--color-error)]">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={isSubmitting}
        className="mt-1 rounded-[10px] border-none bg-[var(--color-primary)] p-3 text-sm font-bold text-[var(--color-on-primary)] disabled:cursor-not-allowed disabled:opacity-60"
      >
        Sign in
      </button>
    </form>
  )
}

function MockLoginContent() {
  const navigate = useNavigate()
  const login = useAuthStore((s) => s.login)
  const [error, setError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isValid, isSubmitting },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
    mode: 'onChange',
  })

  const onSubmit = (data: LoginFormData) => {
    setError(null)

    const account = TEST_ACCOUNTS[data.email]
    if (!account || account.password !== data.password) {
      setError('Invalid email or password.')
      return
    }

    login(account.user)
    navigate(roleLandingPath(account.user.role))
  }

  return (
    <>
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <label htmlFor="email" className="text-xs font-medium text-[var(--color-text-secondary)]">
            Email
          </label>
          <TextInput
            id="email"
            type="email"
            {...register('email')}
            placeholder="you@nullus.dev"
          />
          {errors.email && <span className="text-xs text-[var(--color-error)]">{errors.email.message}</span>}
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="password" className="text-xs font-medium text-[var(--color-text-secondary)]">
            Password
          </label>
          <TextInput
            id="password"
            type="password"
            {...register('password')}
            placeholder="••••••••"
          />
          {errors.password && <span className="text-xs text-[var(--color-error)]">{errors.password.message}</span>}
        </div>

        {error && (
          <div className="rounded-lg border border-[color-mix(in_srgb,_var(--color-error)_30%,_transparent)] bg-[color-mix(in_srgb,_var(--color-error)_10%,_transparent)] px-3 py-2.5 text-[13px] text-[var(--color-error)]">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={!isValid || isSubmitting}
          className="mt-1 rounded-[10px] border-none bg-[var(--color-primary)] p-3 text-sm font-bold text-[var(--color-on-primary)] disabled:cursor-not-allowed disabled:opacity-60"
        >
          Sign in
        </button>
      </form>

      <div className="mt-6 rounded-lg border border-[color-mix(in_srgb,_var(--color-primary)_20%,_transparent)] bg-[color-mix(in_srgb,_var(--color-primary)_6%,_transparent)] p-[14px] text-xs leading-[1.6] text-[var(--color-text-secondary)]">
        <div className="mb-1.5 font-semibold text-[var(--color-primary)]">Test Accounts</div>
        <div>admin@nullus.dev / admin123</div>
        <div>devops@nullus.dev / devops123</div>
        <div>developer@nullus.dev / developer123</div>
      </div>
    </>
  )
}

export function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--color-surface-base)] p-6">
      <div className="w-full max-w-[400px] rounded-2xl border border-[var(--color-border-default)] bg-[var(--color-surface-card)] p-10">
        <div className="mb-8 text-center">
          <NullusMark size={52} decorative className="mx-auto mb-[14px] block" />
          <h1 className="m-0 text-[22px] font-extrabold text-[var(--color-text-primary)]">
            Nullus Platform
          </h1>
          <p className="mb-0 mt-1.5 text-[13px] text-[var(--color-text-secondary)]">
            Sign in to your account
          </p>
        </div>

        {isOidcMode ? (
          <OidcLoginContent />
        ) : import.meta.env.DEV ? (
          <MockLoginContent />
        ) : (
          <PasswordLoginForm />
        )}
      </div>
    </div>
  )
}
