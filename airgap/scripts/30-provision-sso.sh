#!/usr/bin/env bash
# =============================================================================
# [DEPRECATED] 백엔드의 provisioning_sso 스텝이 이 역할을 대체합니다.
#
# 이 스크립트는 client secret 을 리터럴로 push 하므로 OpenBao 가 Source of
# Truth 라는 원칙과 어긋납니다. 백엔드 경로는 Nullus 가 생성해 OpenBao 에
# 기록한 값을 Keycloak 에 push 합니다.
#
# 대체: ./29-install-stacks-via-api.sh (백엔드 파이프라인이 SSO 까지 수행)
# =============================================================================

# =============================================================================
# 30-provision-sso.sh — Nullus 플랫폼 Keycloak SSO 프로비저닝 (in-cluster)
# =============================================================================
# 목적: kind-nullus-airgap 클러스터에서 모든 스택(Grafana, ArgoCD, Harbor,
#       MinIO, GitLab)이 realm=nullus / issuer=https://keycloak.nullus.internal
#       를 통해 SSO 인증하도록 idempotent 하게 구성한다.
# =============================================================================
set -euo pipefail
IFS=$'\n\t'

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
VALUES_DIR="${ROOT_DIR}/helm/stack-values"

KC_ADMIN="${KC_ADMIN:-admin}"
KC_ADMIN_PASS="${KC_ADMIN_PASS:-admin}"
KC_PORT_FWD="${KC_PORT_FWD:-18180}"
GW_HTTPS_PORT_FWD="${GW_HTTPS_PORT_FWD:-8443}"
HARBOR_ADMIN_PASS="${HARBOR_ADMIN_PASS:-Harbor12345}"
HARBOR_CORE_PORT="${HARBOR_CORE_PORT:-18085}"
SKIP_VERIFY="${SKIP_VERIFY:-0}"

# Keycloak 첫 관리자(admin@nullus.io) 비밀번호. scripts/setup-keycloak.sh 와 같은
# 규칙이다(nullus-plan#121).
#
#   KEYCLOAK_TEST_USERS=true|1  리허설(kind-nullus-airgap) 전용. README 에 공개된
#                               KEYCLOAK_TEST_USER_PASSWORD(기본 nullus123!)로 만든다.
#   그 밖(기본값)               고객 설치. KEYCLOAK_INITIAL_ADMIN_PASSWORD, 없으면
#                               설치마다 무작위로 만들고 첫 로그인 때 바꾸게 한다.
TEST_USERS="${KEYCLOAK_TEST_USERS:-false}"
TEST_USER_PASSWORD="${KEYCLOAK_TEST_USER_PASSWORD:-nullus123!}"
INITIAL_ADMIN_PASSWORD="${KEYCLOAK_INITIAL_ADMIN_PASSWORD:-}"
# _provision_user 가 방금 계정을 새로 만들었는지. 무작위 비밀번호를 보여 줄지 정한다.
_USER_CREATED=false

REALM="nullus"
KC_BASE="https://keycloak.nullus.internal/realms/${REALM}"
KC_LOCAL="http://127.0.0.1:${KC_PORT_FWD}"

if [[ -t 1 ]]; then
  CL_INFO=$'\033[1;34m'; CL_OK=$'\033[1;32m'; CL_WARN=$'\033[1;33m'
  CL_ERR=$'\033[1;31m';  CL_RST=$'\033[0m'
else
  CL_INFO=""; CL_OK=""; CL_WARN=""; CL_ERR=""; CL_RST=""
fi
log_info() { printf '%s[INFO]%s %s\n' "$CL_INFO" "$CL_RST" "$*" >&2; }
log_warn() { printf '%s[WARN]%s %s\n' "$CL_WARN" "$CL_RST" "$*" >&2; }
log_err()  { printf '%s[ERR ]%s %s\n' "$CL_ERR"  "$CL_RST" "$*" >&2; }
log_ok()   { printf '%s[ OK ]%s %s\n' "$CL_OK"   "$CL_RST" "$*" >&2; }

command -v kubectl >/dev/null || { log_err "kubectl not found"; exit 1; }
command -v helm    >/dev/null || { log_err "helm not found";    exit 1; }
command -v curl    >/dev/null || { log_err "curl not found";    exit 1; }
command -v python3 >/dev/null || { log_err "python3 not found"; exit 1; }

# PID 파일로 관리하는 port-forward 정리
_PF_PIDS=()
cleanup_pf() {
  for pid in "${_PF_PIDS[@]:-}"; do
    kill "$pid" 2>/dev/null || true
  done
}
trap cleanup_pf EXIT

start_pf() {
  local ns="$1" svc="$2" local_port="$3" remote_port="$4"
  # 이미 열려 있으면 재사용
  if lsof -i ":${local_port}" -sTCP:LISTEN -t >/dev/null 2>&1; then
    log_info "port-forward :${local_port} already open, reusing"
    return 0
  fi
  kubectl port-forward -n "$ns" "svc/$svc" "${local_port}:${remote_port}" \
    &>/tmp/pf-${svc}-${local_port}.log &
  _PF_PIDS+=($!)
  # 최대 10초 대기
  local i=0
  while ! lsof -i ":${local_port}" -sTCP:LISTEN -t >/dev/null 2>&1; do
    sleep 1; i=$((i+1))
    [[ $i -ge 10 ]] && { log_err "port-forward ${svc}:${local_port} 실패"; return 1; }
  done
  log_ok "port-forward ${ns}/${svc} → :${local_port}"
}

