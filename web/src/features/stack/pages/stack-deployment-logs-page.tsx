import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ArrowLeft, Clock, Terminal } from 'lucide-react'
import { iconProps } from '../../../components/ui/icon'
import { StatusIcon } from '../../../components/ui/status-icon'
import { Breadcrumb } from '../../../components/shared/breadcrumb'
import { Button } from '../../../components/ui/button'
import { cn } from '../../../lib/utils'
import { useStacks, useStackRetryHistory } from '../api/stack-api'
import type { Stack } from '../api/stack-api'
import { RetryStackButton } from '../components/retry-stack-button'
import type { StackStatus as RetryStackStatus } from '../utils/retry-policy'
import { getStatusStyle } from '../utils/status-style'
import { PageHeader } from '../../../components/layout/page-header'

type StageStatus = 'done' | 'failed' | 'pending'

interface Stage {
  label: string
  status: StageStatus
}

// F8-UIUX-RealTimeline — derive a compact 5-stage timeline for the
// real-data view. Backend does not stream per-stage events yet, so the
// currentIdx is derived from the single stack.status value.
interface RealStageDerivation {
  stages: Stage[]
  terminal: 'completed' | 'failed' | 'rolled_back' | 'cancelled' | null
}

function deriveRealStages(status: string, stageLabels: string[]): RealStageDerivation {
  const [queued, provisioning, deploying, validating, completed] = stageLabels
  const markTo = (idx: number, failAt?: number): Stage[] => {
    return [queued, provisioning, deploying, validating, completed].map((label, i) => {
      if (failAt !== undefined && i === failAt) return { label, status: 'failed' as StageStatus }
      if (i < idx) return { label, status: 'done' as StageStatus }
      if (i === idx) return { label, status: 'done' as StageStatus }
      return { label, status: 'pending' as StageStatus }
    })
  }
  switch (status) {
    case 'pending':      return { stages: markTo(0), terminal: null }
    case 'validating':   return { stages: markTo(1), terminal: null }
    case 'installing':
    case 'configuring':  return { stages: markTo(2), terminal: null }
    case 'health_check':
    case 'running':      return { stages: markTo(3), terminal: null }
    case 'completed':    return { stages: markTo(4), terminal: 'completed' }
    case 'failed':       return { stages: markTo(-1, 2), terminal: 'failed' }
    case 'rolling_back': return { stages: markTo(2), terminal: null }
    case 'rolled_back':  return { stages: markTo(-1, 2), terminal: 'rolled_back' }
    case 'cancelled':    return { stages: markTo(-1, 2), terminal: 'cancelled' }
    default:             return { stages: markTo(0), terminal: null }
  }
}

// 실제 스택의 배포 화면이다. 예전에는 화면 코드에 박힌 예시 배포 세 건(가짜 로그 · 사용자)이
// 같은 경로로 그려졌는데, 실제 데이터처럼 보이는 목업이라 걷어냈다.
export function StackDeploymentLogsPage() {
  const { deploymentId } = useParams<{ deploymentId: string }>()
  const navigate = useNavigate()
  const { data: stacksData, isLoading } = useStacks()
  const stack = useMemo<Stack | undefined>(
    () => (deploymentId ? stacksData?.items?.find((s) => s.id === deploymentId) : undefined),
    [stacksData, deploymentId],
  )

  if (stack) {
    return (
      <RealStackView
        stack={stack}
        onBack={() => navigate('/stack/list')}
        onRetried={() => navigate('/stack/list')}
      />
    )
  }

  return (
    <div>
      <PageHeader
        breadcrumb={[{ label: 'Stack List', path: '/stack/list' }, { label: 'Deployment Logs' }]}
        icon={<Terminal {...iconProps('sm')} />}
        tone="success"
        title="Deployment Logs"
        actions={
          <Button variant="outline" size="md" type="button" onClick={() => navigate('/stack/list')}>
            <ArrowLeft {...iconProps('sm')} />
            Back to Stack List
          </Button>
        }
      />
      <p className={cn('text-[13px]', isLoading ? 'text-[var(--color-text-secondary)]' : 'text-[var(--color-error)]')}>
        {isLoading ? 'Loading…' : <>Deployment not found: {deploymentId}</>}
      </p>
    </div>
  )
}

