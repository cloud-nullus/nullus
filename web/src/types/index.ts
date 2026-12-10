export type Role = "admin" | "devops" | "developer";

export type Theme = "dark" | "light";

export type OrgStatus = "active" | "inactive" | "suspended";

export type MemberRole = Role;

export type MemberStatus = "active" | "pending" | "inactive";

export type ClusterType = "pipeline" | "target";

export type CloudProvider =
  | "aws"
  | "azure"
  | "gcp"
  | "oci"
  | "ibm_cloud"
  | "alibaba_cloud"
  | "tencent_cloud"
  | "naver_cloud"
  | "kt_cloud"
  | "nhn_cloud"
  | "on_premise";

export type ClusterStatus =
  | "connected"
  | "pending"
  | "error"
  | "inactive"
  | "unreachable"
  | "auth_failed";

export type DeploymentState =
  | "running"
  | "success"
  | "failed"
  | "terminating"
  | "pending"
  | "cancelled"
  | "validating"
  | "installing"
  | "configuring"
  | "health_check"
  | "completed"
  | "rolling_back"
  | "rolled_back"
  | "deleted";

export type StackStatus = DeploymentState;

export type PipelineStatus = DeploymentState | "active" | "inactive";

export type AppType =
  | "web"
  | "backend"
  | "batch"
  | "web-backend"
  | "web-frontend"
  | "batch-job";

export type AppTemplate =
  | "go-web-api"
  | "react-vite"
  | "react-spa"
  | "next-app"
  | "express-api"
  | "spring-boot"
  | "python-fastapi";

export type AlertSeverity = "critical" | "warning" | "info";

export type AlertChannel = "slack" | "email";

export type ToolHealthStatus = "running" | "warning" | "error";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  orgId?: string;
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  domain: string;
  status: OrgStatus;
  clusterAccessScope: string[];
  createdAt: string;
}

export interface OrgResourceProfile {
  id: string;
  name: string;
  orgId: string;
  baseProfile: "local" | "startup" | "standard" | "enterprise";
  optionOverrides: Record<string, Record<string, number>>;
  appliedResourceOverrides?: Record<
    string,
    {
      cpuRequest: number;
      cpuLimit: number;
      memoryRequestGi: number;
      memoryLimitGi: number;
      storageRequestGi: number;
      storageLimitGi: number;
    }
  >;
  rowUnits?: Record<string, { memory: "Gi" | "Mi"; storage: "Gi" | "Mi" }>;
  createdAt?: string;
}

export interface Member {
  id: string;
  name: string;
  email: string;
  role: MemberRole;
  status: MemberStatus;
  joinedAt: string;
}

export interface Cluster {
  id: string;
  name: string;
  type: ClusterType;
  types: ClusterType[];
  cloudProvider: CloudProvider;
  endpoint: string;
  status: ClusterStatus;
  organizationIds: string[];
  // organizationNames 는 organizationIds 를 사람이 읽는 이름으로 옮긴 것이다.
  // 서버가 이름을 못 찾으면 해당 항목이 비고, 화면은 ID 로 되돌아간다.
  organizationNames?: Record<string, string>;
  kubeconfig?: string;
  createdAt: string;
  // nodeArchitectures is the sorted, de-duplicated set of
  // node.status.nodeInfo.architecture values from the cluster. Populated by
  // admin discovery flows (POST /clusters/:id/refresh-discovery) and
  // consumed by the Stack Pre-Deploy Gate. Empty array means "not yet
  // discovered" — treated as unknown, not as "no nodes."
  nodeArchitectures: string[];
}

export interface ToolSelection {
  tool: string;
  version: string;
}

export interface TemplateToolDetail {
  category: string;
  name: string;
  helm_version: string;
  app_version: string;
}

export interface StackResourcesInput {
  developerCount: number;
  concurrentRunners: number;
  commitsPerDay: number;
  buildFrequency: string;
  currency: string;
}

export type StorageMode = "existing" | "create";