# =============================================================================
# 1. CoreDNS — *.nullus.internal rewrite
# =============================================================================
patch_coredns() {
  log_info "── CoreDNS rewrite 패치 ──"

  COREFILE=$(kubectl get configmap coredns -n kube-system \
    -o jsonpath='{.data.Corefile}')

  # 이미 패치된 경우 건너뜀
  if echo "$COREFILE" | grep -q "rewrite name keycloak.nullus.internal"; then
    log_ok "CoreDNS rewrite 이미 적용됨 — 건너뜀"
    return 0
  fi

  REWRITE_BLOCK="        rewrite name keycloak.nullus.internal keycloak.nullus-auth.svc.cluster.local
        rewrite name grafana.nullus.internal kps-grafana.nullus-monitoring.svc.cluster.local
        rewrite name argocd.nullus.internal argo-cd-argocd-server.nullus.svc.cluster.local
        rewrite name harbor.nullus.internal harbor.nullus.svc.cluster.local
        rewrite name minio.nullus.internal nullus-minio-console.nullus.svc.cluster.local
        rewrite name gitlab.nullus.internal gitlab-webservice-default.gitlab.svc.cluster.local"

  NEW_COREFILE=$(echo "$COREFILE" | sed "s|forward . /etc/resolv.conf|${REWRITE_BLOCK}\\n        forward . /etc/resolv.conf|")

  kubectl patch configmap coredns -n kube-system --patch \
    "{\"data\":{\"Corefile\":$(echo "$NEW_COREFILE" | python3 -c 'import sys,json; print(json.dumps(sys.stdin.read()))')}}"

  kubectl rollout restart deployment/coredns -n kube-system
  kubectl rollout status deployment/coredns -n kube-system --timeout=60s >/dev/null
  log_ok "CoreDNS rewrite 패치 완료"
}

# =============================================================================
# 2. Keycloak — KC_HOSTNAME helm upgrade
# =============================================================================
upgrade_keycloak_hostname() {
  log_info "── Keycloak KC_HOSTNAME upgrade ──"

  local chart_dir="${VALUES_DIR}/keycloak.yaml"
  [[ -f "$chart_dir" ]] || { log_err "keycloak.yaml 없음: $chart_dir"; return 1; }

  # KC_HOSTNAME 이미 적용됐는지 확인
  if kubectl get deployment keycloak -n nullus-auth \
      -o jsonpath='{.spec.template.spec.containers[0].env}' 2>/dev/null | \
      grep -q "KC_HOSTNAME"; then
    log_ok "KC_HOSTNAME 이미 설정됨 — helm upgrade 건너뜀"
    return 0
  fi

  local chart
  chart="$(ls "${ROOT_DIR}/helm/charts-catalog"/keycloak-*.tgz 2>/dev/null | head -1 || true)"
  [[ -n "$chart" ]] || { log_err "keycloak chart .tgz 없음"; return 1; }

  helm upgrade keycloak "$chart" \
    -n nullus-auth \
    -f "$chart_dir" \
    --wait --timeout 5m \
    --reuse-values \
    2>&1 | tail -3

  log_ok "Keycloak KC_HOSTNAME upgrade 완료"
}