// F8-UIUX-RetryAuditSurface-Frontend — compact retry-history table rendered
// under the log viewer. Hidden when the audit reader returns
// no retry events for the stack. Initial view is capped at 3 rows; rest
// reveals via an expand toggle. Inline to keep the page module self-
// contained — this panel is only relevant to deployment logs.
function RetryHistoryPanel({ stackId }: { stackId: string }) {
  const { t } = useTranslation()
  const { data } = useStackRetryHistory(stackId)
  const [expanded, setExpanded] = useState(false)
  const items = data?.items ?? []
  if (items.length === 0) return null
  const visible = expanded ? items : items.slice(0, 3)
  const remaining = items.length - 3
  return (
    <section
      className="mt-4 rounded border border-[var(--color-border-default)] bg-[color-mix(in_srgb,_var(--color-text-primary)_2%,_transparent)] p-3"
      data-testid="retry-history-panel"
    >
      <h3 className="mb-2 text-sm font-medium text-[var(--color-text-primary)]">
        {t('stackDeployment.retryHistory.title', '재배포 기록')}
      </h3>
      <table className="w-full text-[11px]">
        <thead>
          <tr className="text-left text-[var(--color-text-secondary)]">
            <th className="py-1 font-medium">
              {t('stackDeployment.retryHistory.timestamp', '시각')}
            </th>
            <th className="py-1 font-medium">
              {t('stackDeployment.retryHistory.verdict', '결과')}
            </th>
            <th className="py-1 font-medium">
              {t('stackDeployment.retryHistory.issues', '이슈')}
            </th>
          </tr>
        </thead>
        <tbody>
          {visible.map((e) => (
            <tr key={e.id} className="border-t border-[var(--color-border-default)]">
              <td className="py-1">{new Date(e.timestamp).toLocaleString()}</td>
              <td className="py-1">{e.verdict ?? '-'}</td>
              <td className="py-1">{e.issueCodes?.join(', ') ?? '-'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {remaining > 0 && (
        <button
          type="button"
          className="mt-2 text-[11px] text-[var(--color-primary)]"
          onClick={() => setExpanded((v) => !v)}
          data-testid="retry-history-toggle"
        >
          {expanded
            ? t('stackDeployment.retryHistory.collapse', '접기')
            : t('stackDeployment.retryHistory.expand', `더 보기 (+${remaining})`)}
        </button>
      )}
    </section>
  )
}

interface RealStackViewProps {
  stack: Stack
  onBack: () => void
  onRetried: () => void
}

function RealStackView({ stack, onBack, onRetried }: RealStackViewProps) {
  const isFailed = stack.status === 'failed' || stack.status === 'rolled_back'
  const style = getStatusStyle(stack.status)
  // Memoise the derived timeline so switching tabs / re-renders don't
  // rebuild the stage array unnecessarily.
  const { stages: realStages, terminal } = useMemo(() => {
    const labels = [
      'Queued',
      'Provisioning',
      'Deploying',
      'Validating',
      'Completed',
    ]
    return deriveRealStages(stack.status, labels)
  }, [stack.status])
  return (
    <div>
      <Breadcrumb items={[{ label: 'Stack List', path: '/stack/list' }, { label: 'Deployment Logs' }]} />

      <div className="mb-5 flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-[var(--icon-size)] w-[var(--icon-size)] items-center justify-center rounded-[var(--icon-radius)] bg-[color-mix(in_srgb,_var(--color-success)_12%,_transparent)] text-[var(--color-success)]">
            <Terminal {...iconProps('md')} />
          </div>
          <div>
            <h1 className="m-0 text-[22px] font-extrabold text-[var(--color-text-primary)]">
              Deployment Logs
            </h1>
            <p className="m-0 mt-0.5 text-[13px] text-[var(--color-text-secondary)]">
              {stack.name} · {stack.templateName || stack.templateId} · {stack.clusterName || stack.clusterId}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <RetryStackButton
            stackId={stack.id}
            status={stack.status as RetryStackStatus}
            onRetried={onRetried}
          />
          <Button variant="outline" size="md" type="button" onClick={onBack}>
            <ArrowLeft {...iconProps('sm')} />
            Back to Stack List
          </Button>
        </div>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <span
          className="flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold"
          style={{ backgroundColor: style.bg, color: style.color }}
          data-testid="real-stack-status-badge"
        >
          {/* 색은 바깥 style 이 상태색으로 이미 칠한다 — 아이콘은 모양만 물려받는다. */}
          <StatusIcon tone={isFailed ? 'error' : 'success'} size="xs" inheritColor />
          {style.label}
        </span>
        <span className="flex items-center gap-1 text-[12px] text-[var(--color-text-secondary)]">
          <Clock {...iconProps('xs')} />
          {stack.namespace ?? 'nullus'}
        </span>

        <div
          className="ml-2 flex items-center gap-0"
          data-testid="real-timeline"
          data-terminal={terminal ?? undefined}
        >
          {realStages.map((stage, i) => (
            <div key={stage.label} className="flex items-center">
              {i > 0 && (
                <div
                  className={cn(
                    'h-px w-6',
                    stage.status === 'pending' ? 'bg-[color-mix(in_srgb,_var(--color-text-primary)_10%,_transparent)]' : 'bg-[color-mix(in_srgb,_var(--color-success)_40%,_transparent)]',
                  )}
                />
              )}
              <div className="flex flex-col items-center gap-0.5">
                {/* 색도 레지스트리가 정한다 — 대기를 빈 원으로 그리던 자리는
                    상태 한 벌과 같은 CircleDashed 가 된다. */}
                <StatusIcon
                  tone={stage.status === 'done' ? 'success' : stage.status === 'failed' ? 'error' : 'pending'}
                />
                <span
                  className={cn(
                    'text-[10px] font-medium whitespace-nowrap',
                    stage.status === 'done'
                      ? 'text-[var(--color-success)]'
                      : stage.status === 'failed'
                        ? 'text-[var(--color-error)]'
                        : 'text-[color-mix(in_srgb,_var(--color-text-primary)_25%,_transparent)]',
                  )}
                >
                  {stage.label}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-[var(--card-radius)] border border-[var(--color-border-default)] bg-[var(--color-terminal-bg)]">
        <div className="flex items-center gap-2 border-b border-[color-mix(in_srgb,_var(--color-text-primary)_6%,_transparent)] px-4 py-2.5">
          <div className="flex gap-1.5">
            <span className="h-3 w-3 rounded-full bg-[var(--color-error)]" />
            <span className="h-3 w-3 rounded-full bg-[var(--color-warning)]" />
            <span className="h-3 w-3 rounded-full bg-[var(--color-success)]" />
          </div>
          <span className="ml-2 text-[11px] text-[color-mix(in_srgb,_var(--color-text-primary)_30%,_transparent)]">deployment/{stack.id}</span>
        </div>
        <div className="p-6 text-[13px] text-[var(--color-text-secondary)]">
          Live log streaming is not yet connected. See the Stack List view for deployment events and metrics.
        </div>
      </div>

      <RetryHistoryPanel stackId={stack.id} />
    </div>
  )
}