export type StoragePlanMode = "existing-all" | "integrated-create" | "none";

export interface StorageTargetInput {
  mode: StorageMode;
  existingRef: string;
  endpoint: string;
  resourceName: string;
  accessSecretRef: string;
  authId: string;
  authPasswordKey: string;
  providerOrEngine: string;
  version: string;
  size: "small" | "medium" | "large";
}

export interface StackStorageInput {
  planMode: StoragePlanMode;
  database: StorageTargetInput;
  objectStorage: StorageTargetInput;
  /** 스택이 만드는 모든 PVC 가 사용할 StorageClass. 빈 값은 클러스터 기본값 사용 */
  storageClass?: string;
}

export interface AccessDomainTlsInput {
  enabled: boolean;
  secretName: string;
  secretNamespace: string;
  issuerName: string;
}

/**
 * 클러스터 밖 소스 저장소(GitHub)에 붙기 위한 설정.
 *
 * 자격증명(PAT)은 여기 없다 — 배포 요청 본문으로만 보낸다. 이 구조는
 * 스택 구성으로 저장되어 조회 API 로 다시 내려오므로 토큰을 넣으면
 * 스택을 볼 수 있는 누구에게나 노출된다.
 */
export interface SourceControlInput {
  /** 리포지토리가 만들어질 GitHub Organization 또는 사용자 계정. */
  owner: string;
  /** GitHub Enterprise Server 의 API 주소. 비면 github.com. */
  apiBaseUrl: string;
}

export interface StackConfig {
  templateId: string | null;
  clusterId: string | null;
  namespace?: string;
  stackName: string;
  accessDomain?: string;
  accessDomainTls?: AccessDomainTlsInput;
  authentication?: {
    provider?: "" | "openbao";
  };
  sourceControl?: SourceControlInput;
  yamlOverrides?: Record<string, string>;
  artifacts: Record<string, ToolSelection>;
  pipeline: Record<string, ToolSelection>;
  monitoring: Record<string, ToolSelection>;
  logging: Record<string, ToolSelection>;
  // 이미지 스캐너는 선택이라 고르지 않은 스택에서는 비어 있다.
  security?: Record<string, ToolSelection>;
  resources: StackResourcesInput;
  optionOverrides?: Record<string, Record<string, number>>;
  appliedResourceOverrides?: Record<
    string,
    {
      cpuRequest: number;
      cpuLimit: number;
      memoryRequestGi: number;
      memoryLimitGi: number;
      storageRequestGi: number;
      storageLimitGi: number;
    }
  >;
  rowUnits?: Record<string, { memory: "Gi" | "Mi"; storage: "Gi" | "Mi" }>;
  storage?: StackStorageInput;
}

export interface Stack {
  id: string;
  name: string;
  templateId: string;
  templateName: string;
  clusterId: string;
  clusterName: string;
  namespace?: string;
  status: StackStatus;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
}

/**
 * 설치 규모 프로파일. 설치 마법사의 리소스 계획이 이 값에서 시작한다.
 *
 * 도구 선택만으로는 스택이 몇 Gi 를 먹을지 정해지지 않는다 — 같은
 * Gitea + Jenkins + Argo CD 라도 standard 로 깔면 8Gi 노드에 들어가지 않는다.
 * 그래서 템플릿이 "무엇을 깔지"와 함께 "얼마나 크게 깔지"도 들고 다닌다.
 * 서버의 domain.PlanningProfile* 과 같은 어휘다.
 */
export type PlanningProfile = "local" | "startup" | "standard" | "enterprise";

export const PLANNING_PROFILE_VALUES: PlanningProfile[] = [
  "local",
  "startup",
  "standard",
  "enterprise",
];

export const DEFAULT_PLANNING_PROFILE: PlanningProfile = "standard";

export interface Template {
  id: string;
  name: string;
  description: string;
  tools: string[];
  toolDetails?: TemplateToolDetail[];
  estimatedMinutes: number;
  category: string;
  createdBy?: string;
  recommendedUseCase?: string;
  minResources?: string;
  planningProfile: PlanningProfile;
}