# =============================================================================
# 3. Keycloak — realm + 5 client 프로비저닝
# =============================================================================
provision_keycloak() {
  log_info "── Keycloak 프로비저닝 (realm + clients) ──"

  start_pf nullus-auth keycloak "$KC_PORT_FWD" 80

  # Admin token
  TOKEN=$(curl -s -X POST \
    "${KC_LOCAL}/realms/master/protocol/openid-connect/token" \
    -H "Content-Type: application/x-www-form-urlencoded" \
    -d "client_id=admin-cli&grant_type=password&username=${KC_ADMIN}&password=${KC_ADMIN_PASS}" | \
    python3 -c 'import sys,json; print(json.load(sys.stdin)["access_token"])')
  [[ -n "$TOKEN" ]] || { log_err "Keycloak admin token 획득 실패"; return 1; }

  KC_API="${KC_LOCAL}/admin/realms"

  # realm 생성 (idempotent).
  #
  # loginTheme 은 Nullus 로그인 화면이다. 테마 파일은 nullus 차트가 ConfigMap
  # 으로 실어 Keycloak 파드에 붙인다(deploy/helm/nullus/values.yaml 의
  # keycloak.extraVolumes). 파일이 없으면 Keycloak 은 오류 없이 기본 화면을 낸다.
  REALM_PAYLOAD="{\"realm\":\"${REALM}\",\"enabled\":true,\"displayName\":\"Nullus\",\"loginTheme\":\"${KEYCLOAK_LOGIN_THEME:-nullus}\",\"internationalizationEnabled\":true,\"supportedLocales\":[\"ko\",\"en\"],\"defaultLocale\":\"${KEYCLOAK_DEFAULT_LOCALE:-en}\"}"

  REALM_STATUS=$(curl -s -o /dev/null -w "%{http_code}" \
    -H "Authorization: Bearer $TOKEN" "${KC_API}/${REALM}")
  if [[ "$REALM_STATUS" == "200" ]]; then
    # 이미 있는 realm 에도 테마는 반영한다 — 예전에 만들어 둔 realm 이 기본
    # 화면에 머무르면 재설치 때까지 아무도 눈치채지 못한다.
    curl -s -X PUT "${KC_API}/${REALM}" \
      -H "Authorization: Bearer $TOKEN" \
      -H "Content-Type: application/json" \
      -d "$REALM_PAYLOAD" -o /dev/null
    log_ok "realm '${REALM}' 이미 존재 — 로그인 테마만 갱신"
  else
    curl -s -X POST "${KC_API}" \
      -H "Authorization: Bearer $TOKEN" \
      -H "Content-Type: application/json" \
      -d "$REALM_PAYLOAD" \
      -o /dev/null
    log_ok "realm '${REALM}' 생성"
  fi

  # realm role: admin
  ROLE_STATUS=$(curl -s -o /dev/null -w "%{http_code}" \
    -H "Authorization: Bearer $TOKEN" "${KC_API}/${REALM}/roles/admin")
  if [[ "$ROLE_STATUS" != "200" ]]; then
    curl -s -X POST "${KC_API}/${REALM}/roles" \
      -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
      -d '{"name":"admin"}' -o /dev/null
    log_ok "realm role 'admin' 생성"
  fi

  # 5개 confidential OIDC client 프로비저닝 (HTTP, HTTPS, 8443, 8088 모든 포트 지원)
  _provision_client "grafana"  "grafana-dev-secret"  \
    "[\"https://grafana.nullus.internal/login/generic_oauth\",\"http://grafana.nullus.internal/login/generic_oauth\",\"https://grafana.nullus.internal:8443/login/generic_oauth\",\"http://grafana.nullus.internal:8088/login/generic_oauth\"]"
 
  _provision_client "argocd"   "argocd-dev-secret"   \
    "[\"https://argocd.nullus.internal/auth/callback\",\"http://argocd.nullus.internal/auth/callback\",\"https://argocd.nullus.internal:8443/auth/callback\",\"http://argocd.nullus.internal:8088/auth/callback\",\"https://argocd.nullus.internal/pkce/verify\",\"http://argocd.nullus.internal/pkce/verify\",\"https://argocd.nullus.internal:8443/pkce/verify\",\"http://argocd.nullus.internal:8088/pkce/verify\"]"
 
  _provision_client "harbor"   "harbor-dev-secret"   \
    "[\"https://harbor.nullus.internal/c/oidc/callback\",\"http://harbor.nullus.internal/c/oidc/callback\",\"https://harbor.nullus.internal:8443/c/oidc/callback\",\"http://harbor.nullus.internal:8088/c/oidc/callback\"]"
 
  _provision_client "minio"    "minio-dev-secret"    \
    "[\"https://minio.nullus.internal/oauth_callback\",\"http://minio.nullus.internal/oauth_callback\",\"https://minio.nullus.internal:8443/oauth_callback\",\"http://minio.nullus.internal:8088/oauth_callback\"]"
 
  _provision_client "gitlab"   "gitlab-dev-secret"   \
    "[\"https://gitlab.nullus.internal/users/auth/openid_connect/callback\",\"http://gitlab.nullus.internal/users/auth/openid_connect/callback\",\"https://gitlab.nullus.internal:8443/users/auth/openid_connect/callback\",\"http://gitlab.nullus.internal:8088/users/auth/openid_connect/callback\"]"

  # 포털(nullus-web) — public client (SPA, PKCE S256): http + https 모두 허용
  _provision_public_client "nullus-web" \
    "[\"http://nullus.internal/*\",\"http://nullus.internal/callback\",\"https://nullus.internal/*\",\"https://nullus.internal/callback\"]" \
    "[\"http://nullus.internal\",\"https://nullus.internal\",\"+\"]" \
    "http://nullus.internal/*##https://nullus.internal/*"

  log_ok "Keycloak 프로비저닝 완료"
}

# public client (브라우저 SPA용 — secret 없음, PKCE 필수)
_provision_public_client() {
  local cid="$1" redirect_uris="$2" web_origins="${3:-[\"+\"]}" post_logout="${4:-}"
  local EXISTING CLIENT_UUID
  EXISTING=$(curl -s -H "Authorization: Bearer $TOKEN" \
    "${KC_API}/${REALM}/clients?clientId=${cid}" | python3 -c \
    'import sys,json; d=json.load(sys.stdin); print(len(d))' 2>/dev/null || echo "0")
  if [[ "$EXISTING" -gt 0 ]]; then
    # 이미 있으면 PUT으로 upsert
    CLIENT_UUID=$(curl -s -H "Authorization: Bearer $TOKEN" \
      "${KC_API}/${REALM}/clients?clientId=${cid}" | python3 -c \
      'import sys,json; print(json.load(sys.stdin)[0]["id"])' 2>/dev/null)
    if [[ -n "$CLIENT_UUID" ]]; then
      curl -s -X PUT "${KC_API}/${REALM}/clients/${CLIENT_UUID}" \
        -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
        -d "{
          \"clientId\": \"${cid}\",
          \"enabled\": true,
          \"publicClient\": true,
          \"redirectUris\": ${redirect_uris},
          \"webOrigins\": ${web_origins},
          \"standardFlowEnabled\": true,
          \"protocol\": \"openid-connect\",
          \"attributes\": {\"pkce.code.challenge.method\": \"S256\", \"post.logout.redirect.uris\": \"${post_logout}\"}
        }" -o /dev/null
      log_ok "public client '${cid}' upsert 완료"
    fi
    return 0
  fi
  curl -s -X POST "${KC_API}/${REALM}/clients" \
    -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
    -d "{
      \"clientId\": \"${cid}\",
      \"enabled\": true,
      \"publicClient\": true,
      \"redirectUris\": ${redirect_uris},
      \"webOrigins\": [\"+\"],
      \"standardFlowEnabled\": true,
      \"protocol\": \"openid-connect\",
      \"attributes\": {\"pkce.code.challenge.method\": \"S256\", \"post.logout.redirect.uris\": \"http://nullus.internal/*\"}
    }" -o /dev/null
  log_ok "public client '${cid}' 생성 완료"
}

