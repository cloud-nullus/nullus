# 시연 녹화 시나리오: 템플릿 선택 → 설치 → 통합 로그인 → 모니터링

표준프레임워크 발표(2026-11) "시연 1"용 영상을 이 PC에서 다시 찍기 위한 절차다.
정규 E2E(`web/e2e`)와 섞이지 않게 이 폴더에 둔다.

## 보여 줄 것 (약 80초)

| 순서 | 화면                                                                                           | 자막                                          |
| ---- | ---------------------------------------------------------------------------------------------- | --------------------------------------------- |
| 0    | 포털 접속 → Keycloak 로그인 화면 → 로그인                                                      | Nullus 포털 접속 · 통합 로그인(Keycloak OIDC) |
| 1    | 스택 템플릿 → Lite 카드 상세 → 이 템플릿 사용                                                  | ① 검증된 템플릿 고르기                        |
| 2    | 스택 이름 입력(도메인 자동), 인증 탭 OpenBao, 관측성 탭 Grafana·Prometheus, 호환성 게이트 PASS | ② 이름을 정하고, 필요한 도구만 더 고르기      |
| 3    | 배포 → 배포 진행 화면 (빨리 감기, 오른쪽 위에 실제 경과 시간)                                  | ③ 배포: 정해진 순서로 자동 설치               |
| 4    | 스택 목록 → Argo CD 콘솔 → Keycloak으로 로그인 (비밀번호 재입력 없음)                          | ④ 설치된 도구에 통합 로그인(OIDC)으로 접속    |
| 5    | Grafana(같은 계정) → Kubernetes 대시보드, Nullus 스택 Monitoring 탭                            | ⑤ 모니터링                                    |

## 준비 (처음 설치와 같은 상태)

```bash
cd ~/Desktop/project/draft
NULLUS_LOCAL_DOMAIN=nullus.local ./scripts/runbook_local.sh purge        # 기존 스택·kind·DB 볼륨 삭제
NULLUS_LOCAL_DOMAIN=nullus.local ./scripts/runbook_local.sh up --kind --auth=keycloak
./scripts/setup-local-domain.sh --domain=nullus.local --context=kind-nullus-platform   # 클러스터 안에서 keycloak.nullus.local 풀기
```

- 포털과 도구가 같은 Keycloak 주소(`http://keycloak.nullus.local:8180/realms/nullus`)를 써야 도구 간 SSO가 된다.
- 접근 도메인은 제품 규칙상 `.internal` 로 끝나야 한다. 스택 이름 `nullus-devsecops` → `nullus-devsecops.internal`.
- `/etc/hosts` 는 고치지 않는다. 녹화 브라우저만 `--host-resolver-rules` 로 `*.nullus-devsecops.internal` 을 127.0.0.1 로 보낸다(lib.mjs).

## 녹화

```bash
cd ~/Desktop/project/draft
git apply web/demo-recording/gateway-fix.patch                   # 아래 "게이트웨이 버그" — 저장소에 반영되면 생략
cd web
OUT=/tmp/nullus-demo
DRY=1 node demo-recording/record-install.mjs $OUT/dry          # 배포 직전까지 리허설
node demo-recording/record-install.mjs $OUT/segA                # 실제 설치 (완료까지 대기)
cd .. && git apply -R web/demo-recording/gateway-fix.patch       # 임시 수정 되돌리기
NULLUS_LOCAL_DOMAIN=nullus.local ./scripts/runbook_local.sh wire --stack=$(cat $OUT/segA/stack_id.txt)
./scripts/port-forward-gateway.sh                                # 도구를 로컬 443 으로 (SNI 라우터, sudo 불필요)
cd web && EXPLORE=1 node demo-recording/record-access.mjs $OUT/explore $OUT/segA   # 도구 로그인 화면 확인
node demo-recording/record-access.mjs $OUT/segB $OUT/segA        # 도구 접속·모니터링
TIMELINE=1 SPEED=1.3 WAIT_TARGET=11 python3 demo-recording/assemble.py - <NotoSansKR 글꼴 폴더> $OUT/segA $OUT/segB  # 자막 시각표
SPEED=1.3 WAIT_TARGET=11 python3 demo-recording/assemble.py $OUT/demo_install.mp4 <NotoSansKR 글꼴 폴더> $OUT/segA $OUT/segB
```

2026-11-18 녹화 결과: 79.6초, 설치 실측 8분 58초(배포 클릭 → 완료 확인, 이미지 첫 내려받기 포함), 도구 8종·파드 47개.

- 화면은 CDP 스크린캐스트로 받는다(1440×810 JPEG, 시각 포함). Playwright 기본 녹화보다 글자가 선명하다.
- 커서와 클릭 표시는 페이지에 그려 넣는다(headless 스크린캐스트에는 마우스가 안 찍힌다).
- 자막·경과 시간·빨리 감기 표시는 `assemble.py` 가 합성한다. 경과 시간은 **실제 시각** 기준이다.

## 녹화하며 찾은 것