export interface StackHistoryEntry {
  id: string;
  stackId: string;
  version: number;
  changedBy: string;
  changedAt: string;
  reason: string;
  snapshot: Record<string, unknown>;
}

export interface StackVersionDiff {
  added: Record<string, unknown>;
  removed: Record<string, unknown>;
  changed: Record<string, [unknown, unknown]>;
}

export type CompatibilityTier = "stable" | "beta" | "deprecated";

export interface CompatibilityTool {
  name: string;
  helmVersion: string;
  appVersion: string;
  // archSupport lists the CPU architectures the tool publishes images for
  // (F8 Task 1). Empty array is interpreted as "amd64-only" for backward
  // compatibility with v1 matrices that predate the field.
  archSupport: string[];
  // minK8sVersion is the per-tool minimum Kubernetes version (F8 Task 1).
  // Empty string means "inherit from matrix k8sRange min."
  minK8sVersion: string;
  // tier is the maturity of this tool inside the matrix (F8 Task 1).
  // Distinct from the matrix-level status.
  tier: CompatibilityTier;
}

// 매트릭스의 출처(nullus-plan#118). catalog 는 저장소의 catalog/compatibility/*.yaml 에서
// 와서 화면에서 고치지 않는다 — 바꾸려면 카탈로그 PR 을 낸다. local 은 그 설치본에서 만든 것이다.
export type CompatibilityMatrixSource = "catalog" | "local";

export interface CompatibilityMatrix {
  id: string;
  name: string;
  status: "verified" | "untested" | "unsupported";
  k8sRange: string;
  tools: CompatibilityTool[];
  // 없으면 local 로 본다(source 를 싣지 않는 옛 API).
  source?: CompatibilityMatrixSource;
}

export interface CompatibilityIssue {
  tool: string;
  message: string;
  severity: "error" | "warning";
  code?: string;
}

export interface CompatibilityValidationResult {
  compatible: boolean;
  overall: {
    state: "pass" | "warn" | "fail";
    score: number;
  };
  issues: CompatibilityIssue[];
  // nodeArchitectures reflects the Pre-Deploy Gate's view of the target
  // cluster's fleet (F8 Task 3). Always normalized/sorted server-side.
  nodeArchitectures: string[];
  // matrix is the server's view of the matched matrix row, if any.
  matrix?: CompatibilityMatrix;
  // message is a human-readable summary returned by the server.
  message?: string;
  checkedAt: string;
}

export interface ResourceEstimate {
  cpu: string;
  memory: string;
  storage: string;
  estimatedCostMonthly: number;
  currency: string;
}

export interface StackResourceDefault {
  tool_key: string;
  display_name: string;
  cpu_request: number;
  cpu_limit: number;
  memory_request_gi: number;
  memory_limit_gi: number;
  storage_request_gi: number;
  storage_limit_gi: number;
  is_default: boolean;
  updated_at: string;
}

export interface Pipeline {
  id: string;
  name: string;
  mode: "ci" | "cd" | "ci_cd";
  appType: AppType;
  templateId: string;
  stackId: string;
  executionMode: string;
  gitRepoUrl: string;
  /** 배포된 앱이 열리는 주소(`https://<앱>.<스택 도메인>`). 도메인이 없으면 빈 문자열. */
  accessUrl?: string;
  clusterId: string;
  clusterName: string;
  namespace: string;
  dockerfilePath: string;
  dockerContext: string;
  envVars: Record<string, string>;
  status: PipelineStatus;
  lastDeployedAt: string | null;
  createdAt: string;
  /**
   * 이 파이프라인이 실제로 가진 단계(예: Build · ImageScan · Deploy).
   * 비어 있으면 모른다는 뜻이다 — 화면은 템플릿 단계로 떨어진다.
   */
  stages?: string[];
}