_provision_client() {
  local cid="$1" secret="$2" redirect_uris="$3"
  local EXISTING CLIENT_UUID
  EXISTING=$(curl -s -H "Authorization: Bearer $TOKEN" \
    "${KC_API}/${REALM}/clients?clientId=${cid}" | python3 -c \
    'import sys,json; d=json.load(sys.stdin); print(len(d))' 2>/dev/null || echo "0")

  local pkce_method="S256"
  if [[ "$cid" == "minio" || "$cid" == "argocd" ]]; then
    pkce_method=""
  fi

  if [[ "$EXISTING" -gt 0 ]]; then
    CLIENT_UUID=$(curl -s -H "Authorization: Bearer $TOKEN" \
      "${KC_API}/${REALM}/clients?clientId=${cid}" | python3 -c \
      'import sys,json; print(json.load(sys.stdin)[0]["id"])' 2>/dev/null)
    if [[ -n "$CLIENT_UUID" ]]; then
      curl -s -X PUT "${KC_API}/${REALM}/clients/${CLIENT_UUID}" \
        -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
        -d "{
          \"clientId\": \"${cid}\",
          \"secret\": \"${secret}\",
          \"enabled\": true,
          \"publicClient\": false,
          \"redirectUris\": ${redirect_uris},
          \"webOrigins\": [\"+\"],
          \"standardFlowEnabled\": true,
          \"protocol\": \"openid-connect\",
          \"attributes\": {\"pkce.code.challenge.method\": \"${pkce_method}\"}
        }" -o /dev/null
      log_ok "client '${cid}' upsert (HTTP 204)"
    fi
  else
    curl -s -X POST "${KC_API}/${REALM}/clients" \
      -H "Authorization: Bearer $TOKEN" \
      -H "Content-Type: application/json" \
      -d "{
        \"clientId\": \"${cid}\",
        \"secret\": \"${secret}\",
        \"enabled\": true,
        \"publicClient\": false,
        \"redirectUris\": ${redirect_uris},
        \"webOrigins\": [\"+\"],
        \"standardFlowEnabled\": true,
        \"protocol\": \"openid-connect\",
        \"attributes\": {\"pkce.code.challenge.method\": \"${pkce_method}\"}
      }" -o /dev/null
    log_ok "client '${cid}' 생성 완료"
  fi

  # minio 클라이언트 매퍼 추가 (idempotent)
  if [[ "$cid" == "minio" ]]; then
    local CLIENT_UUID
    CLIENT_UUID=$(curl -s -H "Authorization: Bearer $TOKEN" \
      "${KC_API}/${REALM}/clients?clientId=${cid}" | python3 -c \
      'import sys,json; d=json.load(sys.stdin); print(d[0]["id"] if d else "")' 2>/dev/null || echo "")
    
    if [[ -n "$CLIENT_UUID" ]]; then
      local MAPPER_EXISTS
      MAPPER_EXISTS=$(curl -s -H "Authorization: Bearer $TOKEN" \
        "${KC_API}/${REALM}/clients/${CLIENT_UUID}/protocol-mappers/models" | python3 -c \
        'import sys,json; d=json.load(sys.stdin); print("yes" if any(m.get("name")=="minio-policy" for m in d) else "no")' 2>/dev/null || echo "no")
      
      if [[ "$MAPPER_EXISTS" != "yes" ]]; then
        curl -s -X POST "${KC_API}/${REALM}/clients/${CLIENT_UUID}/protocol-mappers/models" \
          -H "Authorization: Bearer $TOKEN" \
          -H "Content-Type: application/json" \
          -d '{
            "name": "minio-policy",
            "protocol": "openid-connect",
            "protocolMapper": "oidc-hardcoded-claim-mapper",
            "config": {
              "claim.name": "policy",
              "claim.value": "consoleAdmin",
              "jsonType.label": "String",
              "id.token.claim": "true",
              "access.token.claim": "true",
              "userinfo.token.claim": "true"
            }
          }' -o /dev/null
        log_ok "client '${cid}'에 'minio-policy' 프로토콜 매퍼 추가 완료"
      else
        log_ok "client '${cid}'에 'minio-policy' 매퍼 이미 존재 — 건너뜀"
      fi
    fi
  fi
}