- **게이트웨이 버그 (설치 실패)**: 화면에서 네임스페이스를 기본값으로 두고 설치하면 `installing_gateway` 에서 실패한다.
  `the namespace from the provided object "nullus" does not match the namespace "nullus-<스택>"`.
  - 원인 1: `install-manifest-builders.ts` `buildGatewayManifest` 의 네임스페이스 기본값이 아직 `'nullus'` 다
    (나머지 코드는 `defaultStackNamespace(stackName)` = 서버 `DefaultStackNamespaceFor` 규칙).
  - 원인 2: 화면은 사용자가 고치지 않아도 게이트웨이 YAML 을 항상 보낸다(`yaml_overrides.gateway`). 그 YAML 은
    HTTP 리스너만 있어, https 로 등록되는 도구 OIDC redirect(`https://argocd.<도메인>/auth/callback` 등)가 끝나지 않는다.
    서버 기본 묶음(`manifest-builders.go`)은 HTTP+HTTPS, 내부 CA 인증서, 도구 라우트 전부를 만든다.
  - 임시 수정(`gateway-fix.patch`): 원인 1을 고치고, YAML View 에서 고치지 않은 게이트웨이는 보내지 않는다.
    `stack-install-page.test.tsx` 의 `Save Draft sends a gateway route for SonarQube` 1건이 이 동작과 충돌해 실패한다
    (나머지 46건 통과). 화면이 게이트웨이를 보내는 것이 의도라면, 대신 화면 생성기에 HTTPS 리스너와 인증서를 서버와 같게 넣는다.
  - 런북 `stack-up`(API) 설치는 덮어쓰기를 보내지 않아 이 버그가 드러나지 않는다.
- 설치 화면 'ATTENTION' 의 `openbao router health check failed (non-blocking) … openbao.nullus.internal: no such host` 는
  호스트에서 도는 로컬 API 가 스택 OpenBao 주소를 풀지 못해 뜨는 비차단 경고다(설치는 완료된다).
- Grafana 는 대시보드가 미리 깔리지 않고, 일반 사용자(devops)는 Explore 권한이 없어 모니터링 장면은 Nullus 스택 '모니터링' 탭으로 찍었다.
- 스택 이름을 완전히 지운 뒤 다시 입력하면 접근 도메인이 `.internal` 로 굳는다.
  `stack-config-store.ts` `setStackName` 이 이전 이름이 빈 값일 때 도메인을 따라 바꾸지 않는다.
  녹화에서는 전체 선택 후 덮어써서 피했다.

## 시연 2 (2026-11-23 교체): 표준프레임워크 5.1 로 올리기 → 검사 통과 → 배포 → 서비스

`record-upgrade.mjs`. 이미 배포된 `nullus/egov-web`(kind `nullus-platform`, 스택 `nullus-gitlab-argocd-sonarqube`, 도메인 `nullus.local`)의
pom.xml parent 를 5.0.0 → 5.1.0 으로 바꿔 main 에 커밋하고, 파이프라인 6단계 통과 → Argo CD → 게시판을 찍는다.

```bash
# 준비: runbook up(--auth=keycloak) · ./scripts/port-forward-gateway.sh · GitLab root 토큰을 파일로(출력 금지)
# Docker 를 재시작했다면 먼저 노드 배선: ./scripts/runbook_local.sh wire --stack=<id>  (안 하면 새 이미지가 ImagePullBackOff)
cd web
DEMO_DOMAIN=nullus.local GL_TOKEN_FILE=<토큰 파일> DRY=1 node demo-recording/record-upgrade.mjs e1 $OUT/dry $OUT/storage.json  # 커밋 직전까지
DEMO_DOMAIN=nullus.local GL_TOKEN_FILE=<토큰 파일> node demo-recording/record-upgrade.mjs e1 $OUT/e1 $OUT/storage.json
# e1 이 Argo 대기에서 멈추면 배포를 살린 뒤 Argo·앱 장면만: ... record-upgrade.mjs e2 $OUT/e2 $OUT/storage.json
FFMPEG=<ffmpeg> SPEED=1.1 WAIT_TARGET=10 python3 demo-recording/assemble.py $OUT/demo2.mp4 <NotoSansKR 글꼴 폴더> $OUT/e1 $OUT/e2
```

- GitLab 편집기는 편집 영역 클릭으로 포커스가 안 잡힌다 — 줄 번호(23)를 눌러 줄을 잡고 End → ←×10 → Shift+←×5 로 `5.0.0` 을 고른다. 스크립트가 바뀐 줄을 확인하고 아니면 멈춘다.
- `assemble.py`: `deploy_click` 이벤트의 `label` 로 시계 문구를 바꾸고(`파이프라인 경과`), `clock_end` 뒤로는 시계를 감춘다.
- 다시 찍으려면 pom.xml 을 5.0.0 으로 되돌리는 커밋을 `[skip ci]` 로 넣고 배포를 맞춰 둔다(되돌린 이미지는 차단되므로 배포는 이전 이미지를 그대로 둔다).