export interface Deployment {
  id: string;
  pipelineId: string;
  pipelineName: string;
  version: string;
  status: PipelineStatus;
  triggeredBy: string;
  startedAt: string;
  completedAt: string | null;
}

/**
 * 이미지 스캔의 심각도별 취약점 건수. 건수를 모르면 이 객체 자체가 없다(undefined) —
 * 모르는 값을 0 으로 채우면 "취약점 없음" 으로 읽힌다.
 */
export interface VulnerabilityCounts {
  critical: number;
  high: number;
  medium: number;
  low: number;
  unknown: number;
}

/** 취약점 한 건의 심각도. 스캐너가 모르는 값을 주면 unknown 이다. */
export type VulnerabilitySeverity = keyof VulnerabilityCounts;

/**
 * 취약점이 나온 패키지의 분류.
 * - os: 베이스 이미지의 OS 패키지(apk·deb·rpm) — 베이스 이미지를 올려야 고친다
 * - library: 앱 의존성(npm·maven·go 모듈 …) — 앱 저장소에서 고친다
 * - other: 그 밖(바이너리, 알 수 없는 분류)
 *
 * 둘을 섞어 보이면 누가 고칠지 알 수 없다. 그래서 목록이 이 분류를 늘 함께 보인다.
 */
export type VulnerabilityClass = "os" | "library" | "other";

/** 이미지 스캔이 찾은 취약점 한 건. */
export interface VulnerabilityItem {
  /** CVE-2024-6119, GHSA-… */
  id: string;
  pkg: string;
  installed: string;
  /** 수정된 버전. 수정 버전이 없으면 "" 다(undefined 가 아니다). */
  fixed: string;
  severity: VulnerabilitySeverity;
  class: VulnerabilityClass;
  /** 스캔 대상. "alpine 3.19.0 (alpine 3.19.0)", "Node.js" … */
  target: string;
  /** 취약점 설명 주소. 스캐너가 준 값이라 http(s) 인지 확인한 뒤에만 링크로 쓴다. */
  url: string;
}

/** 스캔 대상 하나의 합계. 필터와 무관한 전체 건수다. */
export interface VulnerabilityTarget {
  target: string;
  class: VulnerabilityClass;
  /** 없으면 건수를 모른다. 0 이 아니다. */
  total?: number;
}

/**
 * 취약점 목록 응답(파이프라인 스캔·스택 설치 이미지 공통).
 *
 * unavailable 은 목록을 볼 수 없다는 뜻이지 취약점이 없다는 뜻이 아니다. 이유는 reason 에 있다.
 * "report_expired" | "report_missing" | "ci_unreachable" | "not_recorded"
 */
export interface VulnerabilityListResult {
  status: "available" | "unavailable";
  reason: string;
  targets: VulnerabilityTarget[];
  /** 요청한 페이지. */
  items: VulnerabilityItem[];
  /** 필터를 적용한 뒤의 건수. 없으면 모른다. */
  total?: number;
  limit: number;
  offset: number;
}

/** 취약점 목록의 필터와 페이지. 조회 키에 그대로 들어간다. */
export interface VulnerabilityListFilter {
  /** 비어 있으면 모든 심각도. */
  severities: VulnerabilitySeverity[];
  /** 없으면 모든 분류. */
  vulnerabilityClass?: VulnerabilityClass;
  fixableOnly: boolean;
  /** ID·패키지 이름 검색어. */
  query: string;
  offset: number;
}

/**
 * 파이프라인 이미지 스캔의 정책 판정.
 * - pass: 통과 · warn: 경고와 함께 통과 · block: 정책으로 차단
 * - error: 스캔을 수행하거나 평가하지 못했다. 취약점 판정이 아니다.
 */
export type ImageScanGateResult = "pass" | "warn" | "block" | "error";