# =============================================================================
# 3b. Keycloak — 관리자 계정 프로비저닝 (idempotent)
# =============================================================================
provision_users() {
  log_info "── Keycloak 관리자 계정 프로비저닝 ──"

  start_pf nullus-auth keycloak "$KC_PORT_FWD" 80

  U_TOKEN=$(curl -s -X POST \
    "${KC_LOCAL}/realms/master/protocol/openid-connect/token" \
    -H "Content-Type: application/x-www-form-urlencoded" \
    -d "client_id=admin-cli&grant_type=password&username=${KC_ADMIN}&password=${KC_ADMIN_PASS}" | \
    python3 -c 'import sys,json; print(json.load(sys.stdin)["access_token"])')
  [[ -n "$U_TOKEN" ]] || { log_err "Keycloak admin token 획득 실패 (provision_users)"; return 1; }

  U_API="${KC_LOCAL}/admin/realms/${REALM}"

  ADMIN_ROLE_JSON=$(curl -s -H "Authorization: Bearer $U_TOKEN" "${U_API}/roles/admin")
  ADMIN_ROLE_ID=$(echo "$ADMIN_ROLE_JSON" | \
    python3 -c 'import sys,json; print(json.load(sys.stdin).get("id",""))' 2>/dev/null || echo "")
  [[ -n "$ADMIN_ROLE_ID" ]] || { log_err "realm role 'admin' 조회 실패"; return 1; }

  local admin_user="admin@nullus.io" password temporary=true generated=false
  case "$TEST_USERS" in
    true|1)
      password="$TEST_USER_PASSWORD"
      temporary=false
      log_warn "리허설 전용 시험 비밀번호로 만듭니다 (KEYCLOAK_TEST_USERS) — 고객 설치에서는 켜지 마세요"
      ;;
    *)
      password="$INITIAL_ADMIN_PASSWORD"
      if [[ -z "$password" ]]; then
        password=$(python3 -c 'import secrets; print(secrets.token_urlsafe(18))')
        generated=true
      fi
      ;;
  esac

  _provision_user "$admin_user" "$admin_user" "Admin" "User" "$password" "true" "$temporary"
  # dev@nullus.io 는 더 만들지 않는다. 공개된 비밀번호를 가진 시험 계정이 고객 설치본에
  # 남았다 — 개발자 계정은 설치 뒤 관리자가 만든다. DB 쪽 짝은 000111 이 지운다.

  if [[ "$_USER_CREATED" != true ]]; then
    log_warn "${admin_user} 가 이미 있어 비밀번호를 바꾸지 않았습니다."
    log_warn "예전 스크립트로 만든 계정이면 공개된 시험 비밀번호(nullus123!)일 수 있습니다 — 직접 바꾸세요."
  elif [[ "$generated" == true ]]; then
    # 무작위 비밀번호는 여기서 한 번만 보여 준다. 어디에도 저장하지 않으므로 다시
    # 볼 방법이 없다 — 잃어버리면 Keycloak 관리 콘솔에서 재설정한다.
    cat <<EOF

  ================================================================
  Keycloak 첫 관리자 계정을 만들었습니다 (realm ${REALM})
    사용자    ${admin_user}
    비밀번호  ${password}
  이 비밀번호는 다시 표시되지 않습니다 — 지금 안전한 곳에 옮겨 두세요.
  첫 로그인 때 새 비밀번호로 바꾸라고 요구합니다.
  ================================================================

EOF
  elif [[ "$temporary" == true ]]; then
    # 운영자가 준 비밀번호는 이미 알고 있으므로 출력하지 않는다.
    log_ok "${admin_user} 를 KEYCLOAK_INITIAL_ADMIN_PASSWORD 로 만들었습니다 (첫 로그인 때 변경)"
  fi

  log_ok "관리자 계정 프로비저닝 완료"
}

# _provision_user <username> <email> <first> <last> <password> <assign_admin> [<temporary>]
#
# 계정이 없으면 비밀번호와 함께 만들고, 있으면 건너뛴다 — 운영자가 바꿔 둔 비밀번호를
# 재실행이 되돌리면 안 된다. 새로 만들었는지는 _USER_CREATED 에 남긴다.
_provision_user() {
  local username="$1" email="$2" first="$3" last="$4" password="$5" assign_admin="$6"
  local temporary="${7:-true}"
  _USER_CREATED=false

  local EXISTING_ID
  EXISTING_ID=$(curl -s -H "Authorization: Bearer $U_TOKEN" \
    "${U_API}/users?username=${username}&exact=true" | \
    python3 -c 'import sys,json; d=json.load(sys.stdin); print(d[0]["id"] if d else "")' \
    2>/dev/null || echo "")

  if [[ -n "$EXISTING_ID" ]]; then
    log_ok "user '${username}' 이미 존재 (id=${EXISTING_ID:0:8}…) — 건너뜀"
  else
    # 본문은 json.dumps 로 만든다. 예전처럼 heredoc 에 값을 끼워 넣으면 운영자가 준
    # 비밀번호의 따옴표·역슬래시가 JSON 을 깨뜨린다. 비밀번호는 python 인자 대신
    # 환경변수로, 본문은 curl 인자 대신 표준입력으로 넘긴다 — 인자는 ps 로 보인다.
    local USER_JSON
    USER_JSON=$(NULLUS_KC_USER_PASSWORD="$password" NULLUS_KC_USER_PASSWORD_TEMPORARY="$temporary" \
      python3 -c '
import json, os, sys
username, email, first, last = sys.argv[1:5]
print(json.dumps({
    "username": username,
    "email": email,
    "firstName": first,
    "lastName": last,
    "enabled": True,
    "emailVerified": True,
    "credentials": [{
        "type": "password",
        "value": os.environ["NULLUS_KC_USER_PASSWORD"],
        "temporary": os.environ["NULLUS_KC_USER_PASSWORD_TEMPORARY"] == "true",
    }],
}))
' "$username" "$email" "$first" "$last")
    local CREATE_STATUS
    CREATE_STATUS=$(printf '%s' "$USER_JSON" | curl -s -o /dev/null -w "%{http_code}" -X POST "${U_API}/users" \
      -H "Authorization: Bearer $U_TOKEN" \
      -H "Content-Type: application/json" \
      --data-binary @-)
    if [[ "$CREATE_STATUS" == "201" ]]; then
      _USER_CREATED=true
      log_ok "user '${username}' 생성"
    else
      log_err "user '${username}' 생성 실패 (HTTP ${CREATE_STATUS})"; return 1
    fi
    EXISTING_ID=$(curl -s -H "Authorization: Bearer $U_TOKEN" \
      "${U_API}/users?username=${username}&exact=true" | \
      python3 -c 'import sys,json; d=json.load(sys.stdin); print(d[0]["id"] if d else "")' \
      2>/dev/null || echo "")
  fi

  [[ -n "$EXISTING_ID" ]] || { log_err "user '${username}' ID 조회 실패"; return 1; }

  if [[ "$assign_admin" == "true" ]]; then
    local HAS_ROLE
    HAS_ROLE=$(curl -s -H "Authorization: Bearer $U_TOKEN" \
      "${U_API}/users/${EXISTING_ID}/role-mappings/realm" | \
      python3 -c \
      'import sys,json; d=json.load(sys.stdin); print("yes" if any(r.get("name")=="admin" for r in d) else "no")' \
      2>/dev/null || echo "no")

    if [[ "$HAS_ROLE" == "yes" ]]; then
      log_ok "user '${username}' 이미 realm role 'admin' 보유 — 건너뜀"
    else
      local ROLE_STATUS
      ROLE_STATUS=$(curl -s -o /dev/null -w "%{http_code}" -X POST \
        "${U_API}/users/${EXISTING_ID}/role-mappings/realm" \
        -H "Authorization: Bearer $U_TOKEN" \
        -H "Content-Type: application/json" \
        -d "[${ADMIN_ROLE_JSON}]")
      if [[ "$ROLE_STATUS" == "204" ]]; then
        log_ok "user '${username}' → realm role 'admin' 부여"
      else
        log_err "user '${username}' admin role 부여 실패 (HTTP ${ROLE_STATUS})"; return 1
      fi
    fi
  fi
}

# =============================================================================
# 4. GitLab — gitlab-oidc-provider Secret
# =============================================================================
create_gitlab_secret() {
  log_info "── GitLab OIDC Provider Secret ──"

  local BASE="https://keycloak.nullus.internal/realms/${REALM}"
  PROVIDER=$(python3 - <<PYEOF
import json
base = "${BASE}"
realm_path = "/realms/${REALM}"
kc_host = "keycloak.nullus.internal"
p = {
  "name": "openid_connect",
  "label": "Keycloak",
  "args": {
    "name": "openid_connect",
    "scope": ["openid", "profile", "email"],
    "response_type": "code",
    "issuer": base,
    "discovery": False,
    "client_auth_method": "query",
    "uid_field": "preferred_username",
    "send_scope_to_token_endpoint": False,
    "pkce": True,
    "client_options": {
      "identifier": "gitlab",
      "secret": "gitlab-dev-secret",
      "redirect_uri": "https://gitlab.nullus.internal/users/auth/openid_connect/callback",
      "scheme": "https",
      "host": kc_host,
      "port": 443,
      "authorization_endpoint": base + "/protocol/openid-connect/auth",
      "token_endpoint": base + "/protocol/openid-connect/token",
      "userinfo_endpoint": base + "/protocol/openid-connect/userinfo",
      "end_session_endpoint": base + "/protocol/openid-connect/logout",
      "jwks_uri": base + "/protocol/openid-connect/certs",
      "ssl": {
        "verify": False
      }
    }
  }
}
print(json.dumps(p))
PYEOF
)

  kubectl create secret generic gitlab-oidc-provider \
    -n gitlab \
    --from-literal=provider="$PROVIDER" \
    --dry-run=client -o yaml | kubectl apply -f - >/dev/null
  log_ok "gitlab-oidc-provider secret 적용"
}

# =============================================================================
# 5. Helm upgrade — Grafana(kps), ArgoCD, MinIO
# =============================================================================
upgrade_app_helm() {
  log_info "── 앱 Helm values upgrade ──"

  _helm_upgrade_if_chart() {
    local name="$1" ns="$2" prefix="$3" values_file="$4"
    local chart
    chart="$(ls "${ROOT_DIR}/helm/charts-catalog"/${prefix}-*.tgz 2>/dev/null | head -1 || true)"
    [[ -n "$chart" ]] || { log_warn "${name}: chart .tgz 없음 — 건너뜀"; return 0; }
    helm upgrade "$name" "$chart" -n "$ns" -f "$values_file" \
      --wait --timeout 5m --reset-values 2>&1 | tail -2
    log_ok "${name} helm upgrade 완료"
  }

  _helm_upgrade_if_chart kps             nullus-monitoring  kube-prometheus-stack \
    "${VALUES_DIR}/prometheus.yaml"
  kubectl delete configmap argocd-cm -n nullus --ignore-not-found
  _helm_upgrade_if_chart argo-cd         nullus             argo-cd \
    "${VALUES_DIR}/argocd.yaml"

  log_info "── ArgoCD TLS certs ConfigMap 패치 ──"
  local CA_CRT
  CA_CRT=$(kubectl get secret -n nullus nullus-wildcard-tls -o jsonpath='{.data.ca\.crt}' | base64 -d)
  kubectl create configmap argocd-tls-certs-cm -n nullus \
    --from-literal=keycloak.nullus.internal="$CA_CRT" \
    --from-literal=keycloak.nullus.internal.crt="$CA_CRT" \
    --dry-run=client -o yaml | kubectl apply -f - >/dev/null

  log_info "── ArgoCD ConfigMap oidc.config rootCA 패치 ──"
  export CA_CRT
  kubectl get cm argocd-cm -n nullus -o json | python3 -c "
import sys, json, os, yaml
cm = json.load(sys.stdin)
if 'data' in cm and 'oidc.config' in cm['data']:
    oidc = yaml.safe_load(cm['data']['oidc.config'])
    oidc['rootCA'] = os.environ.get('CA_CRT', '')
    cm['data']['oidc.config'] = yaml.dump(oidc)
    print(json.dumps(cm))
else:
    print(json.dumps(cm))
" | kubectl apply -f - >/dev/null

  log_info "── ArgoCD server rollout restart ──"
  kubectl rollout restart deployment/argo-cd-argocd-server -n nullus
  kubectl rollout restart deployment/argo-cd-argocd-repo-server -n nullus
  kubectl rollout status deployment/argo-cd-argocd-server -n nullus --timeout=2m

  _helm_upgrade_if_chart nullus-minio    nullus             minio \
    "${VALUES_DIR}/minio.yaml"
  _helm_upgrade_if_chart gitlab          gitlab             gitlab \
    "${VALUES_DIR}/gitlab.yaml"

  log_info "── GitLab webservice rollout restart ──"
  kubectl rollout restart deployment/gitlab-webservice-default -n gitlab
  kubectl rollout status deployment/gitlab-webservice-default -n gitlab --timeout=3m
}

# =============================================================================
# 6. Harbor — REST API OIDC 설정
# =============================================================================
configure_harbor_oidc() {
  log_info "── Harbor OIDC 설정 ──"

  start_pf nullus harbor-core "$HARBOR_CORE_PORT" 80
  local KC_ISSUER="https://keycloak.nullus.internal/realms/${REALM}"

  CONFIGS=$(curl -s -u "admin:${HARBOR_ADMIN_PASS}" \
    "http://127.0.0.1:${HARBOR_CORE_PORT}/api/v2.0/configurations")

  CURRENT_MODE=$(echo "$CONFIGS" | python3 -c 'import sys,json; print(json.load(sys.stdin).get("auth_mode",{}).get("value",""))' 2>/dev/null || echo "")
  CURRENT_ENDPOINT=$(echo "$CONFIGS" | python3 -c 'import sys,json; print(json.load(sys.stdin).get("oidc_endpoint",{}).get("value",""))' 2>/dev/null || echo "")

  if [[ "$CURRENT_MODE" == "oidc_auth" && "$CURRENT_ENDPOINT" == "$KC_ISSUER" ]]; then
    log_ok "Harbor auth_mode 이미 oidc_auth 이고 endpoint 가 https — 건너뜀"
    return 0
  fi

  curl -s -X PUT \
    -u "admin:${HARBOR_ADMIN_PASS}" \
    "http://127.0.0.1:${HARBOR_CORE_PORT}/api/v2.0/configurations" \
    -H "Content-Type: application/json" \
    -d "{
      \"auth_mode\": \"oidc_auth\",
      \"oidc_name\": \"Keycloak\",
      \"oidc_endpoint\": \"${KC_ISSUER}\",
      \"oidc_client_id\": \"harbor\",
      \"oidc_client_secret\": \"harbor-dev-secret\",
      \"oidc_scope\": \"openid,profile,email\",
      \"oidc_verify_cert\": false,
      \"oidc_auto_onboard\": true,
      \"oidc_user_claim\": \"preferred_username\"
    }" -o /dev/null
  log_ok "Harbor OIDC 설정 완료"
}