/** 파이프라인 실행이 만든 이미지 한 개의 스캔 결과(GET /cicd/pipelines/{id}/image-scans). */
export interface PipelineImageScan {
  id: string;
  pipelineId: string;
  /** 스캔한 이미지를 만든 실행. 실행과 이어지지 않은 스캔이면 없다. */
  deploymentId?: string;
  imageRepository?: string;
  imageTag?: string;
  imageDigest?: string;
  scanSource: string;
  scanner: string;
  scannerVersion?: string;
  dbUpdatedAt?: string;
  /** 없으면 건수를 모른다. 0 이 아니다. */
  counts?: VulnerabilityCounts;
  gateResult: ImageScanGateResult;
  /** 원본 리포트 주소. 비어 있으면 없다. */
  reportUri?: string;
  scannedAt: string;
  /** 취약점 DB 가 30일보다 오래됐거나 날짜를 모른다. 통과여도 깨끗한 통과로 보이면 안 된다. */
  dbStale: boolean;
}

/** SonarQube 가 낸 Quality Gate 판정 그대로. */
export type SASTQualityGateStatus = "OK" | "ERROR" | "NONE";

/** Quality Gate 조건 하나의 평가 결과. */
export interface SASTCondition {
  /** SonarQube 지표 키(new_violations, new_coverage …). */
  metric: string;
  /** GT · LT. 값이 기준을 이 방향으로 넘으면 실패다. */
  comparator?: string;
  threshold?: string;
  actual?: string;
  /** OK · ERROR */
  status: string;
}

/** 프로젝트 전체 지표. 응답에 없는 지표는 없다(0 이 아니다). */
export interface SASTMetrics {
  bugs?: number;
  vulnerabilities?: number;
  codeSmells?: number;
  securityHotspots?: number;
  coverage?: number;
  duplicatedLinesDensity?: number;
  ncloc?: number;
}

/**
 * 파이프라인 실행 하나의 소스 정적 분석 결과(GET /cicd/pipelines/{id}/sast-results).
 * gateResult 는 이미지 스캔과 같은 어휘다 — error 는 분석하지 못했다는 뜻이고 코드 판정이 아니다.
 */
export interface PipelineSASTResult {
  id: string;
  pipelineId: string;
  /** 분석한 실행. 실행 기록과 이 값으로 잇는다. */
  deploymentId?: string;
  projectKey?: string;
  /** 분석하지 못했으면 없다. */
  qualityGateStatus?: SASTQualityGateStatus;
  gateResult: ImageScanGateResult;
  conditions: SASTCondition[];
  /** 없으면 지표를 모른다. */
  metrics?: SASTMetrics;
  /** SonarQube 프로젝트 화면 주소. */
  dashboardUrl?: string;
  analyzedAt: string;
}

/**
 * 파이프라인 실행 하나의 의존성 취약점 스캔 결과(GET /cicd/pipelines/{id}/dependency-scans).
 *
 * 이미지 스캔과 같은 틀이다(판정 어휘 · 심각도 건수 · DB 신선도). 이미지 칸이 없고 검사 대상
 * 수(targets)가 있다 — 락파일 · 매니페스트 수다. 0 이면 아무것도 검사하지 않은 것이라
 * 통과여도 "대상 없음" 으로 보인다.
 */
export interface PipelineDependencyScan {
  id: string;
  pipelineId: string;
  deploymentId?: string;
  scanner: string;
  scannerVersion?: string;
  dbUpdatedAt?: string;
  /** 취약점 DB 가 30일보다 오래됐거나 날짜를 모른다. */
  dbStale: boolean;
  /** 없으면 건수를 모른다. 0 이 아니다. */
  counts?: VulnerabilityCounts;
  /** 검사한 대상(락파일 · 매니페스트) 수. 없으면 모른다. */
  targets?: number;
  gateResult: ImageScanGateResult;
  reportUri?: string;
  scannedAt: string;
}

/** 시크릿 탐지 규칙 하나의 탐지 건수. */
export interface SecretScanRuleCount {
  ruleId: string;
  count: number;
}