# =============================================================================
# 7. 검증 — HTTPS 전용 SSO redirect 검증
#    모든 접근이 HTTPS로 통일됐으므로 HTTP 경로는 더 이상 검증하지 않는다.
#    GW_HTTPS_PORT_FWD(기본 8443): 25-port-forward.sh 가 envoy:443 을 포워딩하는 포트.
# =============================================================================
verify_all() {
  [[ "$SKIP_VERIFY" == "1" ]] && { log_warn "검증 단계 건너뜀 (SKIP_VERIFY=1)"; return 0; }

  log_info "── SSO redirect 검증 (HTTPS only, GW_HTTPS_PORT_FWD=${GW_HTTPS_PORT_FWD}) ──"
  local PASS=0 FAIL=0

  _check_redirect_https() {
    local app="$1" domain="$2" path="$3" expected_loc="$4"
    local REDIR
    REDIR=$(curl -k -s --max-time 8 \
      --connect-to "${domain}:443:127.0.0.1:${GW_HTTPS_PORT_FWD}" \
      -o /dev/null -w "%{redirect_url}" \
      "https://${domain}${path}" 2>/dev/null || true)
    if echo "$REDIR" | grep -q "$expected_loc"; then
      log_ok "${app}: 302 → ${REDIR:0:80}..."
      PASS=$((PASS+1))
    else
      log_err "${app}: FAIL (redirect='${REDIR:0:80}')"
      FAIL=$((FAIL+1))
    fi
  }

  # 1. Grafana
  _check_redirect_https "Grafana" \
    "grafana.nullus.internal" "/login/generic_oauth?redirectTo=" \
    "keycloak.nullus.internal"

  # 2. ArgoCD — PKCE(crypto.subtle) 가 secure context(HTTPS) 에서만 동작하므로
  #    HTTPS 리다이렉트가 keycloak 으로 가는지 확인한다.
  _check_redirect_https "ArgoCD" \
    "argocd.nullus.internal" "/auth/login" \
    "keycloak.nullus.internal"

  # 3. Harbor
  _check_redirect_https "Harbor" \
    "harbor.nullus.internal" "/c/oidc/login" \
    "keycloak.nullus.internal"

  # 4. MinIO — loginStrategy=redirect 이면 OIDC 활성화됨
  local STRATEGY
  STRATEGY=$(curl -k -s --max-time 5 \
    --connect-to "minio.nullus.internal:443:127.0.0.1:${GW_HTTPS_PORT_FWD}" \
    "https://minio.nullus.internal/api/v1/login" 2>/dev/null | \
    python3 -c 'import sys,json; print(json.load(sys.stdin).get("loginStrategy","?"))' \
    2>/dev/null || echo "unknown")
  if [[ "$STRATEGY" == "redirect" ]]; then
    log_ok "MinIO: loginStrategy=redirect"
    PASS=$((PASS+1))
  else
    log_err "MinIO: loginStrategy=${STRATEGY} (expected redirect)"
    FAIL=$((FAIL+1))
  fi

  # 5. GitLab (HTTPS via gateway)
  local COOKIES_HTTPS HTML_HTTPS AUTH_TOKEN_HTTPS REDIR_HTTPS
  COOKIES_HTTPS=$(mktemp /tmp/gcsso-https-XXXX)
  HTML_HTTPS=$(curl -k -s -c "$COOKIES_HTTPS" -b "$COOKIES_HTTPS" \
    --connect-to "gitlab.nullus.internal:443:127.0.0.1:${GW_HTTPS_PORT_FWD}" \
    "https://gitlab.nullus.internal/users/sign_in")
  AUTH_TOKEN_HTTPS=$(echo "$HTML_HTTPS" | grep -o 'name="authenticity_token" value="[^"]*"' | \
    head -1 | sed 's/name="authenticity_token" value="//;s/"//' || echo "")

  if [[ -n "$AUTH_TOKEN_HTTPS" ]]; then
    REDIR_HTTPS=$(curl -k -s -b "$COOKIES_HTTPS" -c "$COOKIES_HTTPS" \
      --connect-to "gitlab.nullus.internal:443:127.0.0.1:${GW_HTTPS_PORT_FWD}" \
      -X POST --max-time 10 \
      --data-urlencode "authenticity_token=$AUTH_TOKEN_HTTPS" \
      -o /dev/null -w "%{redirect_url}" \
      "https://gitlab.nullus.internal/users/auth/openid_connect" 2>/dev/null || true)
    if echo "$REDIR_HTTPS" | grep -q "keycloak.nullus.internal"; then
      log_ok "GitLab: 302 → ${REDIR_HTTPS:0:80}..."
      PASS=$((PASS+1))
    else
      log_err "GitLab: FAIL (redirect='${REDIR_HTTPS:0:80}')"
      FAIL=$((FAIL+1))
    fi
  else
    log_warn "GitLab: authenticity_token 획득 실패 (접근 불가 또는 토큰 없음)"
    FAIL=$((FAIL+1))
  fi
  rm -f "$COOKIES_HTTPS"

  echo ""
  log_info "검증 결과: PASS=${PASS}  FAIL=${FAIL}"
  [[ "$FAIL" -gt 0 ]] && return 1 || return 0
}

# =============================================================================
# MAIN
# =============================================================================
main() {
  log_info "====== 30-provision-sso.sh 시작 ======"
  log_info "realm: ${REALM}  issuer: ${KC_BASE}"
  echo ""

  patch_coredns
  echo ""
  upgrade_keycloak_hostname
  echo ""
  provision_keycloak
  echo ""
  provision_users
  echo ""
  create_gitlab_secret
  echo ""
  upgrade_app_helm
  echo ""
  configure_harbor_oidc
  echo ""
  verify_all

  echo ""
  log_ok "====== SSO 프로비저닝 완료 ======"
}

# 직접 실행할 때만 돈다. source 하면 함수만 불러온다 — 계정 프로비저닝 검증
# (scripts/airgap_provision_sso_test.go)이 클러스터 없이 provision_users 만 돌린다.
if [[ "${BASH_SOURCE[0]}" == "$0" ]]; then
  main "$@"
fi