/**
 * 탐지 위치 하나. **비밀값은 없다** — API 가 보내지 않고, 보내더라도 화면 모델로 옮기지
 * 않는다(매퍼가 이 필드들만 고른다).
 */
export interface SecretScanFinding {
  ruleId: string;
  file: string;
  /** 없으면 줄을 모른다. */
  startLine?: number;
  commit?: string;
  fingerprint: string;
}

/**
 * 파이프라인 실행 하나의 시크릿 탐지 결과(GET /cicd/pipelines/{id}/secret-scans).
 *
 * warn 은 경고 정책이 배포를 통과시켰다는 뜻이지 유출이 없다는 뜻이 아니다 — 커밋에 들어간
 * 비밀은 커밋을 지워도 이미 유출이다.
 */
export interface PipelineSecretScan {
  id: string;
  pipelineId: string;
  deploymentId?: string;
  scanner: string;
  scannerVersion?: string;
  /** 없으면 건수를 모른다. 0 이 아니다. */
  findingsCount?: number;
  rules: SecretScanRuleCount[];
  findings: SecretScanFinding[];
  gateResult: ImageScanGateResult;
  reportUri?: string;
  scannedAt: string;
}

export interface PipelineResource {
  kind: string;
  name: string;
  namespace: string;
  stage: "ingress" | "service" | "workload" | "pod" | "job" | string;
  status: string;
  labelSelector?: string;
  serviceUrls?: string[];
}

// 스택에 묶인 파이프라인의 앱 저장소 자리다. 저장소는 <groupPath>/<앱 이름> 으로 만들어진다.
export interface RepositoryLocation {
  platform: string;
  groupPath: string;
  // 브라우저가 여는 SCM 주소다. 모르면 빈 문자열이다.
  webBaseUrl: string;
}

// 템플릿이 새 저장소로 가져오는 외부 원본이다. 파이프라인을 만들 때 이 커밋의 파일을 복사하며,
// 그 뒤로는 원본을 따라가지 않는다.
export interface TemplateSource {
  repoUrl: string;
  commit: string;
  label?: string;
  buildProfile?: string;
}

export interface CICDTemplate {
  id: string;
  name: string;
  description: string;
  appType: AppType;
  stages: string[];
  createdBy?: string;
  gitRepoUrl?: string;
  dockerfilePath?: string;
  dockerContext?: string;
  envVars?: Record<string, string>;
  source?: TemplateSource;
}

export interface AppTemplateInfo {
  id: AppTemplate;
  name: string;
  description?: string;
  language?: string;
  port?: number;
  runtime?: string;
}

export interface DashboardMetrics {
  cpuUsage: number;
  memoryUsage: number;
  storageUsage: number;
  podCount: number;
  podRunning: number;
}

export interface PipelineMetrics {
  successRate: number;
  totalRuns: number;
  avgBuildSeconds: number;
}

export interface ToolHealth {
  name: string;
  version: string;
  status: ToolHealthStatus;
}

export interface MonitoringDashboard {
  kpi: DashboardMetrics;
  pipeline: PipelineMetrics;
  tools: ToolHealth[];
}

export interface AlertRule {
  id: string;
  name: string;
  metric_name: string;
  condition: string;
  warning_threshold: number;
  critical_threshold: number;
  threshold: number;
  channel: AlertChannel;
  enabled: boolean;
  createdAt?: string;
}

export interface AlertHistory {
  id: string;
  ruleName: string;
  severity: AlertSeverity;
  message: string;
  firedAt: string;
  resolvedAt: string | null;
}

export interface UpdateOrgRequest {
  name?: string;
  slug?: string;
  domain?: string;
  status?: OrgStatus;
  clusterAccessScope?: string[];
}

export interface CreateOrgRequest {
  name: string;
  slug: string;
  domain?: string;
  status: OrgStatus;
}

export interface InviteMemberRequest {
  name: string;
  email: string;
  role: MemberRole;
}

export interface CreateClusterRequest {
  name: string;
  type?: ClusterType;
  types: ClusterType[];
  cloudProvider: CloudProvider;
  endpoint?: string;
  kubeconfig: string;
}

export type KnownIssueSeverity = "high" | "medium" | "low";

export type KnownIssueStatus = "open" | "acknowledged" | "planned";

export interface KnownIssue {
  id: string;
  severity: KnownIssueSeverity;
  title: string;
  description: string;
  workaround: string;
  status: KnownIssueStatus;
}

export type CreateStackRequest = StackConfig;

export interface CreatePipelineRequest {
  name: string;
  appType: AppType;
  clusterId: string;
  namespace?: string;
  templateId?: string;
  stackId?: string;
  gitRepoUrl?: string;
  dockerfilePath?: string;
  dockerContext?: string;
  executionMode?: string;
  envVars?: Record<string, string>;
}

export interface CreateCicdTemplateRequest {
  id: string;
  name: string;
  description: string;
  appType: AppType;
  stages: string[];
}

export interface DeployAppRequest {
  appName: string;
  gitUrl: string;
  clusterId: string;
  namespace: string;
  templateId: AppTemplate;
  stackId?: string;
  replicas?: number;
  port?: number;
  resources: {
    cpuRequest: string;
    cpuLimit: string;
    memRequest: string;
    memLimit: string;
  };
  envVars: Record<string, string>;
}

export interface DeployAppResult {
  deploymentId: string;
  appName: string;
  status: PipelineStatus;
}

export interface CreateAlertRuleRequest {
  name: string;
  metric_name: string;
  warning_threshold: number;
  critical_threshold: number;
  channel: AlertChannel;
  enabled?: boolean;
}

export interface RetryHistoryEntry {
  id: string;
  timestamp: string;
  actor: string;
  previousState?: string;
  acknowledgeWarnings: boolean;
  verdict?: string;
  issueCodes?: string[];
}

// K8s Workload monitoring types for Stack → CI/CD integration
export interface K8sObject {
  kind: string;
  name: string;
  namespace: string;
  status: string;
  replicas?: number;
  port?: number;
  host?: string;
  node?: string;
  /** 이 워크로드를 만든 CI/CD 템플릿. 스캐폴딩 이전 배포에는 없다. */
  templateId?: string;
  /**
   * 파드 실사용량. metrics-server 가 없으면 null 이다 —
   * 0 과 구분해야 한다. 0 은 "안 쓰고 있다" 로 읽힌다.
   */
  cpuMillicores?: number | null;
  memoryMib?: number | null;
}

export interface WorkloadDeployment {
  id: string;
  status: string;
  startedAt: string;
  version: string;
}

export interface StackWorkloadPipeline {
  id: string;
  name: string;
  namespace: string;
  status: string;
  lastDeployment: WorkloadDeployment | null;
  k8sObjects: K8sObject[];
}

export interface StackWorkloadSummary {
  totalPipelines: number;
  totalDeployments: number;
  runningPods: number;
  pendingPods: number;
  failedPods: number;
}

export interface StackWorkloads {
  pipelines: StackWorkloadPipeline[];
  summary: StackWorkloadSummary;
}

/** 배포된 앱 컨테이너가 stdout 으로 뱉은 한 줄. 파드들을 시간순으로 섞어 준다. */
export interface StackWorkloadLogLine {
  pod: string;
  app: string;
  timestamp: string;
  message: string;
}

export interface StackWorkloadLogs {
  lines: StackWorkloadLogLine[];
  /** 실제로 읽은 파드. 화면이 "어디서 온 로그인지" 를 말할 수 있어야 한다. */
  pods: string[];
  /** 파드가 상한보다 많아 일부만 읽었다. */
  truncated: boolean;
}

export type StackTemplate = Template;
export type CicdTemplate = CICDTemplate;
export type KpiMetrics = DashboardMetrics;
export type PipelineStats = PipelineMetrics;
export type ToolHealthState = ToolHealthStatus;
export type AlertHistoryEntry = AlertHistory;
export type OrgMember = Member;
