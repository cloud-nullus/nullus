# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- **호환성 매트릭스와 설치 버전의 원본을 저장소의 YAML 버전 카탈로그로 옮긴다 — 1단계** (`catalog/`, `internal/stack/adapter/catalog/`, `internal/stack/usecase/sync_compatibility_catalog.go`, `internal/stack/adapter/repository/{postgres,memory}_compatibility.go`, `db/migrations/000110_compatibility_matrix_source`, `cmd/api/main.go`, `web/src/features/admin/pages/stack-versions-page.tsx`, `website/docs/features/stack/versions{,.en}.md`, `docs/20_개발가이드/Nullus_템플릿_추가_가이드.md`): 매트릭스는 마이그레이션 시드로만 들어가 DB 에 있었고, 같은 내용이 메모리 저장소에 하드코딩돼 있었다. 오픈소스 기여자가 검증한 조합을 PR 한 건으로 더하고 리뷰 · CI · 이력을 검증 기록으로 남기도록(nullus-plan#118), 매트릭스 하나를 `catalog/compatibility/<id>.yaml` 파일 하나로, 설치 기준선을 `catalog/versions.yaml` 로 둔다. 두 파일에 JSON 스키마를 붙여 편집기가 필드를 알려 주고, 로더는 모르는 필드 · 중복 키 · 파일 이름과 다른 id · 문서 둘을 오류로 본다. API 는 카탈로그를 바이너리에 내장하고 기동할 때 DB 를 카탈로그와 같게 맞춘다 — 한 트랜잭션 · 어드바이저리 락으로, 내용이 바뀐 행만 쓰고 카탈로그에서 빠진 행은 지운다. 실패하면 DB 를 그대로 두고 경고만 남긴다. 매트릭스에 출처(`source`: `catalog` | `local`)를 더했다 — 000110 이 지금까지 시드한 10개를 `catalog` 로 표시하고, 관리자가 만든 `local` 행은 동기화가 건드리지 않는다. 카탈로그 행은 관리 API 가 고치거나 지울 수 없고(`409 COMPATIBILITY_MATRIX_READ_ONLY`), 관리 화면은 `카탈로그` 배지를 달고 편집 · 삭제 대신 고칠 파일 경로를 보여 준다(관리 라우트는 지금도 배선돼 있지 않아 그 버튼들은 404 다). 메모리 저장소는 하드코딩 대신 카탈로그를 읽는다. `versions.yaml` 은 `connection.go` 상수와 같아야 하고 매트릭스의 기준선 도구는 그 버전을 적어야 한다 — 테스트가 고정한다. 000110 뒤의 마이그레이션이 매트릭스를 쓰면 테스트가 막는다. 상수를 카탈로그로부터 만드는 것은 2단계다. **업그레이드 후 첫 기동에서 매트릭스 8개의 값이 바뀐다** — 메모리 저장소(테스트 · DB 없는 실행)만 고치고 마이그레이션은 따라 고치지 않아 운영 DB 시드와 갈라져 있던 수정을, 카탈로그가 메모리 저장소의 값을 원본으로 삼으면서 DB 에도 채운다: ① 이미지 스캐너(Trivy)를 gitea-jenkins-argocd(-lite) · github-argocd · gitlab-allinone · gitlab-argocd(-otel) · gitlab-harbor · gitlab-nexus 매트릭스에 더한다(7aedb361 의 수정) ② gitlab-argocd-v1 · gitlab-allinone-v1 의 GitLab 항목을 다른 GitLab 매트릭스처럼 amd64 전용으로 — arm64 클러스터에서 이 두 매트릭스는 비호환으로 판정된다 ③ github-argocd-v1 의 GHCR 최소 Kubernetes 를 1.26 에서 1.27 로. 통합 테스트(`TestCatalogSync_CorrectsSeedDrift`)가 첫 동기화가 정확히 이 차이만 고치는지 고정한다.

### Changed

- **화면에서 OSS 브랜드 로고를 걷어내고 두 글자 약자 타일로 통일한다** (`web/src/features/stack/{components/tool-mark.tsx,utils/tool-identity.ts}`, `web/src/features/home/`, `web/src/features/stack/components/{stack-info-tab,stack-workloads-tab,pipeline-topology}.tsx`, `web/src/features/observability/components/stack-monitoring-overview.tsx`, `web/public/tool-icons/` 삭제, `website/docs/assets/screens/{home,stack-list}-*.png`): 메인 화면 지원 도구 띠와 스택 화면이 Simple Icons 에서 가져온 제품 로고 28종을 썼는데, 코드 라이선스는 상표 사용권을 주지 않고(Apache-2.0 §6) 로고는 상표권자 정책을 따른다. 그 정책이 제품 화면 · 웹사이트 · 홍보물의 로고 사용을 서면 허락 대상으로 두거나(Linux Foundation · Grafana Labs) 거절한다고 적어 두었다(GitLab: 제품 UI 의 로고 요청은 "generally refused"). 이름을 글자로 적는 것은 사실 표시라 그대로 둔다. 로고 자리는 같은 모양 · 중립색 타일에 담은 두 글자 약자(GitLab `GL`, Argo CD `AR`, Grafana `GF` …)가 대신한다 — 메인 카드, 스택 콘솔 버튼, 워크로드 표, 파이프라인 토폴로지, 모니터링 막대 아래 다섯 곳이 한 컴포넌트(`ToolMark`)를 쓴다. 약자는 제품 단위라 역할별 이름(`gitlab` · `gitlab-ci` · `gitlab-registry`)도 같은 약자이고, 메인 카드끼리는 겹치지 않으며, 로고 파일을 `public/tool-icons/` 에 다시 두면 테스트가 막는다. 문서 사이트의 홈 · 스택 목록 · 설치 캡처를 다시 찍었다. 문서 사이트에 게시되는 3차 기술검증 발표 장표 v0.4(`docs/presentations/`)의 "시연 다시 보기" 정지 화면도 로고가 찍힌 녹화 프레임에서 약자 타일 화면으로 바꾸고, 챕터 문구 "MinIO · 백업 설정" 을 "오브젝트 스토리지 · 백업 설정" 으로 고쳤다(시연 영상 자체는 다시 녹화하지 않아 로고가 남아 있다). Keycloak 로그인 화면 왼쪽 그림(`scripts/emit-keycloak-theme-art.py` → `deploy/helm/nullus/files/keycloak-theme/`)도 컨베이어 상자에 같은 로고 16종과 React · Spring 마크를 찍고 있었다 — 상자에 같은 두 글자 약자를 찍고 색은 Nullus 매듭의 세 색으로 돌려 칠한다. 카탈로그도 실제로 설치하는 도구로 맞췄다(설치 단계가 없는 JFrog · Elasticsearch · VictoriaMetrics 를 빼고 SeaweedFS · Loki · Tempo 를 넣었다). README 의 메인 화면 캡처와 스택 목록 캡처(`.github/assets/{main,stack_list}.png`, 조직 프로필 README 도 같은 파일을 쓴다)도 다시 찍었다.
- **오브젝트 스토리지 이름을 "MinIO (SILO)" 에서 "SILO" 로 바꾼다** (`web/src/features/stack/utils/tool-identity.ts`, `web/src/i18n/{en,ko}.json`, `web/src/features/stack/pages/stack-add-tools-page.tsx`, `website/docs/features/stack/install{,.en}.md`): minio 슬롯으로 설치되는 것은 MinIO 서버의 커뮤니티 포크 SILO(`pgsty/silo`)다. MinIO 상표 정책은 수정판에 MinIO 이름을 붙이거나 다른 단어와 묶는 것을 금지하고 "based on MinIO technology" 같은 설명을 권한다 — 메인 카드 · 설치 마법사 · 호환성 게이트 · 콘솔 버튼은 SILO 로만 적고, 마법사 설명이 "MinIO 기술 기반 S3 호환 오브젝트 스토리지 (AGPL-3.0)" 라고 밝힌다. 슬롯 id(`minio`)와 백엔드는 그대로이고, 예전 화면이 저장한 "MinIO (SILO)" 도 SILO 로 읽는다.
- **메인 화면 지원 도구 띠의 설명이 실제와 맞게 "설치하거나 연동하는 도구" 가 되고, 상표 고지가 붙는다** (`web/src/features/home/components/support-tools-marquee.tsx`, `web/src/i18n/{en,ko}.json`): 띠 전체를 "Nullus 가 설치하는 오픈소스" 라고 불렀는데 GitHub · GitHub Actions 는 클러스터 밖 서비스라 설치하지 않고 연동만 한다. 띠 아래에 "제품명은 각 소유자의 상표이고 Nullus 는 이들과 제휴 · 보증 관계가 아니다" 를 적는다.

### Fixed

- **새 설치본에도 들어가던 목업 행(시험 사용자 · 가짜 알림 채널 · 알림 규칙 · 감사 로그)을 걷어내고, 에어갭 설치기가 공개된 비밀번호의 시험 계정을 더 만들지 않는다** (`db/migrations/000111_remove_seeded_mock_data.*`, `airgap/scripts/30-provision-sso.sh`, `scripts/sso-access.sh`): 화면을 채우려고 넣은 시드(000017 · 000021 · 000028 · 000058)가 고객 설치본에도 그대로 남아 있었다 — 사용자 관리에 시험 사용자 7명, 알림 채널 목록에 가짜 Slack 웹훅과 kim@nullus.io 로 보내는 메일 채널, 감사 로그에 일어난 적 없는 "production-stack 배포". 000044 가 목업 스택 · 파이프라인 · 클러스터만 지우고 이것들은 빠뜨렸다. 000111 이 시드 id 로만 골라 지우고, 운영자가 실제로 쓴 흔적이 있는 행(비밀번호를 걸었거나 고친 사용자, 발송에 성공한 채널, 값을 고쳤거나 울린 적 있는 규칙)은 남긴다(`TestMigration000111_*`). 기본 조직과 admin@nullus.io 는 남는다. 로그인은 그대로다 — OIDC 는 토큰의 역할 · 조직 클레임으로 들어오고 users 행을 찾지 않는다. **기존 에어갭 설치본은 Keycloak 의 `dev@nullus.io`(비밀번호 `nullus123!`)를 손으로 지워야 한다** — 마이그레이션은 Nullus DB 만 고친다.
- **CHANGELOG 섹션이 GitHub Release 본문 상한(125,000자)을 넘으면 Release 가 생기지 않던 것 — 항목 제목 요약본으로 싣는다** (`.github/workflows/cd.yml`): `create-release` 는 버전 섹션을 통째로 본문에 넣는다. v0.6.0 섹션은 168,939자라 이 방식으로는 태그를 밀면 Release 생성이 422 로 실패하고 이미지 · 차트만 올라간 채 남는다(v0.5.0 은 114,936자로 상한까지 여유가 1만 자 남짓이었다). 본문이 12만 자를 넘으면 각 항목의 굵은 제목만 남긴 요약본(v0.6.0 기준 9,764자)을 싣고, 원인 · 결정 · 바뀐 파일은 태그 시점의 `CHANGELOG.md` 링크로 잇는다. 요약본도 넘으면 줄 단위로 잘라 "이하 생략" 을 붙인다. 상한 안이면 지금처럼 섹션 전체를 싣는다. v0.6.0 준비 때 만든 수정이 main 에 들어가지 않고 브랜치에만 남아 있던 것을 옮긴다.
- **새로 만든 파이프라인이 손댄 것 하나 없이 첫 배포에서 막히던 것을 고친다 — 자리표시자 이미지의 OS 보안 패치** (`internal/cicd/adapter/scaffold/renderer.go`, `react_app.go`): 스캐폴드가 만드는 기본 Dockerfile 의 `nginx:alpine` 은 alpine 저장소보다 뒤처져, 수정판이 이미 나온 CRITICAL(10/31 `brotli-libs`)이 끼어 있으면 이미지 검사 게이트가 첫 배포를 막았다. 자리표시자 이미지와 웹(React) 앱의 최종 nginx 단계가 빌드 때 `apk upgrade --no-cache` 를 돌린다. 포트 설정을 쓰는 `RUN` 과 한 명령으로 묶었다 — 연속된 `RUN` 은 SonarQube(`docker:S7031`)가 새 이슈로 잡아 품질 게이트를 막는다.
- **스캐폴드 커밋이 30초를 넘기면 저장소만 생기고 파이프라인은 없는 반쪽 상태가 남던 것을 고친다** (`internal/cicd/adapter/gitlab/client.go`): 복구 직후처럼 GitLab 이 느릴 때 전자정부 템플릿(원본 수백 파일을 한 커밋으로)의 스캐폴드 커밋이 공용 HTTP 상한 30초를 넘겨 `context deadline exceeded` 로 파이프라인 생성이 깨졌다(11-01). `CommitFiles` 만 3분 상한을 쓰고, 나머지 GitLab 호출은 30초 그대로다.
- **볼륨 백업의 tar 스트림이 끝부분이 떨어진 채 "성공"으로 남던 것을 막는다** (`internal/backup/adapter/kube/volume_archiver.go`, `internal/backup/usecase/run_backup.go`, `internal/shared/config/config.go`): 11-01 시연 리허설에서 1.6 GB 볼륨(`data-trivy-0`)의 exec 스트림이 중간에 조용히 끊겼는데 백업은 성공으로 기록됐고, 복구가 `tar: short read` 로 터진 뒤에야 드러났다. 네 가지를 고쳤다 — ① 헬퍼 파드가 `tar` 출력의 바이트 수를 stderr 로 보고하고, 받은 바이트 수와 다르거나 보고가 없으면 오류로 본다. stdout 을 명시적으로 닫고 잠깐 기다린 뒤 끝내 미전달 끝부분이 떨어지지 않게 한다. ② exec 전송을 WebSocket 우선 · SPDY 폴백으로 바꿨다(kubectl 과 같다). ③ 잘림이 나면 백업 전체가 아니라 **그 볼륨만** 최대 3번 다시 받고, 계속 실패하면 종전대로 `partial` 로 끝낸다. ④ 이전 시도의 헬퍼 파드가 종료 중일 때 그 위에 exec 해 137 · `task not found` 로 끝나던 것을, 유예 없이 지우고 사라진 것을 확인한 뒤 새로 만들게 했다. 느린 봉인 · 업로드가 스트림을 막는 환경을 위해 `NULLUS_BACKUP_SPOOL_DIR`(`backup.spool_dir`)을 더했다 — 주면 볼륨 tar 를 먼저 그 디렉터리에 받아 검증한 뒤 올리고 지운다. 기본값(빈 값)은 종전대로 중간 파일을 만들지 않는다.
- **에어갭 번들이 Sonatype Nexus 를 재배포하면서 라이선스 고지가 없던 것을 채우고, Community Edition 경계를 넘지 못하게 막는다** (`airgap/THIRD_PARTY_NOTICES.md`, `internal/stack/domain/{connection.go,nexus_version_test.go}`): 번들은 `sonatype/nexus3:3.64.0` 이미지와 `nexus-repository-manager` 64.2.0 차트를 싣는데 고지 문서에 Nexus 가 없었다. 공식 배포본을 받아 확인하니 3.64.0 도 순수 오픈소스가 아니다 — EPL-1.0 은 maven · raw · apt 코어뿐이고 Docker · npm 등 포맷 플러그인은 Sonatype EULA(번들의 `OSS-LICENSE.txt`, 내부 업무 용도 · 재배포 시 고지와 사본 동봉 · 판매 · 임대 · 제3자 사용 금지 · 철회 가능)를 따른다. 그 조건과 3.64.0 의 지원 종료 · 미패치 취약점(CVE-2024-4956 등)을 §1 에 적었다. 3.77.0 부터는 Community Edition EULA 가 제품 내장 · 재배포 자체를 금지하므로 `NexusAppVersion` 이 `NexusCommunityEditionFirstAppVersion`(3.77.0) 이상이 되면 테스트가 막는다.
- **Nexus 를 3.64.0 에서 3.76.1 로 올린다 — Community Edition EULA 직전의 마지막 판** (`internal/stack/domain/{connection.go,nexus_version.go}`, `internal/stack/adapter/helm/{values.go,installer.go,nexus_data_format.go}`, `db/migrations/000109_nexus_app_version_3_76_1`, `airgap/`, `web/src/features/stack/stores/stack-config-store.ts`): 3.64.0 은 Sonatype 지원이 끝났고 비인증 경로 탐색(CVE-2024-4956) 등이 남아 있었다. 차트(64.2.0)는 지원이 끊겨 appVersion 이 3.64.0 에 멈춰 있으므로 values 가 이미지 태그를 `domain.NexusAppVersion` 으로 덮는다. 3.71.0 부터 Nexus 는 OrientDB 를 열지 못해, 설치 단계가 기존 릴리스를 다시 upgrade 할 때(재시도 · 도구 추가) 이미 OrientDB 시대 태그로 떠 있는 Nexus 는 그 태그를 그대로 둔다 — 옮기려면 Sonatype 마이그레이터로 H2 로 바꾼 뒤 다시 설치한다. 시드된 템플릿 · 호환성 행의 app_version 은 000109 가 옮긴다(Nexus 항목만, 되돌림 가능). 3.76.1 에도 인증 사용자 취약점(CVE-2026-3199 등)은 남는다 — 고친 판이 모두 CE 라 받을 수 없다(`airgap/THIRD_PARTY_NOTICES.md` §1).
- **배포용 Keycloak 에 공개된 고정 비밀번호의 계정이 생기지 않는다 — 첫 관리자 하나만, 설치마다 다른 일회용 비밀번호로** (`scripts/setup-keycloak.sh`, `scripts/runbook_local.sh`, `scripts/smoke-sso{,-domain,-harbor,-argocd}.sh`, `deploy/csp/zadara/setup-keycloak-realm.sh`, `deploy/csp/zadara/{INSTALL,README}.md`, `airgap/INSTALL.md`, `README.md`, `airgap/scripts/30-provision-sso.sh`, `scripts/sso-access.sh`): `setup-keycloak.sh` 는 어디서 돌리든 `admin@`·`devops@`·`dev@nullus.io` 세 계정을 README 에 공개된 `nullus123!` 로, 첫 로그인 때 바꾸라는 요구도 없이(`temporary: false`) 만들었다. 이 스크립트를 zadara 배포 래퍼가 그대로 부르고 에어갭 설치 안내도 realm 생성을 여기로 보내, 비밀번호를 바꾸지 않은 설치에는 누구나 관리자로 들어갈 수 있었다. 이제 기본값(배포)은 `admin@nullus.io` 하나만 만든다. 비밀번호는 `KEYCLOAK_INITIAL_ADMIN_PASSWORD`, 없으면 무작위로 만들어 계정을 새로 만들었을 때만 실행 출력에 한 번 보여 준다(운영자가 준 값은 출력하지 않는다). 어느 쪽이든 임시 비밀번호라 첫 로그인 때 바꾸게 한다. 세 시험 계정은 `KEYCLOAK_TEST_USERS=true` 일 때만 만들고, `runbook_local.sh` 와 스모크 스크립트가 이 값을 켜서 로컬 개발·스모크·시연 녹화는 지금처럼 `nullus123!` 로 돈다. zadara 래퍼는 셸에 켜져 있어도 끈다. 사용자 표현은 `json.dumps` 로 만들어 따옴표·역슬래시가 든 비밀번호도 JSON 을 깨지 않고, 관리 API 요청 본문은 표준입력으로 넘겨 비밀번호가 curl 명령줄에 실리지 않는다. 배포 파이프라인(`cd.yml`)은 래퍼의 `theme` 만 돌리고 `theme` 은 계정을 만들지 않으므로, 생성된 비밀번호가 CI 로그에 남지 않는다. **기존 설치는 비밀번호가 그대로다** — 이미 있는 계정은 다시 돌려도 비밀번호를 건드리지 않으므로(의도), 예전 스크립트로 realm 을 만든 환경은 운영자가 `nullus123!` 를 직접 바꾸고 `devops@`·`dev@` 시험 계정을 바꾸거나 지워야 한다. 스크립트가 남은 시험 계정을 경고로 알려 준다. 에어갭 번들에 실리는 `airgap/scripts/30-provision-sso.sh`(DEPRECATED)도 `admin@nullus.io` 를 바꿀 방법조차 없는 `nullus123!` 로 만들었다 — 같은 규칙(무작위·일회용, 운영자 값은 `KEYCLOAK_INITIAL_ADMIN_PASSWORD`, 리허설만 `KEYCLOAK_TEST_USERS`)으로 고쳤고, 직접 실행할 때만 `main` 이 돌게 해 계정 부분을 클러스터 없이 검증한다(`scripts/airgap_provision_sso_test.go`).

## [0.6.0] - 2026-10-31

### Added

- **처음 보는 엔지니어가 설치 → 실행 → 첫 결과 확인까지 혼자 가는 빠른 시작 가이드** (`QUICKSTART.md`, `README.md`): 로컬 E2E 가이드는 백업·복구·업그레이드까지 18단계라 처음 온 사람이 한 번 돌려 보기에는 길었고, README 의 설치 절은 스택 설치에서 끝나 파이프라인 결과를 보는 데까지 이어지지 않았다. 10/28 시연 녹화에서 다시 돌린 E2E 가이드 1~9단계를 세 부분으로 줄였다 — **설치**(도구 버전 · Docker CPU 8 · 메모리 20GB 이상 · clone · `preflight`), **실행**(`NULLUS_LOCAL_DOMAIN` → `up --kind` → `setup-local-domain.sh --apply-hosts` → `smoke`), **첫 결과 확인**(기본 계정 로그인 · 클러스터 Connected · `stack-up --template=gitlab-argocd-v1 --wait` · 샘플 템플릿 Nullus Sample App — Backend 로 파이프라인 실행 · Argo CD `Synced`/`Healthy` 와 커밋 SHA 태그 이미지 · 실행 기록 `success`). 단계마다 "됐으면" 기대값을 적고, 스크립트와 실측 기록에서 근거를 찾은 실패 다섯 가지(포트 충돌 · `keycloak.nullus.local` 이름 해석 · 설치 정지와 Docker 자원 · GitLab 포트포워드 · `:bootstrap` 이미지)를 따로 모았다. 코드 블록에는 줄 끝 주석을 두지 않는다 — macOS 기본 zsh 는 `interactivecomments` 가 꺼져 있어 `#` 뒤가 명령 인자로 넘어간다. CloudBro OPEN PROJECT SEASON III 최종 발표의 Quick Start Guide 제출물이고, README 머리 링크와 설치 절 첫머리에서 연결한다.

- **3차 기술 검증 발표 장표(v0.4)를 문서 사이트에서 바로 본다** (`docs/presentations/Nullus_3차기술검증_발표장표_v0.4_배포용.html`, `website/stage.sh`, `website/mkdocs.yml`, `.github/workflows/docs.yml`): 장표가 발표 폴더에만 있어 저장소를 받아야 열 수 있었다. 발표자 노트와 편집 모드를 뺀 배포용 HTML 을 `docs/presentations/` 에 두고, `website/stage.sh` 가 빌드할 때 `presentations/stp3-v0.4.html` 로 복사한다(가이드와 같은 방식 — 사이트에 사본을 커밋하지 않는다). 시연 영상(mp4, 49.7 MB)은 올리지 않는다 — 장표가 같은 폴더에서 영상을 못 찾으면 유튜브를 그 시각으로 새 탭에 연다. `stage.sh` 는 복사 대상을 사이트 루트 기준 경로로 받도록 바꿨다. README 머리 링크와 문서 사이트의 시연 영상 링크(`README.md`, `website/mkdocs.yml`)를 2차 영상에서 3차 시연 영상(9:37, 10/28 녹화)으로 바꾸고 발표 장표 링크를 더했다 — 2차 장표·영상은 README 참고 문서에 남긴다.

- **업그레이드 번들을 화면 · API 로 등록하고, 스택의 업그레이드 실행 이력을 본다** (`internal/stack/{domain/upgrade_bundle.go,usecase/manage_upgrade_bundles.go,usecase/upgrade_stack.go,adapter/handler/upgrade_bundle_handler.go,adapter/handler/upgrade_handler.go,adapter/repository/postgres_upgrade.go}`, `cmd/api/main.go`, `web/src/features/admin/components/upgrade-bundle{s-panel,-register-modal}.tsx`, `web/src/features/admin/pages/stack-versions-page.tsx`, `web/src/features/stack/components/stack-version-upgrade-tab.tsx`, `docs/11_기능설계/Nullus_OSS_업그레이드_설계.md`, `website/docs/features/stack/{list,versions}{,.en}.md`): 검증된 업그레이드 경로(번들)는 마이그레이션에 없고 등록 화면도 없어 운영자가 설계 §12.4 의 SQL 로 `upgrade_bundles` 에 직접 넣어야 했고, 실행 목록 API 가 없어 `GET /stacks/{id}/upgrade-runs` 는 오류였다. 이제 관리 › **스택 버전 관리** 에 **업그레이드 번들** 탭(`/admin/stack-versions?tab=upgrade-bundles`)이 있다 — 번들 목록(경로 · 위험도 · 백업 · 고치는 CVE · 상태), **새 번들** 등록, 상태 변경(초안 · 폐기 예정 → 검증됨, 검증됨 → 폐기 예정, 어디서든 → 회수). **리허설 없이 실행 가능한 경로가 생기지 않는다** 는 원칙은 그대로다: 검증됨으로 등록하거나 올리려면 "이 경로를 실클러스터에서 리허설했다" 확인이 있어야 하고(없으면 400 `UPGRADE_BUNDLE_REHEARSAL_REQUIRED`), 확인 없는 번들은 초안으로 들어가 후보에 보이지 않는다. 회수는 끝이다 — 되살리려면 다시 리허설해 새로 등록한다. 도메인이 입력을 검사한다: 지원 도구(지금은 Argo CD)만, 대상 차트 버전은 출발보다 높아야, 저장소는 https · http · oci, CVE 는 `CVE-YYYY-NNNN`, 같은 ID · 같은 경로는 409. API: `GET · POST /api/v1/admin/upgrade-bundles`, `PATCH /api/v1/admin/upgrade-bundles/{id}/status`(admin 만, 감사 로그 `register_upgrade_bundle` · `change_upgrade_bundle_status`), `GET /api/v1/stacks/{id}/upgrade-runs`(최근 50건, 막힌 시도 포함). 스택의 **버전 업그레이드** 탭 아래에 **실행 이력**(시각 · 경로 · 상태 · 요청자 · 사유)이 붙고, 실행이 끝나면 함께 갱신된다. 로컬 E2E 가이드 15단계는 SQL 대신 이 화면으로 번들을 등록하고 실행 목록 API 로 확인한다.

- **AI 어시스턴트 — Nullus MCP 조회 도구를 조직이 고른 모델(Upstage · OpenAI · Anthropic · Gemini · 사내 서버)에 물려 화면에서 자연어로 묻고 답한다** (`internal/assistant/**`, `cmd/api/main.go`, `db/migrations/000108`, `web/src/features/assistant/**`, `docs/11_기능설계/Nullus_AI_어시스턴트_설계.md`, nullus-plan#94): MCP 서버(도구 9종)는 외부 AI 클라이언트가 stdio 로 붙는 도구 표면이라, 플랫폼 안에서 대화를 받아 모델에 넘기고 모델이 고른 도구를 실행해 되돌려 주는 쪽(에이전트 루프)이 없었다. 새 모듈 `internal/assistant` 가 그 루프다 — API 안에서 `internal/mcp` 서버를 요청마다 in-memory transport 로 띄워 **조회 도구 6종만**(변경 도구는 목록에 없다) 부르고, 도구의 API 요청에 **질문한 사용자의 인증 헤더**(`Authorization` · `X-User-*` · `X-Org-ID`)를 실어 RBAC 가 서버 한곳에 남는다. **벤더**: 프로토콜 둘(OpenAI 호환 Chat Completions · Anthropic Messages)로 Upstage(기본 `solar-pro4`) · OpenAI · Anthropic(기본 `claude-sonnet-5-5`) · Google Gemini(OpenAI 호환 엔드포인트 — Gemini 3 의 사고 서명 `extra_content` 를 다음 요청에 되돌린다) · OpenAI 호환 사내 서버(vLLM · Ollama, 키 선택)를 쓴다. **키 등록은 관리 화면**(관리 › AI 어시스턴트, `/admin/assistant`)에서 조직마다 — 공급자 · 모델 · 주소 · API 키, 키는 `ENCRYPTION_KEY` 로 암호화해 `assistant_settings`(000108)에 두고 끝 네 자리만 보인다. 비워 두면 저장된 키 유지 — **공급자와 주소가 둘 다 같을 때만**(주소만 바꿔 연결 테스트로 저장된 키를 다른 서버로 보내는 길을 막는다). 저장 전 **연결 테스트**, 저장 · 삭제 · 테스트는 감사 로그(키 원문 없음). 키를 복호화하지 못하면 화면이 다시 넣으라고 알린다. 관리자가 넣은 주소: `?` · `#` 거부, 리다이렉트 안 따름, 링크로컬(메타데이터) 차단, 오류는 공급자의 JSON 메시지만. Anthropic: 마무리 라운드도 도구 정의 + `tool_choice: none`, 응답 원본(thinking 블록 · 서명)을 다음 라운드에 그대로, `max_tokens` 16000 · `refusal` 처리, 주소의 `/v1` 허용. API: 사용자 `GET /api/v1/assistant/status` · `POST /api/v1/assistant/chat`(인증만), 관리 `GET · PUT · DELETE /api/v1/admin/assistant` · `POST /api/v1/admin/assistant/test`. 상한: 도구 라운드 6 · 라운드당 8회 · 질문당 20회 · 전체 55초(넘으면 504 `ASSISTANT_TIMEOUT` — 웹 앞단 nginx 60초보다 먼저) · 대화 20턴 · 한 턴 4,000자 · 도구 결과 12,000자(앞 1/3 · 끝 2/3 — 설치 로그는 끝에 실패 원인이 있다). 외부로 보내기 전에 토큰 · JWT · `glpat-` · AWS 키 · 개인 키 · `password=` 류를 가린다(가린 뒤 자른다). 대화는 저장하지 않는다. 화면: 오른쪽 아래 버튼 → 패널(추천 질문 · 사용한 도구 · 외부 전송 안내, 닫아도 대화 유지, 새 대화는 진행 중인 요청을 끊는다). **로컬 실측**: OpenAI 호환 가짜 모델로 실제 API · 실제 MCP 도구 · 복제 DB 를 끝까지 — 모델이 `stack_list` 를 골라 GitLab 스택을 찾아 답했고, 브라우저로 패널 확인. 벤더 실호출은 키를 등록한 뒤 확인한다. 문서: 기능 페이지 · 권한 표 · MCP 참고(한 · 영).

- **보안 대시보드 — 여러 스택 · 여러 앱의 보안 게이트 결과와 설치 OSS 취약점을 한 화면에** (`internal/observability/{domain/security_posture.go,usecase/get_app_security.go,usecase/get_stack_security.go,adapter/bridge/security_sources.go,adapter/handler/security_handler.go}`, `internal/cicd/{domain/secret_scan.go,domain/dependency_scan.go,usecase/sync_pipeline_runs_secret.go,usecase/sync_pipeline_runs_dependency.go,usecase/list_pipeline_security.go}`, `db/migrations/000106` · `000107`, `web/src/features/observability/pages/security-dashboard-page.tsx`, `web/src/components/layout/{nav-model.tsx,sidebar.tsx}`, `docs/11_기능설계/Nullus_Security_Dashboard_설계.md`, `website/docs/features/observability/security-dashboard{,.en}.md`, nullus-plan#65): SAST · 이미지 스캔 · 의존성 스캔 · 시크릿 탐지 · 설치 OSS 스캔이 각자 파이프라인 하나 · 스택 하나 단위로만 보여, 조직 전체에서 어디가 막혔고 무엇부터 고칠지 알 수 없었다. 사이드바 **관측성 › 보안 › 보안 대시보드**(`/observability/security/dashboard`, 사이드바를 3단으로 넓혔다)에서 본다.
  **두 축을 섞지 않는다** — 앱 탭(파이프라인 보안, 배포를 막는 게이트)과 설치 OSS 탭(스택 이미지, 막지 않는 보고)으로 가르고 숫자를 합치지 않는다. GitLab 이미지 하나가 CRITICAL 수십 건이라 합치면 앱 숫자가 묻힌다. 앱 탭은 앱 × 단계 넷(시크릿 → 의존성 → SAST → 이미지) 표를 **스택별로 묶어** 묶음 머리에 집계를 달고, 행을 위험순(시크릿 탐지 → 차단 → 판정 불가 → 경고 → 통과 → 단계 없음)으로 정렬하며 "문제 있는 것만" 을 기본으로 켠다. KPI 다섯(차단된 앱 · 시크릿 탐지 앱 · CRITICAL 보유 앱 · 판정 불가 앱 · 설치 OSS 조치 대상 이미지)은 취약점 건수가 아니라 **조치할 대상 수**로 센다 — 같은 베이스 이미지 CVE 가 앱마다 겹쳐 세지지 않게. 셀 상태는 여섯이고 판정 불가 · 기록 없음 · 미적용, 그리고 검사 대상 0 개로 통과한 의존성 스캔("대상 없음")은 초록으로 보이지 않는다. 설치 OSS 탭은 [CVE 대응 정책](docs/11_기능설계/Nullus_설치_OSS_CVE_대응_정책.md)의 등급을 이미지 단위로 센다(A 노출 · B 내부 · C HIGH 만) — admin · devops 만 보이고 API(`/observability/security/stacks`)도 그 둘만 받는다. 상세는 다시 만들지 않고 CI/CD 실행 기록(`/cicd/list?pipeline=&tab=history&run=`)과 스택 이미지 취약점 탭(`/stack/list?stack=&tab=image-scans`)으로 딥링크한다.
  **선행으로 채운 데이터 공백**: 의존성 스캔 · 시크릿 탐지는 CI 산출물만 있고 DB 에 아무것도 없었다. 실행 기록 동기화가 두 리포트를 읽어 `dependency_scan_results` · `secret_scan_results` 에 남기고(비밀값은 파싱하지도 저장하지도 않는다), CI/CD 실행 기록에도 두 요약이 붙는다. SAST 는 단계 실패 + 리포트 없음이면 error 를 남긴다(그동안 흔적이 없어 대시보드에서 실패가 가려졌을 것이다). 파이프라인 · 스택 단건 스캔 조회가 조직을 확인하지 않던 것도 막았다(다른 조직이면 404 — 신원 · 헤더가 없으면 다른 cicd 조회처럼 기본 조직으로 비교한다). 시크릿 탐지를 정책으로 끈 실행은 이제 빈 배열 대신 건너뜀 표식(`{"nullus_skipped":"policy_off"}`)을 리포트로 남긴다 — 빈 배열이면 나중에 정책을 켠 뒤의 동기화가 그 실행을 "통과" 로 기록한다. 이 표식은 새로 만들거나 정의를 갱신한(Refresh definition) 파이프라인부터 들어간다.
  **실측**: 복제 DB 에 이 브랜치 API 를 띄워 로컬 GitLab 스택(GitLab + Argo CD + SonarQube)의 실제 실행 산출물에서 gitleaks 리포트 3건을 읽어 기록했고, 대시보드 두 경로와 화면을 그 API 로 확인했다. 탐지 경로는 로컬 컨테이너로 만든 실제 gitleaks(탐지 2, 값 REDACTED) · trivy fs(minimist CRITICAL 1) 리포트로 파서 · 판정을 확인했다. 실제 CI 에서 시크릿이 탐지된 실행은 아직 돌려 보지 않았다.

- **설치 OSS CVE 대응 정책 — 등급 · 고지 · 검증된 업그레이드 기한** (`docs/11_기능설계/Nullus_설치_OSS_CVE_대응_정책.md`, `website/docs/features/stack/cve-response{,.en}.md`, nullus-plan#78): 스택이 설치한 OSS 의 CVE 를 누가 · 언제 · 무엇으로 대응하는지가 없었고, PRD 의 "CVE 24시간 내 패치" 가 Nullus 가 빌드하지 않는 상류 이미지까지 덮는 것처럼 읽혔다. 정책은 대상(설치한 모든 이미지 + 공용 구성요소 — 재사용한 것은 고지만), 탐지(24시간 재스캔 · 에어갭은 반입 DB 기준일을 밝힌다), 자동 1차 판정(수정판 × 심각도 × 외부 노출 → A~D)과 사람 2차 판정, 기한(A: 고지 24시간 · 검증된 업그레이드 7일 / B: 고지 24시간 · 30일 또는 다음 정기 릴리즈 / C: 분기 / D: 수정판이 나온 때부터 A · B 의 기한, 그 전엔 A · B 급이면 완화책 공지), 고지(`stack_cve_found` · 릴리즈 노트 `### Security` · 에어갭은 사내 SMTP), #70 과의 경계(번들의 `fixes_cves`)를 정한다. PRD · 기능목록 · 릴리즈 정책 §7.4 · 인프라 배포 설계의 "24시간 내 패치" 는 Nullus 자체 이미지의 약속이라고 밝히고 이 문서로 잇는다. 컨테이너 이미지 스캔 설계 §12.4 의 "에어갭은 스캔하지 않는다 · 공용 구성요소는 대상이 아니다" 를 고쳤다. 문서 사이트에 운영자용 페이지(한 · 영)를 더했다.

- **검증된 업그레이드가 이 스택에서 발견된 CVE 를 고치면 버전 업그레이드 탭이 먼저 보인다** (`internal/stack/{domain/upgrade.go,usecase/upgrade_stack.go,adapter/repository/postgres_upgrade.go,adapter/repository/postgres_stack_image_scan.go}`, `db/migrations/000105`, `web/src/features/stack/components/stack-version-upgrade-tab.tsx`, nullus-plan#78): 설치 이미지 스캔이 CVE 를 찾아도, 그것을 고치는 업그레이드가 있는지는 운영자가 릴리스 노트를 뒤져야 알았다. 이제 업그레이드 번들이 고치는 CVE 를 함께 싣는다(`upgrade_bundles.fixes_cves`, `000105` — 번들을 리허설해 `verified` 로 올릴 때 적는다). 업그레이드 후보 API 는 그중 **이 스택의 그 릴리스 이미지에서 지금 발견된 것**을 `fixes_found` 로 계산한다 — 설치 이미지 스캔 결과를 릴리스 이름으로 읽고, 업그레이드 대상이 아닌 공용 구성요소는 뺀다. 그 릴리스를 스캔한 결과가 있을 때만 `fixes_checked` 를 실어, 스캐너가 없거나 아직 스캔하지 않은 스택에 "이 스택엔 없다" 고 말하지 않는다(그때는 고치는 CVE 수만 보인다). 화면 행에 "이 스택에서 발견된 CVE N건을 고칩니다" 가 붙고 대화 상자에 그 CVE 목록이 나온다. 번들이 아무것도 적지 않았으면 말하지 않는다. 번들 등록 예시(OSS 업그레이드 설계 §12.4)에 `fixes_cves` 를 더했다. 스캔 결과를 읽지 못해도 후보 목록은 막지 않는다. 어떤 CVE 가 "검증된 번들로 고친다" 에 해당하는지는 대응 정책 문서(§6)의 경계를 따른다.

- **폐쇄망(에어갭) 설치도 설치 이미지를 스캔한다 — 내부 레지스트리 · 반입한 DB** (`internal/stack/{domain/image_scan.go,adapter/imagescan/scanner.go,usecase/scan_stack_images.go}`, `cmd/api/main.go`, `web/src/features/stack/components/stack-image-scans-tab.tsx`, nullus-plan#78): 에어갭 설치는 "외부 레지스트리에 닿지 못한다" 며 설치 이미지를 아예 스캔하지 않아, 폐쇄망 고객은 설치된 OSS 의 CVE 를 알 길이 없었다. 실제로 막던 것은 이름이었다 — 노드는 containerd 미러로 이미지를 받아 파드의 imageID 가 원래 레지스트리 이름(docker.io · quay.io …)이라, 스캔 Job 의 trivy client 가 그 이름으로 받으려다 실패한다. 이제 참조를 번들이 올린 경로로 바꾼다(`NULLUS_HELM_OCI_REGISTRY` 의 호스트 + 레지스트리 호스트를 뺀 경로 — `airgap/scripts/12-push-to-registry.sh` 의 규칙). plain HTTP 레지스트리를 허용하고(`TRIVY_INSECURE`), Java DB 도 같은 레지스트리의 미러에서 받는다. 서버 DB 는 이미 번들의 미러를 쓰고 있었다. 주기 재스캔도 에어갭에서 돈다. DB 가 반입한 날짜에 멈춰 있으므로 보고서에 `airgap` 을 싣고 화면이 "반입 뒤에 공개된 CVE 는 다음 반입 전까지 보이지 않는다" 고 밝힌다 — 화면은 이미 DB 날짜와 30일 지난 DB 를 표시했다. 스캔하지 않던 이유 `airgap` 은 만들지 않지만 옛 응답을 읽도록 남긴다.

- **설치 이미지 스캔이 스택 밖 공용 구성요소도 본다 — cert-manager · metrics-server · External Secrets** (`internal/stack/{domain/shared_cluster_resources.go,adapter/imagescan/scanner.go,usecase/scan_stack_images.go}`, `db/migrations/000104`, `web/src/features/stack/components/stack-image-scans-tab.tsx`, nullus-plan#78): 설치 이미지 스캔은 스택 네임스페이스의 파드만 봐서, 스택이 쓰는 클러스터 공용 구성요소(인증서 · 메트릭 · 시크릿 동기화)의 CVE 가 보고에도 고지에도 없었다. 이제 각 구성요소의 네임스페이스에서 릴리스 라벨(`app.kubernetes.io/instance`)로 파드를 골라 함께 스캔하고, 결과에 네임스페이스와 `shared` 를 남긴다(`000104`). 클러스터에 원래 있던 것을 재사용했어도 스택이 쓰므로 넣는다 — 설치 주체에 따른 패치 책임은 정책 문서에 적었다. 스택 네임스페이스에도 있는 digest 는 스택 것으로 남기고, 읽지 못한 구성요소는 건너뛴다. 화면 행에 **공용** 표시가 붙는다. External Secrets 의 네임스페이스는 domain 으로 옮겨 설치기와 계약 테스트로 묶었다.

- **설치 OSS 이미지에서 새 CVE 가 나오면 알림 채널로 고지한다 — 외부 노출도 판정한다** (`internal/stack/{domain/cve_findings.go,usecase/scan_stack_images.go,adapter/imagescan/exposure.go,adapter/repository/postgres_stack_image_scan.go}`, `internal/shared/notification/event.go`, `internal/notification/domain/events.go`, `db/migrations/000103`, `web/src/features/stack/components/stack-image-scans-tab.tsx`, nullus-plan#78): 설치 이미지 주기 재스캔(#262, 기본 24시간)은 결과를 화면에만 남겨, 설치한 GitLab · Harbor 에 새 CVE 가 떠도 누구에게도 알려지지 않았다. 이제 재스캔이 아직 알리지 않은 **수정판 있는 CRITICAL** 을 찾으면 조직의 알림 채널(#63)에 `stack_cve_found` 를 스택당 한 건으로 보낸다 — CVE 다섯 개까지 패키지(설치→수정 버전) · 이미지 · 노출 호스트를 싣고 나머지는 화면으로 보낸다. 수정판이 없는 것과 HIGH 는 보내지 않는다(할 수 있는 일이 없거나 화면 · 정기 점검으로 본다). **새것은 알린 기록으로 가린다**(`stack_cve_notices`, `000103`) — 처음엔 지난 스캔 결과로 가렸는데, 이미지 하나의 스캔이 실패하면 그 이미지의 취약점 행이 사라져 다음 스캔이 같은 CVE 를 다시 "새로 발견" 으로 알렸다(실클러스터: 이미지 34개가 실패한 스캔 다음 스캔이 이미 알린 44건을 재발송). 보내기 전에 기록을 선점해(`INSERT … ON CONFLICT DO NOTHING RETURNING`) API 레플리카 둘(차트 기본값)이 같은 결과를 보고도 한 번만 보낸다. 스택의 첫 고지는 지금 있는 것을 "첫 고지" 로 한 번 알린다 — 새 스택이면 설치 시점의 것, 이 기능 전에 설치한 스택이면 지금의 현황이다. 알린 기록을 읽지 못하면 건너뛰고 다음 스캔이 다시 본다. 보내지 못해도 스캔은 성공이고, 실패한 채널은 발송 이력에 남을 뿐 다시 보내지 않는다(받은 채널에 반복해 가지 않게) — 종료로 취소돼 못 보낸 것만 선점을 되돌린다. 처음 알린 시각은 대응 기한의 기준이라 바꾸지 않는다. **기동 직후 재스캔**: 주기 재스캔 타이머는 재시작 · 롤아웃마다 처음부터 다시 세어져 "24시간 안에 알린다" 를 지킬 수 없었다. 기동 직후 마지막 스캔이 주기보다 오래됐거나 없는 스택만 먼저 스캔한다. **노출 판정**: 스캐너가 스택 네임스페이스의 HTTPRoute → Service selector → 파드를 따라가, 게이트웨이로 클러스터 밖에 열린 이미지에 `exposed` 와 호스트 이름을 남긴다(`000103`). LoadBalancer · NodePort Service 가 고르는 파드도 노출이다 — 스택 게이트웨이의 Envoy 데이터플레인이 그렇게 열려 밖의 요청을 직접 받으므로 스택의 모든 라우트 호스트로 노출된 것으로 본다(그 밖의 것은 호스트를 모른다). 노출된 이미지의 CVE 가 있으면 알림 심각도가 `critical`, 아니면 `warning` 이고, 화면 행에 **외부 노출** 표시가 붙는다. Gateway API CRD 가 없으면 라우트로 열린 것만 모른다. 새 이벤트는 새 채널에서 기본으로 켜진다 — 이전에 만든 채널은 편집해 체크해야 받는다.

- **스택 오브젝트 스토리지를 S3 계약 뒤로 숨기고 SeaweedFS 를 고를 수 있게 했다 — MinIO 상용 전환 대응** (`internal/stack/domain/object_storage.go`, `internal/stack/adapter/helm/{object-storage-buckets.go,secret-provisioning.go,values.go,helm_step_metadata.go,orchestrator.go,service-monitors.go}`, `internal/stack/usecase/{install_stack.go,validate_compatibility.go,get_connection_info.go,delete_stack.go}`, `internal/shared/externalsecret/renderer.go`, `db/migrations/000101`, `airgap/`, `web/src/features/stack/**`, nullus-plan#88): MinIO 가 오픈소스 배포를 닫아(상용 AIStor) 스택 설치가 한 구현체에 묶여 있었다 — 소비자(GitLab)는 S3 만 쓰는데도 엔드포인트·자격 Secret·금고 경로·버킷 도구(mc)가 MinIO 이름으로 박혀 있어 구현체를 바꿀 자리가 없었다. 구현체마다 다른 것(설치 단계·릴리스·Service·자격 Secret 의 키·금고 경로)을 도메인의 표 하나(`ObjectStorageBackends`)로 모으고, GitLab 의 object_store · Container Registry · 버킷 부트스트랩 · 연결정보는 그 표에서 **S3 계약**(엔드포인트·액세스 키·시크릿 키·리전·path-style)만 받는다. 버킷은 벤더 CLI 대신 S3 `CreateBucket` 을 **curl `--aws-sigv4` 로 HTTP 로 직접** 만든다(200·409 는 성공, HEAD 200 까지 확인, 자격은 평문이 아니라 Secret 참조).
  두 번째 구현체로 **SeaweedFS**(Apache-2.0, 차트 4.48.0 · 이미지 `chrislusf/seaweedfs:4.48`, amd64·arm64)를 더했다. 설치 화면 Storage 탭의 Storage Provider 에서 고르고(새로 만들기에서는 스택 안에 세울 수 있는 MinIO · SeaweedFS 만 보인다), 템플릿이 고르면 Storage 탭에도 실린다(그동안 템플릿 값이 Storage 탭 기본값 `minio` 에 덮여 무시됐다). all-in-one 모드로 파드 하나에 master·volume·filer·S3 게이트웨이를 세우고, S3 신원 JSON 은 금고 값으로 ESO 가 렌더한다(원본 키도 남기려 `template.mergePolicy: Merge` 를 렌더러에 더했다). 데이터 볼륨은 Storage 탭 크기를 따르고, Prometheus 를 고르면 ServiceMonitor 와 대시보드를 켠다. ClusterRole 은 끈다(이름이 릴리스명 고정이라 두 번째 스택이 소유권 충돌로 막힌다). 차트가 SFTP 를 꺼도 keep 정책으로 만드는 `nullus-seaweedfs-sftp-secret` 은 helm uninstall 이 남겨 스택 삭제가 이름으로 회수한다(실측).
  **호환성 매트릭스는 이 칸으로 조합을 가르지 않는다** — 매트릭스마다 MinIO 로 적혀 있어 SeaweedFS 를 고르면 "호환 매트릭스 없음" 으로 배포가 막혔을 것이다. 서버(`withoutInterchangeableSlots`)와 화면 게이트가 같은 규칙으로 구현체 이름을 대조에서 뺀다. s3 · gcs 같은 클러스터 밖 제공자 이름은 지금처럼 대조한다. **기존 스택은 그대로다** — MinIO 쪽 Secret 이름 · 키 · 금고 경로를 바꾸지 않았고, 이름 없이 저장됐거나 알아보지 못하는 이름은 예전처럼 MinIO 를 세운다. 그 밖에 모니터링 OSS 목록·자원 계획(시드 `seaweedfs`)·연결정보·시크릿 회전 재시작·삭제 릴리스 목록·에어갭 차트 카탈로그 · installer values · 이미지 목록이 구현체를 안다. 설치한 뒤 구현체를 바꾸는 데이터 이전은 없어서 **다른 구현체가 이미 선 스택은 설치가 막는다** — GitLab 연결 Secret 을 다시 렌더하는 `provisioning_secrets` 앞에서 멈춘다(구현체 단계에서야 막으면 이미 늦다는 것을 실측에서 확인했다). 버킷은 HEAD 로 먼저 보고 없을 때만 만든다(외부 S3 는 있는 버킷에 대한 PUT 을 리전 문제로 거절할 수 있다), 모든 curl 에 시간 제한을 둔다. 설치 화면의 게이트웨이는 SeaweedFS 에 라우트를 만들지 않는다(화면이 없다 — 만들면 없는 서비스를 가리킨다).
  **로컬 실측**(kind-nullus-develop, Apple Silicon — SeaweedFS 파드는 aarch64 네이티브): 설치 코드 그대로(`Orchestrator.ExecuteStep`) GitLab CE 17.7 + GitLab Registry + SeaweedFS 스택을 세웠다 — 시크릿 평면부터 GitLab 차트까지 약 2분, GitLab 준비까지 약 7분. ESO 가 만든 신원 Secret(원본 키 + JSON, `Merge`)과 GitLab 연결 Secret 둘이 SeaweedFS 를 가리켰고, 클러스터 안에서 Generic 패키지 3MiB · 프로젝트 첨부 업로드/다운로드(Workhorse 직접 업로드)와 레지스트리 push/pull(2MiB 레이어 + manifest)이 내용 일치로 통과했으며 객체가 SeaweedFS 의 `gitlab-packages` · `gitlab-uploads` · `gitlab-registry` 버킷에 실제로 생겼다. **첫 설치는 버킷 단계에서 죽었다** — 스토리지 설치가 준비를 기다리지 않고 넘어오는데 curl Job 이 게이트웨이가 포트를 열기 전에 CreateBucket 을 불렀다(mc 시절에는 SDK 재시도가 가렸다). 엔드포인트 대기를 더한 뒤 빈 네임스페이스에 새로 세우자 버킷 단계가 24초 기다렸다 통과했다. MinIO(SILO)에도 같은 버킷 Job 을 두 번(만들기 · 이미 있음) 돌려 통과했다. 같은 스택을 MinIO 로 바꿔 설치하자 `provisioning_secrets` 에서 이유와 함께 멈추고 GitLab 연결 Secret 은 SeaweedFS 를 그대로 가리켰다. 스택 삭제 유스케이스로 세 스택을 회수하자 네임스페이스 · PVC · PV 가 남지 않았다.

- **문서 사이트를 영어로도 낸다 — 41쪽 전부 · 화면 캡처 42장 · 한국어와 짝이 맞는지 CI 가 본다** (`website/{mkdocs.yml,requirements.txt,check_i18n.py}`, `website/docs/**/*.en.md`, `website/docs/assets/screens/*.en.png`, `web/e2e/shots/{docs-shots.spec.ts,fixtures-en.ts}`, `.github/workflows/docs.yml`, `CLAUDE.md`, nullus-plan#93): 문서 사이트가 한국어뿐이라 해외에서 들어온 사람은 읽을 수 없었다(해커뉴스 홍보의 선결 과제). `mkdocs-static-i18n` 으로 영어판을 `https://cloud-nullus.github.io/nullus/en/` 에 세웠다 — 헤더의 언어 전환기로 오간다. **한국어가 원본이고 루트(/)에 그대로 둔다** — 지금까지 나간 링크가 그대로 산다. 영어판은 같은 자리의 `X.en.md` 이고, 화면 문구는 영어 UI 의 실제 문구(`en.json`)로 인용한다(앱 기본 언어가 영어다). nav 제목은 `nav_translations` 로 바꾸고, 메뉴 화면은 영어 사이드바 이름 그대로 쓴다.
  **화면 캡처도 영어로 찍는다.** `npm run shots:docs` 가 한 번에 `*.png`(한국어)와 `*.en.png`(영어)를 함께 찍고, 영어판은 본문의 그림 경로를 고치지 않아도 플러그인이 `.en.png` 로 바꿔 끼운다. 캡처 fixture 의 한국어 데이터(템플릿 설명 · 채널 이름 · 경보 요약 등 43개)는 `fixtures-en.ts` 가 영어로 바꿔 넣는다 — 표에 없는 한국어가 나오면 캡처가 실패해 영어 그림에 한국어가 조용히 남지 않는다. 영어 캡처도 한국어판처럼 팔레트 256색으로 줄여 5.4MB → 2.0MB 로 담았다.
  **앞으로 쓰는 문서도 두 벌이 기본이다.** `CLAUDE.md` 에 문서 사이트 규칙(같은 변경에서 영어판도 고친다 · 영어 UI 문구 인용 · 링크는 한국어 파일명 · 앵커는 영어 제목 · nav 번역 · 캡처 fixture)을 적었다. CI 의 `check_i18n.py` 가 짝 없는 페이지, **제목 구조나 그림 수가 어긋난 페이지**(한쪽에만 절을 더하면 걸린다), 번역 없는 nav 제목, 영어판 없는 캡처를 막는다. 번역에서 가장 깨지기 쉬운 다른 페이지의 제목 앵커는 `validation.anchors: warn` 으로 올려 `--strict` 가 잡게 했다. 검색 설정은 그대로다(`reconfigure_search: false`) — 영어판도 같은 토크나이저로 검색된다. 기여 안내 페이지에 두 벌 규칙을 적었다.
  번역하며 드러난 것: 영어 UI 의 앱 배포 화면 스택 선택 라벨이 `en.json` 에서도 `Stack 선택` 이었다 — `Select Stack` 으로 고쳤다. 시작하기의 "GitHub 호환은 다음 단계 과제" 경고는 템플릿에 GitHub + Argo CD · Gitea + Jenkins + Argo CD 조합이 이미 있어 홈 페이지 서술에 맞춰 고쳤다. 스택 목록의 "버전 업그레이드 탭은 아직 껍데기" 경고는 Argo CD 업그레이드가 들어온 뒤로 사실이 아니어서 지금 동작(Argo CD 만 · 리허설한 경로만 · 사전 점검 · 백그라운드 적용 · 자동 되돌리기)으로 다시 썼고, CI/CD 목록 Info 탭의 카드 수(다섯 → 여섯)를 바로잡았다. **영어 UI 에 하드코딩된 한국어가 아직 많다**(web/src 의 134개 파일, 약 600줄 — 스택 설치 화면의 호환성 게이트 메시지 · 네임스페이스 안내 등이 영어 캡처에도 찍힌다). 이번 변경 범위 밖이라 후속으로 둔다. `nullus --help` 의 명령 설명도 한국어다.

- **CI/CD 템플릿이 외부 원본을 새 저장소로 가져온다 — 전자정부 표준프레임워크 샘플 두 개** (`internal/cicd/{domain/template_source.go,port/source_archive.go,adapter/sourcearchive,adapter/scaffold/imported_source.go,usecase/provision_app_project.go,usecase/create_pipeline.go,adapter/handler/cicd_template_handler.go,adapter/repository/*}`, `internal/cicd/adapter/{gitlab,github}/client.go`, `db/migrations/000102`, `web/src/features/cicd/{pages/cicd-template-page.tsx,pages/developer-deploy-page.tsx,utils/template-source.ts}`, nullus-plan#91 · #92): 템플릿의 `git_repo_url` 은 스택에 묶인 파이프라인에서 쓰이지 않았다 — 플랫폼은 빈 저장소에 `app_type` 별 스캐폴딩만 커밋했고, 외부 저장소를 가져오는 길이 없었다. 이제 템플릿에 **원본**(`source`: 저장소 · 40자 커밋 SHA · 표시용 라벨 · 빌드 프로필)이 있으면 파이프라인을 만들 때 그 커밋의 파일을 GitHub codeload 에서 받아 **새 앱 저장소의 첫 커밋**으로 올리고, 그 위에 플랫폼 소유 파일(CI 정의 · `deploy/` · 시크릿 탐지 설정 · `NULLUS.md`)을 얹는다(#92 의 "자체 래퍼" — 파이프라인마다 만들던 스택 SCM 저장소가 그 자리다).

  **규칙**: fork 하지 않는다(GitHub → 스택 GitLab 불가, 공개 저장소 fork 는 private 불가) · 커밋 SHA 로 고정한다(태그는 다시 찍힌다 — eGov 웹 샘플 v4.3.0 은 2025-03 릴리스인데 2026-05 커밋을 가리킨다) · 원본의 다른 CI 정의(`.github/workflows/*` 등)와 `deploy/` 는 가져오지 않는다(우리 CI 와 겹쳐 돌고, Argo CD 가 `deploy/` 를 통째로 적용한다) · 원본 README 는 덮지 않고 안내는 `NULLUS.md` 에 둔다 · **원본을 따라가지 않는다** — 새 버전은 템플릿의 커밋을 올린 뒤 새로 만드는 파이프라인부터 들어오고, 파이프라인은 처음 가져온 원본을 `source_*` 열에 남긴다. 원본은 **새로 만든 저장소에만** 받는다 — 이미 있던 저장소에는 쓰지 않으므로 받지도 않는다(오프라인 설치에서 기존 저장소로 다시 만드는 길이 막히지 않게). 받기 · 검사 · 커밋 중 하나라도 실패하면 방금 만든 저장소를 지운다 — README 만 든 저장소가 남으면 같은 이름으로 다시 만들 때 스캐폴딩을 건너뛴다. 원본 호스트 쪽 실패(오프라인 · 사라진 커밋 · 한도 초과 · 403/429/5xx · 끊긴 응답 · 1000개/32MB 초과)는 `502 TEMPLATE_SOURCE_UNAVAILABLE`, 쓸 수 없는 원본(심볼릭 링크 · 지원하지 않는 호스트)은 `422 TEMPLATE_SOURCE_UNSUPPORTED`, 스택 없이 만들려 하면 `400 TEMPLATE_SOURCE_REQUIRES_STACK`. 템플릿 API 는 저장할 때 가져올 수 있는 주소인지 본다(지금은 `https://github.com/<소유자>/<저장소>`). 정의 갱신이 없어진 저장소를 다시 만들면 처음처럼 원본을 다시 가져온다.

  **빌드 프로필**: `spring-boot` 는 원본 Dockerfile 을 쓰고 없으면 Maven → `eclipse-temurin:17-jre` Dockerfile 을 쓴다(eGov 부트 샘플 v5.0.0 에는 Dockerfile 이 없다 — 그 뒤 main 에 생겼다). `maven-war` 는 늘 Maven → `tomcat:10.1-jdk17-temurin` 의 `ROOT.war` 로 바꾼다(원본 Dockerfile 은 미리 빌드한 WAR 를 복사해 CI 의 `docker build .` 로 돌지 않는다). 둘 다 readiness 를 TCP 로 보고(eGov 부트 샘플 v5.0.0 에는 actuator 가 없다) 메모리 768Mi · 1Gi 를 둔다. 원본이 없는 스캐폴딩의 매니페스트는 그대로다. 외부 원본의 글꼴 · 이미지가 깨지지 않도록 GitLab 커밋 API 와 GitHub Git Data API 가 **바이너리를 base64 로** 보내고(전에는 JSON 문자열로 실려 U+FFFD 로 바뀌었다) **실행 권한**(`mvnw` · `entrypoint.sh`)을 지킨다(Gitea contents API 는 파일 모드를 받지 않는다). GitLab 커밋의 기존 파일 조회가 트리 첫 페이지(100개)만 읽어, 디렉터리가 많은 저장소에서 있는 파일을 create 로 보내 커밋이 "already exists" 로 실패할 수 있던 것도 모든 페이지를 읽게 고쳤다.

  **시드**(000102): `egovframe-boot-sample-v1`(Spring Boot, Java Config) · `egovframe-web-sample-v1`(JSP, XML 설정), 둘 다 v5.0.0 · 내장 HSQLDB. MSA 템플릿은 넣지 않는다(2026-10-18 회의). 화면은 템플릿 카드에 **Source**(원본 저장소 · 버전 · 인터넷 필요)를, 앱 배포 화면에 "템플릿 원본을 가져옵니다" 안내를 보여 준다. 템플릿 API 는 `source` 를 받는다(수정에서 빼면 유지, `{}` 면 지움, 일부만 보내면 400 — 화면 폼은 다루지 않는다).

  **로컬 실측**(kind arm64, GitLab + Argo CD + SonarQube 스택, 사용자 API 를 건드리지 않는 하네스): 두 템플릿 모두 원본을 받아 한 커밋으로 올렸고(부트 157개 · 웹 149개 파일, 글꼴 SHA-256 이 원본과 같다) secret-scan · build(플랫폼이 만든 Dockerfile 두 종 모두 Maven 빌드 성공) · SAST · deploy → Argo CD Healthy 까지 갔다. 두 앱 모두 `/` 에서 eGov 게시판 목록(내장 DB 시드 행)을 돌려준다. 없는 커밋으로 만들면 저장소가 생겼다가 지워지고(조회 404) 파이프라인 · Argo CD Application 은 생기지 않았다. GitLab 17.7 이 `create` 액션의 `execute_filemode` 를 반영하는 것(100755)도 확인했다. 실측에서 찾은 다른 결함 두 개는 따로 고쳤다 — arm64 에서 스캐너 이미지에 Node.js 가 없어 JS/CSS 가 든 저장소의 SAST 가 실패하던 것, 한 네임스페이스의 둘째 앱이 첫 앱의 pull Secret 을 덮던 것.

- **설치된 Argo CD 를 검증된 경로로 업그레이드한다 — 사전 점검 · 백그라운드 적용 · 자동 되돌리기** (`internal/stack/{domain/upgrade.go,usecase/upgrade_stack.go,adapter/handler/upgrade_handler.go,adapter/helm/{chart_upgrade.go,argocd_upgrade_health.go},adapter/repository/postgres_upgrade.go}`, `internal/backup/adapter/repository/postgres_backup.go`, `db/migrations/000100`, `web/src/features/stack/components/stack-version-upgrade-tab.tsx`, 설계 `docs/11_기능설계/Nullus_OSS_업그레이드_설계.md` §12, nullus#253 을 이어받음 — 작성 @myhr1235): 스택 상세의 Version Upgrade 탭은 GitLab · Prometheus · Grafana 의 가짜 버전을 보여 주고 버튼은 "개발중" 토스트만 띄웠다. 이제 클러스터에 실제로 설치된 Argo CD 릴리스와, 리허설을 거쳐 `verified` 로 등록된 번들(출발 차트 → 대상 차트)만 보여 준다 — 경로가 없으면 "검증된 업그레이드 경로 없음"(최신이라고 말하지 않는다). 업그레이드는 대화 상자에서 사전 점검(스택 완료 · 진행 중 업그레이드 · 릴리스 상태 · 버전 경로 · 24시간 이내 복구 가능 백업 · Helm server dry-run) 결과와 해결 방법을 보고, 사유를 적어 시작한다. 적용은 **요청 밖 백그라운드**에서 `--atomic --wait` 로 하고, 워크로드 준비와 API 서버 이미지가 대상 버전인지 확인한다. 실패하면 직전 리비전으로 되돌리고 출발 버전으로 다시 확인하며, 그것도 안 되면 수동 개입 필요로 남긴다. 실패 처리는 릴리스의 지금 모양을 보고 정한다 — 건드리기 전에 실패했으면 `failed`(변경 없음), 이 실행이 만든 리비전일 때만 되돌리고, `pending-*` 처럼 확신할 수 없으면 되돌리지 않고 수동 개입 필요(다른 작업을 지우지 않는다). 같은 스택의 업그레이드는 하나만(레플리카 사이도 DB 가 가린다), 같은 `Idempotency-Key` 는 같은 실행(128자 이하, 다른 번들이면 422). 백그라운드는 API 프로세스 수명에 묶여 종료 때 취소된다(Helm `--atomic` 이 되돌림). 실행 중에는 1분마다 박동을 남기고, 박동이 5분 끊긴 실행만 수동 개입 필요로 닫는다 — 닫기와 상태 쓰기는 조건부라 닫힌 실행을 되살리지 않는다. 화면은 진행 중 실행 하나(DB)만 폴링한다. 실행 기록과 감사 로그(`start_stack_upgrade`)를 남긴다. 마이그레이션은 **번들을 넣지 않는다** — 리허설한 경로만 운영자가 등록한다(설계 §12.4). **로컬 실측**(kind, Argo CD 7.7.16): 7.7.22 로 약 1분 20초에 성공(설치 values 동일), 대상 버전을 틀리게 적은 번들은 상태 검사 실패 → 자동 되돌리기 → 출발 버전 재확인까지 갔다. 그 과정에서 찾은 **릴리스 목록 버그**도 고쳤다 — `ListReleases` 가 Helm `List.All` 을 켜고도 `SetStateMask()` 를 부르지 않아 `pending-*` 릴리스가 목록에서 빠졌다(Helm values 편집 화면도 같은 목록을 쓴다).

- **문서 사이트 — 기능별 설명과 사용법을 코드에서 뽑아 정리했다** (`website/**`, `.github/workflows/docs.yml`, `README.md`): 기능을 알아보려면 `docs/` 안의 md 108개를 직접 열어 봐야 했고, 그 문서들은 기획 시점 기준이라 구현과 어긋난 곳이 많았다. MkDocs Material 로 `https://cloud-nullus.github.io/nullus/` 에 문서 사이트를 세웠다 — 좌측 트리 · 상단 탭 · 검색 · 다크/라이트, 페이지 41개.

  **내용을 기획 문서가 아니라 코드에서 뽑았다** — 화면 목록·권한은 `web/src/app/routes.tsx`, 사이드바는 `nav-model.tsx`, 화면 이름은 `i18n/ko.json`, API 경로·역할은 Go 라우터 등록부, 환경변수는 `internal/shared/config/config.go`, 기본 데이터는 `db/migrations/`, 버전은 `go.mod`·`package.json`·CI 워크플로가 출처다. 구조는 시작하기(준비물·로컬 실행·E2E) · 기능(화면 19개 + 메뉴 없는 13개를 한 표에) · 역할별 사용법(Admin·DevOps·Developer) · 참고(권한 표·환경 변수·CLI·MCP·API·기여)다. `docs/50_운영/Nullus_로컬_E2E_가이드.html` 와 `docs/20_아키텍처/Nullus_백업복구_아키텍처.html` 는 사본을 커밋하지 않고 `website/stage.sh` 가 빌드할 때 가져온다.

  **검증 과정에서 코드와 문서가 어긋난 지점을 다수 찾아 코드 쪽을 적고, 문서에 그렇게 표시했다.** 설치 위자드는 "5단계" 가 아니라 순서 없는 **탭 10개**이고(화면 자체 부제도 아직 5단계라고 적는다), 스택 이력의 **롤백**은 프런트가 `version`·`preservePVC` 를 보내고 서버가 `versionId` 를 요구해 400 이 되며, 스택 버전의 **현재 스택 검증**과 **호환성 매트릭스 CRUD** 는 서버 조립·라우트 등록이 빠져 각각 400·404 다. **초대 링크**는 자리막음 응답이고 수락 라우트가 없으며, **Role Permissions 탭**은 localStorage 에만 저장되고, 조직 **Status·Slug** 는 수정 API 가 받지 않는다. **토큰 회전·승인·일시정지** 버튼은 상태 글자만 바꾼다. **모니터링 대시보드는 Prometheus 를 쓰지 않고**(kubeconfig 로 Kubernetes 직접 + `kubectl top` + kubelet stats) 차트의 시계열은 **브라우저가 5초마다 모은 표본**이라 새로고침하면 사라진다. **클러스터 연결 실패가 저장되지 않는다** — `connection_failed` 가 DB 타입에 없어 쓰기가 거부되고 행이 이전 상태를 유지한다. `.env.example`·`.env.dev`·`Makefile` 의 **`NULLUS_DB_*` 여섯 개와 `NULLUS_MINIO_*` 세 개는 코드가 읽지 않는다**(올바른 이름은 `NULLUS_DATABASE_*`). **CLI 의 `login`·`auth bootstrap` 은 미구현**인데 가이드와 MCP 오류 메시지가 그 명령을 안내한다. `README.md` 의 `Go 1.24+`(실제 1.26.1) · `PostgreSQL 18+`(CI 만 18, compose 17, 차트 16.7.21) · `Kubernetes 1.26+`(검증 대상 1.35.1, 차트에 `kubeVersion` 없음) 과 깨진 `./ROADMAP.md` 링크도 함께 고쳤다.

  배포는 `main` push 에서만 한다 — PR 에서는 `mkdocs build --strict` 로 빌드만 해, 리뷰 전 내용이 공개 사이트로 나가지 않고 nav 누락·내부 링크 깨짐은 CI 가 막는다. 한국어 제목의 앵커가 기본 slugify 에서 전부 깨져(비ASCII 를 버린다) `pymdownx.slugs.slugify` 로 바꿨다.

- **헤더 우측 상단에 피드백 버튼 — Nullus 이슈 페이지를 새 탭으로 연다** (`web/src/components/layout/header.tsx`, `web/src/components/ui/icon-button.tsx`, nullus-plan#67, 결정 기록 `docs/plans/2026-08-23-중간점검-피드백-백로그.md` §2): 인앱 피드백 위젯(좋아요/싫어요 · 화면 캡처 · 자체 DB · 관리자 열람)을 만들지 않고 `https://github.com/cloud-nullus/nullus/issues` 로 대체하기로 협의했다. 튜토리얼 버튼 옆의 피드백 아이콘이 이슈 페이지를 새 탭으로 연다(`rel="noopener noreferrer"`). 다른 사이트로 보내는 컨트롤이라 버튼이 아니라 링크이고, 겉모습은 아이콘 버튼 규격(`iconButtonClassName`)을 그대로 쓴다.

- **스택 심각 경보가 알림 채널로 온다 — 규칙을 쓰지 않아도** (`internal/observability/{domain/stack_alert.go,usecase/collect_stack_alerts.go,adapter/alertmanager,adapter/bridge,adapter/repository/postgres_stack_alert.go,scheduler}`, `db/migrations/000097`, `web/src/features/observability/pages/alert-history-page.tsx`, nullus-plan#87, 설계 `docs/11_기능설계/Nullus_스택_경보_전달_설계.md`): 스택마다 Prometheus 가 kube-prometheus-stack 기본 규칙(145개)을 평가하고 있었지만 그 경보는 아무 데도 가지 않았다(Alertmanager 수신자 `null`). 이제 플랫폼이 1분마다 스택 Alertmanager 의 활성 경보를 **API 서버 프록시로** 가져와(스택 쪽에 새 경로 · 웹훅 없음, 침묵 · 억제 존중) **심각(critical)** 경보를 기록하고 조직의 알림 채널로 보낸다 — 발생 · 4시간마다 다시 · 해제. 어디서나 뜨는 잡음(Watchdog, 컨트롤 플레인 수집 실패 `Kube*Down` · `etcd*`)은 뺀다. 수집은 레플리카 하나만 돈다(Postgres advisory lock). Alertmanager 에 닿지 못한 스택은 건너뛰고, **3분 동안 안 보여야 해제**한다 — Alertmanager 가 재시작하면 잠깐 빈 목록을 준다. 침묵 · 억제된 경보는 알리지 않되 해제하지도 않는다. 발송은 수집 뒤 동시에, 수집 ctx 와 따로 간다. 채널은 새 이벤트 `alert_fired` · `alert_resolved` 를 구독한다(새 채널 기본 켬, 기존 채널은 편집에서). **알림 이력 화면은 실제 스택 경보**(스택 · 대상 · 진행 중/해제 · 런북 · 라벨)를 보여 주고, 평가되지 않던 **알림 규칙 화면은 메뉴 · 라우트 · 투어에서 뺐다**(API 는 남김). **데모 이력**(알림 6 · 발송 4)은 000021 시드에서 빼고 000097 이 기존 DB 에서 지운다. `NULLUS_STACK_ALERT_INTERVAL`(기본 1m, `off`). **로컬 실측**: 리허설 PrometheusRule 의 심각 경보가 Prometheus 발생 2초 뒤 세 채널(Telegram · 메일 · Slack)로 갔고 경고 등급은 거르고, 규칙을 지우자 해제 알림이 갔다. 경보 발생 중 Alertmanager 파드를 지워도(빈 목록 약 1분 20초) 거짓 해제 · 중복 발생 알림은 0건이었다. **기존 알림 채널은 새 이벤트를 자동 구독하지 않는다** — 채널 편집에서 켠다.

- **알림 채널 — Telegram · 이메일(SMTP) · Slack 으로 백업 결과가 실제로 간다** (`internal/notification/**`, `internal/shared/notification/event.go`, `internal/backup/adapter/notify/channel_notifier.go`, `db/migrations/000096`, `web/src/features/admin/{api/notification-api.ts,components/notification-channel-dialog.tsx,pages/notification-channels-page.tsx}`, nullus-plan#63, 설계 `docs/11_기능설계/Nullus_알림_채널_설계.md`): 알림 규칙·채널 설정은 저장만 되고 아무것도 보내지 않았다(Slack/Email notifier 를 만드는 코드가 없었다). 관리 > **알림 채널**에서 조직의 채널을 등록하고 받을 이벤트를 고르면 그 채널로 간다 — 지금은 백업 실패(심각) · 부분 성공(경고) · 성공(정보, 기본 끔), 백업복구 설계 B3-3. 채널마다 **테스트 전송**이 있고, 모든 발송은 결과 · 시도 횟수 · 오류와 함께 **최근 발송**에 남는다.

  알림 모듈을 따로 두었다 — 생산자(백업)는 공개 계약 `sharednotify.Event` 만 내고 어느 채널로 갈지는 구독이 정한다. **비밀(봇 토큰 · 웹훅 URL · SMTP 비밀번호)은 `ENCRYPTION_KEY` 로 암호화해 저장하고 API 는 돌려주지 않는다**(힌트만). 000096 전에 설정에 평문으로 들어간 비밀은 API 시작 때 암호화해 옮긴다. 웹훅은 https 만, SMTP `starttls` 는 STARTTLS 가 없으면 보내지 않고(강등 없음) 인증은 TLS 위에서만 한다. 일시적 실패(네트워크 · 5xx · 429 · SMTP 4xx)만 3회까지 다시 보내고, 오류 문구에서 비밀을 지운다. 관리자 핸들러가 SQL 로 직접 하던 `/admin/notifications/configs`(조직 구분 없이 전부 · 웹훅 평문 반환)는 `/admin/notifications/channels` · `/test` · `/history` · `/events` 로 바꿨다. **로컬 실측**(Mailpit + 가짜 Telegram/Slack 수신기): 백업 성공은 구독한 두 채널로, MinIO 를 멈춰 일으킨 백업 실패는 세 채널 모두로 갔다. 없는 chat · 사라진 웹훅은 1회에, 닫힌 SMTP 포트는 3회(1초 · 2초) 뒤 실패로 남았다. 독립 리뷰가 찾은 것도 고쳤다 — SMTP 서버·계정을 바꾸면 비밀번호를 다시 받는다(저장된 비밀번호를 다른 서버로 보내게 만드는 길), 채널은 동시에 보내고 백업은 발송을 기다리지 않는다(느린 채널이 다른 채널과 이력을 지우던 것), 주소의 CR/LF 거절과 파싱한 주소로 쓰는 To 헤더, 복호화 못 한 행은 그 행만 표시, 원격 응답 본문은 알려진 오류 코드만 싣는다. 알림 규칙 평가 루프는 아직 없다(설계 §7).

- **스택 설치에서 "서드파티 의존성 취약점(SCA)" 을 고르면 파이프라인이 빌드 전에 락파일의 취약한 의존성을 막는다 — Trivy `fs`** (`internal/stack/{domain/sca.go,domain/config.go,domain/planning_plan.go,domain/tool_workload.go,adapter/helm/orchestrator.go}`, `internal/cicd/{adapter/scaffold/dependency_scan.go,adapter/scaffold/renderer.go,adapter/scaffold/jenkins_renderer.go,adapter/repository/postgres_stack_reader.go,adapter/provisioning,port,usecase}`, `web/src/features/stack`, `scripts/runbook_local.sh`, nullus-plan#79, 설계 `docs/11_기능설계/Nullus_의존성_취약점_스캔_설계.md`): 사용자 앱의 서드파티 의존성 취약점을 파이프라인에서 볼 길이 없었다(이미지 스캔이 이미지에 들어간 것만 본다). 설치 화면 Security 탭에 **서드파티 의존성 취약점 (SCA)** — 미선택(기본) · Trivy — 을 더했다. 고르면 GitLab CI · GitHub Actions · Jenkins 파이프라인에 `dependency-scan` 단계가 **빌드 앞에** 생겨 저장소의 락파일(package-lock.json · go.sum · requirements.txt · pom.xml 등)을 스택 Trivy 서버로 검사한다(`trivy fs --server`). 따로 설치하는 것은 없다 — **SCA 만 골라도 Trivy 서버가 서고**(`installing_trivy` 조건이 이미지 스캐너 또는 SCA), 둘 다 골라도 서버는 하나다(설치 목록·자원 계획·모니터링 목록도 같은 판단). 차단 기준은 이미지 스캔과 **같은 스택 정책**(차단 심각도·수정판 없는 것 제외·스캐너 장애 시 동작)이고, 예외는 저장소 `.trivyignore`, 리포트(`dependency-scan-report.json`)는 걸려도 산출물로 남는다. 락파일이 없으면 "검사 대상 0 개 — 락파일을 커밋하세요" 를 남기고 통과한다. 라이선스 검사·결과 화면은 후속(설계 §6).

  같은 변경이 **#316 의 빈칸 하나**를 메웠다 — 정책 푸시 대상(`readsScanPolicy`)이 이미지 스캔·SAST 단계만 알아, 시크릿 탐지만 있는 파이프라인은 `secret_detection` 을 경고·끄기로 바꿔도 기본값(차단)으로 돌았다. 이제 `SecretScan` · `DependencyScan` 도 정책을 받는다. 런북 `stack-up --security=sca` 로 템플릿에 없는 보안 도구를 더할 수 있다.

  **로컬 실측**(kind, GitLab + Argo CD, 기존 스택·파이프라인·앱을 지우고 SCA 만 골라 새로 설치, 설계 §5): Trivy 서버만 서고 SonarQube 는 없다. 스캐폴딩 앱(락파일 없음)은 "0 개" 로 통과해 배포까지 갔고, minimist 1.2.5 락파일을 커밋하자 `CVE-2021-44906`(CRITICAL)로 dependency-scan 이 실패하고 build · deploy 가 건너뛰어졌다. 1.2.6 으로 올리자 통과 → 배포 → Argo CD Healthy. 리허설에서 락파일 0 개일 때 개수 줄이 GitLab Runner 의 `pipefail` 에 걸려 잡이 죽는 것을 찾아 고쳤고, 스캔 스크립트 테스트 5종을 `set -euo pipefail` 로 돌리게 했다.

- **파이프라인이 이번 푸시의 커밋에서 시크릿 유출을 찾아 빌드 전에 막는다 — Secret Detection(gitleaks)** (`internal/cicd/adapter/scaffold/{secret_scan.go,renderer.go,jenkins_renderer.go}`, `internal/cicd/{domain,port,adapter/handler,adapter/repository,usecase}`, `db/migrations/000095`, `internal/shared/domain/runtime_images.go`, `airgap/`, nullus-plan#80, 설계 `docs/11_기능설계/Nullus_시크릿_탐지_설계.md`): 사용자 저장소에 커밋된 자격증명·토큰·키를 찾는 경로가 없었다. 이제 스캐폴딩이 GitLab CI · GitHub Actions · Jenkins 세 정의 모두에 `secret-scan` 단계를 **빌드 앞에** 넣는다(GitLab 은 stage 순서, GitHub 은 `build.needs`, Jenkins 는 stage 순서) — 시크릿이 든 소스로 이미지를 만들어 올리는 것부터 막는다. 범위는 **신규 커밋만**(`이전 커밋..HEAD`, 기준이 없으면 작업 트리)이고 모든 브랜치에서 돈다. 도구는 gitleaks(MIT, 멀티아치 `ghcr.io/gitleaks/gitleaks:v8.30.1` — 에어갭 번들에 등록). 탐지(exit 2)·스캔 실패(그 밖)를 가르고, 탐지 메시지는 "커밋을 지워도 이미 유출 — 즉시 폐기·회전" 을 먹인다. 리포트(`gitleaks-report.json`, 비밀값 가림)는 걸려도 산출물로 남는다.

  **정책**은 스택 스캔 정책의 새 열 `secret_detection`(block 기본 · warn · off, 000095) — `PUT /stacks/:id/image-scan-policy` 의 선택 필드, CI 변수 `NULLUS_SECRET_DETECTION`·`NULLUS_GITLEAKS_IMAGE` 로 푸시(이미지 스캔·SAST 와 같은 길). 스택에 설치하는 것이 없어 단계는 모든 파이프라인에 있고 끄는 것은 정책이다. **탐지 시점은 병행** — 스캐폴딩이 `.pre-commit-config.yaml`(같은 gitleaks·같은 버전)과 비어 있는 `.gitleaks.toml`(오탐 allowlist)을 처음 만들 때 함께 넣고 README 가 `pre-commit install` 을 안내한다. 두 파일은 정의 갱신이 덮어쓰지 않는다. 결정 근거(pre-receive 제외 · gitleaks vs trufflehog · 신규 커밋만)와 실측은 설계 문서에 있다. 새로 만들거나 정의를 갱신한 파이프라인의 단계 목록 맨 앞에 `SecretScan` 이 붙는다.

- **백업 키 자재 에스크로 런북** (`docs/50_운영/Nullus_백업_키_자재_에스크로_런북.md`, 백업복구 설계 §12.1-1, nullus-plan#85): 백업본이 있어도 키를 잃으면 복구할 수 없는 네 가지 — `ENCRYPTION_KEY` · 백업 봉인 키 · 스택 금고 unseal key · 목적지 자격증명 — 를 어디에 어떻게 보관하고(두 곳·분리·2인·지문 기록, CI secret 은 보관이 아니다), 설치 직후 어떻게 꺼내 넣고(§3), 어떻게 돌리고(봉인 키는 새 키 ID + 즉시 전체 백업, 옛 백업은 설정을 옛 키로 되돌려 연다 — 코드는 키 링이 없다; `ENCRYPTION_KEY` 는 회전 도구가 없어 모든 클러스터 재등록이 따른다), 잃었을 때 무엇까지 되살릴 수 있는지(봉인 키 분실이 유일하게 전부를 잃는 경우 — 스택 금고 unseal key 는 스택 백업이 Secret 으로 담고 있어 백업 + 봉인 키만 있으면 돌아온다)를 적었다. 분기 리허설 체크리스트에 키 지문 대조 항목을 더했다. 사용 가이드 §6 에서 링크한다.

- **릴리즈 이미지의 공급망 증적 — SBOM · provenance attestation · Trivy 스캔 게이트** (`.github/workflows/cd.yml`, `.github/workflows/image-scan.yml`, `.trivyignore.yaml`, `airgap/scripts/pre/generate-sbom.sh`, 릴리즈 정책 §7.4, nullus-plan#77): PRD 와 기능목록이 "제공 이미지는 Trivy 스캔 완료, CVE 24시간 내 패치" 를 완료 기준으로 약속했지만 저장소에 스캔 설정이 0건이었고, 릴리즈 이미지의 SBOM·provenance 도 없었다(buildx inline attestation 은 이미지 index 를 바꿔 kind load 를 막아 꺼 두었다). 이제 CD 가 네 이미지(API · Web · Jenkins · SonarScanner)를 푸시한 **digest** 로 syft SBOM(SPDX 2.3)을 뜨고 GitHub artifact attestation(Sigstore 서명)으로 SLSA provenance 와 SBOM 을 붙인다 — index 는 그대로라 kind load 가 그대로 되고 `gh attestation verify oci://… --owner cloud-nullus` 로 검증한다. 새 `scan-images` 잡이 네 이미지를 Trivy 로 스캔해 리포트(CRITICAL·HIGH, 수정판 있는 것만)를 JSON·code scanning 에 남기고, **릴리즈 태그에서는 수정판 있는 CRITICAL 이 하나라도 있으면 차트 게시·Release·배포를 멈춘다**(main 은 보고만). Release 에 `sbom-*.spdx.json` · `trivy-*.json` · `SHA256SUMS` 가 자산으로 붙고 본문에 검증 명령이 실린다. 예외는 `.trivyignore.yaml` 에 만료일·사유와 함께 적는다. attestation 단계는 Sigstore(Rekor) 시간 초과에 **한 번 다시 시도**한다 — 첫 실운영 런에서 그 시간 초과 하나가 이미지는 올라간 채 스캔·배포를 통째로 건너뛰게 했다. 두 번 다 실패하면 잡이 실패하고 `gh run rerun --failed` 로 복구한다.

  **"CVE 24시간 내 패치" 에 운영 정의를 줬다** — 탐지 채널(CD 스캔 + 매주 월요일 마지막 릴리즈 이미지 재스캔 `image-scan.yml`), 탐지 시각, 판정 주체, 기한(수정판 있는 CRITICAL 24시간 패치 릴리즈 · HIGH 다음 정기 릴리즈), 못 지킬 때의 기록. PRD 1.3 · 기능목록의 문장도 그 정의로 고쳤다. 에어갭 번들의 `generate-sbom.sh` 는 `SBOM_REQUIRED=1`(CI 기본)이면 syft 부재·SBOM 실패를 중단으로 처리한다 — 조용히 빠져 초록불로 나가던 길을 닫았다. 2026-10-12 기준선(수정판 있는 것): Web 0 · SonarScanner 0 · **API CRITICAL 11**(pgx 5.8.0 · grpc 1.72.2 · 동봉 helm/kubectl/migrate 바이너리의 옛 Go 표준 라이브러리) · **Jenkins CRITICAL 13**(Debian perl) — 다음 태그 전에 고쳐야 게이트를 지난다(릴리즈 정책 §13-15).

- **AI 어시스턴트용 MCP 서버 v1 — `nullus mcp serve`** (`internal/mcp`, `internal/cli`, nullus#279): AI 어시스턴트(Claude Code 등 MCP 클라이언트)가 Nullus 를 조회·조작할 tool 표면이 없었다. 공식 `modelcontextprotocol/go-sdk` + stdio 로 읽기 tool 6종(`stack_list` · `stack_status` · `cluster_list` · `template_list` · `compat_check` · `stack_logs_tail`)을 기본 제공하고, 변경 tool 3종(`stack_deploy` · `stack_rollback` · `pipeline_deploy`)은 `--allow-write`/`NULLUS_MCP_ALLOW_WRITE` 옵트인 시에만 등록한다 — 미허용이면 list_tools 에 아예 나타나지 않는다. **시크릿은 tool 인자로 받지 않는다.** SCM PAT 는 `NULLUS_SCM_TOKEN` env 에서 읽어 deploy 본문(`source_control.personal_access_token`)으로만 주입하고 — 생성 본문은 평문 JSONB(`stacks.config`)로 저장되기 때문 — 읽기 응답의 kubeconfig 등 시크릿성 키는 제거 후 반환한다. stdout 은 프로토콜 전용이며 배너·버전 스큐 경고는 stderr 로 나간다. 사용법은 `docs/20_개발가이드/Nullus_MCP_사용_가이드.md`.

- **설치 로그 최근 N줄 REST 조회 — `GET /api/v1/stacks/:id/deploy/logs/tail`** (`internal/stack`): 설치 로그는 WS 스트림(`/deploy/logs`)뿐이라 연결을 붙들 수 없는 자동화 클라이언트(CLI·MCP)가 읽을 경로가 없었다. `port.LogStreamer.Tail` 이 최근 N줄(기본 100)을 WS 재생과 같은 오름차순으로 돌려준다 — 이 프로세스가 스트리밍한 배포는 메모리가 진실이고 재시작 뒤에만 저장소에서 읽는 규칙도 Subscribe 와 같다.

- **플랫폼 전체 — 플랫폼 + 조직의 모든 스택 — 를 한 세트로 백업하고 되돌린다** (`internal/backup/{domain/backup_set.go,usecase/run_backup_set.go,usecase/run_restore_set.go,adapter/bridge/stack_lister.go,adapter/handler,scheduler,wiring.go}`, `db/migrations/000093`, `cmd/api`, `web/src/features/admin`, 백업복구 설계 §6.7): 한 실행은 플랫폼 하나 또는 스택 하나만 담는다 — 스택의 리소스·볼륨은 그 스택의 클러스터에서 뜨고 금고는 스택마다 있어서다. 그래서 스택이 둘 이상인 조직은 "플랫폼 전체" 를 뜰 수단이 없었다(`full` 은 플랫폼 + 스택 **하나**). 이제 `POST /admin/backups/sets`(`confirm: "all"`)가 플랫폼 `platform_only` 실행 하나 + 설치 완료 스택마다 `stack_only`(+ 금고) 실행 하나를 같은 `set_id`(`backup_runs.set_id`, FK 없음 — 이력 테이블 원칙)로 묶어 뜬다. 멤버 하나가 실패해도 나머지는 계속 뜨고 세트 상태는 파생이다(모두 성공 `succeeded` · 섞이면 `partial` · 모두 실패 `failed`). `GET /admin/backups/sets/:id` 가 멤버와 상태를 준다. 화면(관리 → 백업)의 대상에 **전체 — 플랫폼 + 모든 스택**이 생겼고(확인 문구 `all`), 세트의 실행은 목록에서 같은 `세트` 꼬리표를 단다.

  **세트 복구**(`POST /admin/restores/sets`, `confirm` = 세트 ID)는 플랫폼 멤버를 `platform_only` 로 먼저, 그 다음 스택 멤버를 ID 순으로 `stack_only` 로 되돌린다 — 네임스페이스는 백업 매니페스트의 `namespace`(이번에 담기 시작)에서 읽는다. 스택 복구는 플랫폼 DB 의 스택 기록으로 클러스터에 붙으므로 **플랫폼 복구가 실패하면 거기서 멈추고**(스택은 건드리지 않는다), 스택 하나의 실패는 다른 스택을 막지 않는다(`409` + `failed[]`). 백업이 실패해 산출물이 없는 멤버는 `skipped[]` 에 남기고 건너뛴다. 이를 위해 **`stack_only` 복구도 스택 금고에 KV 를 import 한다** — 금고는 스택 데이터인데 전에는 `full`·`platform_only` 만 되돌려, 세트의 스택 멤버가 금고 없이 돌아올 뻔했다. 스케줄은 `backup.schedule.all_stacks: true` 로 주기마다 세트를 뜬다 — 스택이 늘어도 설정을 고칠 필요가 없다. 세트는 "같은 시각" 이 아니라 "같은 묶음" 이다 — 멤버는 차례로 뜬다(설계 §6.7 한계).

  **실환경 리허설(kind 두 클러스터 — GitLab 스택 39 파드 + lite 스택 24 파드)에서 전 과정을 확인했다**(설계 §10.2.5): 세트 백업 137초(실행 3, 1.4 GB) → 두 스택 제품 삭제(72초 뒤 두 클러스터 완전 회수) → 세트 복구 323초(복구 3 모두 succeeded, 클러스터마다 cert-manager · metrics-server 재설치) → 내부 CA sha · CRD · 스택 기록 · 앱 네임스페이스 전부 백업 전과 일치. 리허설이 결함 하나를 드러냈다 — 한 멤버의 **금고 KV import 가 끝내 실패했는데 복구 응답은 `succeeded` 뿐**이었다(로컬 제약: 두 스택이 같은 접근 도메인을 써 호스트 API 가 두 금고를 하나로 본다). 이제 복구 기록의 `integrity_report.vault_import`(`imported` · `attempts` · `error`)에 결과가 남고, import 오류는 경로 목록 뿐 아니라 **원인**(`connection refused` 등)을 함께 말한다(`internal/backup/adapter/openbao`). 금고 import 실패는 복구를 실패로 만들지 않는다 — 데이터는 되돌아왔고 금고만 다시 채울 수 있다.

- **마지막 스택을 지운 클러스터로의 복구가 cert-manager · metrics-server 를 스스로 다시 세운다** (`internal/stack/usecase/ensure_shared_components.go`, `internal/backup/{port,usecase/run_restore.go,adapter/kube/shared_resources.go,wiring.go}`, `cmd/api`, 백업복구 설계 §11.3 Q16): 제품에서 클러스터의 마지막 스택을 지우면 공용 컨트롤러까지 회수되는데(#284), 컨트롤러는 설치물이라 백업이 담지 않아 복구가 `cert-manager 가 설치돼 있지 않습니다` 로 멈추고 운영자가 차트를 손으로 먼저 깔아야 했다. 이제 복구가 스택 설치기의 같은 단계(`installing_cert_manager` · `installing_metrics_server`)를 스택 ID 없이 불러 컨트롤러를 세운 뒤 공용 자원(Gateway CRD · GatewayClass · ClusterIssuer · Certificate)을 되살린다 — 설치와 복구가 한 코드로 같은 결과를 내고, 설치기는 이미 있으면 다시 쓰므로 다른 스택이 쓰는 클러스터에서도 안전하다. cert-manager 실패는 볼륨을 건드리기 전에 복구를 멈추고, metrics-server 실패는 경고로 남긴다(`integrity_report.shared_components`).

  **CA Secret 을 컨트롤러보다 먼저 둔다.** 설치기의 cert-manager 단계는 끝에 내부 CA 를 부트스트랩하는데, 그때 Secret 이 있으면 발급 정보가 맞는 옛 키를 채택하고 없으면 **새 키를 발급**한다 — 새 키가 생긴 뒤에는 없을-때만-만들기가 옛 키를 되살릴 수 없어 도구들이 신뢰하는 CA 가 백업 때와 달라진다. Secret 은 CRD 가 필요 없으니 `ApplySharedSecrets` 가 네임스페이스와 Secret 만 먼저 만들고, 나머지는 컨트롤러가 선 뒤 `ApplyShared` 가 만든다. 모듈 경계는 지켰다 — 백업은 포트(`SharedComponentsEnsurer`)만 알고 스택 모듈이 구현해 `cmd/api` 가 잇는다(게이트웨이 주소 재설정과 같은 길).

  **실환경 리허설(kind, GitLab + Argo CD + SonarQube, 42 파드)에서 전 과정을 확인했다**(백업복구 설계 §10.2.3): 백업(정지 창 73.7초, 11 산출물 1.05 GB) → 제품 API 로 마지막 스택 삭제(73초 뒤 네임스페이스 · cert-manager · GatewayClass · CRD 25 · 내부 CA · metrics-server 모두 회수) → full 복구 94.8초(CA Secret +4초 → cert-manager Ready +14초 → ClusterIssuer · CRD · metrics-server +25초 → PVC · 볼륨 · 리소스) → 지문 16/16 일치(내부 CA 키 · 접근 도메인 인증서 · GitLab HEAD · Argo CD Application · 앱 이미지 태그). 같은 리허설이 아래 Fixed 의 결함 4건(이력 FK · ESO CRD 삭제 · 모니터링 CR · Certificate 덤프 누락)을 드러냈고, 로컬 E2E 가이드 부록 C 의 해당 제약을 지웠다.

- **스캐너 이미지가 파이프라인 정의를 다시 쓰지 않아도 따라온다** (`internal/cicd/port/scan_policy_vars.go`, `internal/cicd/adapter/scaffold/{renderer,image_scan}.go`, `internal/shared/domain/runtime_images.go`): 플랫폼이 이미지를 올려도(#301 의 멀티아치 sonar-scanner) 정의 파일에 리터럴로 박힌 파이프라인은 "CI 정의 갱신" 전까지 옛 이미지를 썼다. 이제 Trivy CLI · sonar-scanner 이미지를 스캔 정책 변수(`NULLUS_TRIVY_IMAGE` · `NULLUS_SONAR_SCANNER_IMAGE`)와 함께 민다 — 스택 정책을 저장하거나 파이프라인을 만들·갱신할 때 전 파이프라인에 밀린다. **GitLab** 은 프로젝트 변수가 `.gitlab-ci.yml` 전역 `variables:` 보다 앞서므로 정의를 다시 쓰지 않아도 다음 실행부터 새 이미지다(스캐폴딩은 이미 `$NULLUS_*_IMAGE` 로 참조한다). **GitHub Actions** 워크플로는 컨테이너 이미지를 `${{ vars.NULLUS_*_IMAGE || '기본값' }}` 으로 쓴다 — 이 변경 뒤 만들거나 갱신한 워크플로는 리포 변수를 먼저 보고, 한 번도 밀리지 않은 리포는 파일의 기본값을 쓴다. **Jenkins** 파드 템플릿은 정적이라 정의 갱신이 답이다. Trivy CLI 이미지 상수는 공용 도메인(`TrivyCLIImage`)으로 옮겨 정책 푸시와 스캐폴딩이 같은 출처를 본다(에어갭 번들에는 Trivy 차트가 같은 태그를 이미 싣는다).

- **파이프라인 실행마다 SAST 결과(Quality Gate 판정·걸린 조건·지표)를 남기고 실행 기록에 보여준다** (`internal/cicd/{domain,adapter/scaffold,adapter/repository,adapter/handler,adapter/provisioning,usecase,port}`, `cmd/api`, `db/migrations/000090`, `web/src/features/cicd`, nullus-plan#64): 실행 기록의 SAST 단계 상태만으로는 무엇에 걸렸는지, 경고 정책이 통과시킨 실패인지, 분석기가 죽어서 실패한 것인지 알 수 없었다. 이제 CI/CD 목록 → History 의 실행마다 SAST 판정(통과·경고·차단·분석 실패)이 붙고, 실행을 고르면 통과하지 못한 조건(예: 새 이슈 1 — 기준 > 0)·지표(취약점·버그·보안 핫스팟·코드 스멜·커버리지·중복·코드 줄 수)·SonarQube 링크가 보인다. `GET /pipelines/:id/sast-results` 가 같은 것을 내준다(Security Dashboard #65 의 입력).

  **결과는 CI 잡이 남기고 플랫폼이 읽는다** — 이미지 스캔(Trivy 리포트)과 같은 길이다. `sast` 잡이 분석 뒤 스캐너가 남긴 작업(`ceTaskId`)으로 **이번 분석의** 판정(`api/qualitygates/project_status?analysisId=`)과 프로젝트 지표(`api/measures/component` — 분석을 고를 수 없어 최신 값이다. 분석이 겹치지 않으면 이번 것과 같다)를 읽어 `sast-report.json` 을 산출물로 남긴다(게이트에 걸려도 남긴다, CI 3종). 플랫폼 API 는 클러스터 밖에서 돌 수 있어 SonarQube 에 닿는다는 보장이 없고, 분석 토큰은 잡 안에만 있다 — 분석 토큰으로 이 둘은 읽히고 `project_analyses`·`ce/activity` 는 403 이다(실측). 분석하지 못했으면 지표를 읽지 않는다(지난 분석의 지표가 이번 것으로 보인다). JSON 이 아닌 응답(200 으로 온 로그인 화면 등)은 버린다 — 그대로 실으면 리포트가 깨져 종료 코드까지 잃는다. 이 줄은 덤이라 조회가 실패해도 단계의 판정을 바꾸지 않는다. 토큰은 curl 인자가 아니라 표준입력 설정(`-K -`)으로 넘기고 트레이스를 끈다 — Jenkins 는 `sh -xe` 로 돌고 토큰이 가려지지 않는다. 명령에 역슬래시를 쓰지 않는다(Jenkinsfile 의 `sh '''…'''` 는 Groovy 문자열이다).

  **판정은 파이프라인 관점이다.** 단계 결과에는 정책이 섞여 있어(경고 정책이면 게이트 실패도 성공, 장애 허용이면 분석 실패도 성공) 리포트의 스캐너 종료 코드로 가른다 — 0 통과, 3 은 단계가 성공했으면 경고·실패했으면 차단, 그 밖은 분석 실패(`error`, 장애 허용 정책이 통과시켰어도 통과로 적지 않는다). **리포트를 읽은 실행만 남긴다** — 리포트를 남기기 전에 만든 파이프라인의 실패를 차단으로 적으면 분석기 장애가 "보안 문제로 막힌 배포" 로 보인다. 그 실행은 단계 상태만 보인다. 끝난 단계는 다시 내려받지 않되, 단계 시작 시각이 바뀌었으면(GitLab Retry · GitHub Re-run) 다시 읽는다 — 장애로 `error` 가 남은 실행을 고쳐 다시 돌리면 판정이 바뀐다. 읽지 못하면 다음 동기화 때 다시 읽는다. 저장은 요약·판정·위치만이다(`sast_results`, 이슈 원본은 SonarQube 가 갖는다). 지표는 NULL 을 허용한다 — 0 은 "문제 0건" 이다.

  **SonarQube 링크는 스택의 공개 주소로 만든다** (`https://sonarqube.<접근 도메인>/dashboard?id=<프로젝트>`). 스캐너가 남기는 주소는 스캐너가 붙은 클러스터 내 주소라 브라우저에서 열리지 않는다 — 서버에 공개 주소 설정(`sonar.core.serverBaseURL`)이 있어도 그랬다(실측). 공개 주소를 모르는 스택이면 클러스터 내 주소를 링크로 남기지 않는다. GitLab·Jenkins 링크와 같이 https 로 만든다 — TLS 없이 연 스택에서는 링크가 열리지 않는다(같은 제약).

  로컬 E2E(kind + GitLab + Argo CD + SonarQube, 실제 플랫폼)에서 새 파이프라인으로 확인했다 — 첫 실행은 `pass`(Quality Gate OK, 취약점 2·코드 줄 81), `eval` 을 넣은 커밋은 `block`(조건 `new_violations` 1, deploy skipped), 정책을 warn 으로 바꾼 커밋은 `warn`(배포됨). 화면에서 세 판정과 상세(걸린 조건·지표·링크)를 확인했다.

- **파이프라인이 스택의 SonarQube 로 소스를 정적 분석하고 Quality Gate 로 배포를 막는다** (`internal/cicd/{adapter/scaffold,adapter/sastcreds,adapter/provisioning,adapter/repository,usecase,domain,port}`, `internal/stack/adapter/helm`, `internal/shared/domain`, `db/migrations/000088`, nullus-plan#64): 스택에 SonarQube 가 있으면 GitLab CI·GitHub Actions·Jenkins 파이프라인에 `sonar-scanner` 단계(`SAST`)를 만들고, 배포는 그 단계를 기다린다. `sonar.qualitygate.wait=true` 로 Quality Gate 판정까지 기다린다 — 없으면 스캐너는 결과만 올리고 성공으로 끝난다. 분석은 소스만 보므로 빌드를 기다리지 않고 바로 돈다.

  **기본은 차단, 스택 정책으로 경고.** Trivy 이미지 스캔 정책(`/stacks/:id/image-scan-policy`)에 `sast_on_gate_failure`(`block`·`warn`)를 더했다. 플랫폼이 `NULLUS_SAST_ON_GATE_FAILURE` 로 싣고(Jenkins 는 `nullus-scan-policy` ConfigMap), 스크립트가 종료 코드로 가른다 — sonar-scanner 는 Quality Gate 실패에 3, 서버에 닿지 못하면 1 로 끝난다(실측). 3 은 정책(차단·경고)을 따르고, 그 밖의 실패(SonarQube 장애·인증 실패)는 이미지 스캔과 같은 `on_scanner_unreachable` 을 따른다 — 경고 정책이 분석 실패까지 덮지 않는다. 필드를 보내지 않는 옛 클라이언트는 저장된 값을 그대로 둔다.

  **분석 토큰은 스택 설치가 발급한다.** `provisioning_sonarqube` 가 클러스터 안 Job 으로 분석 전용 토큰(`GLOBAL_ANALYSIS_TOKEN`, 이름 `nullus-ci`)을 발급해 스택 OpenBao(`security/sonarqube/analysis-token`)에 두고, 파이프라인을 만들 때 cicd 가 그 값을 읽어 시크릿 변수 `SONAR_TOKEN` 으로 건다(GitLab masked, GitHub 시크릿, Gitea·Jenkins 는 파이프라인 Secret). 플랫폼 API 가 SonarQube 에 닿지 않아도 된다. 토큰은 Job 의 표준 출력에 싣지 않는다 — 스택에 로그 수집(OTel agent → Loki)이 있으면 파드 로그가 보관되므로, 파드 안 파일에 두고 오케스트레이터가 `kubectl exec` 로 읽은 뒤 Job 을 지운다(읽기 전에 죽어도 `activeDeadlineSeconds`·`ttlSecondsAfterFinished` 로 정리된다). 다시 돌려도 토큰을 새로 만들지 않는다. OpenBao 에 값이 없을 때(경로 없음·빈 값)만 새 이름(`nullus-ci-<시각>`)으로 하나 더 발급하고 이전 토큰은 폐기하지 않는다 — 기존 파이프라인 변수의 사본이 계속 동작한다. OpenBao 를 읽지 못한 것(봉인·장애)은 값을 잃은 것과 구분해 단계를 멈춘다. 토큰을 못 구하면 파이프라인 단계는 두고 `SONAR_TOKEN` 을 사람이 채울 변수로 알린다.

  GitLab 의 분석 잡은 배포와 같은 기본 브랜치에서만 돈다(Community Edition 은 브랜치 분석이 없어 기능 브랜치 결과가 같은 프로젝트를 덮는다). GitHub 컨테이너 잡은 `--user root` 로 돈다 — 스캐너 이미지가 비루트라 `actions/checkout` 이 작업 디렉터리에 쓰지 못한다. 컴파일 결과물 없이 소스만 분석해도 Java 분석은 통과한다(SonarQube 26.9 · scanner 12.2 실측).

  로컬 E2E(kind + GitLab + Argo CD + SonarQube, 실제 플랫폼)에서 확인했다 — 설치가 `nullus-ci` 토큰을 발급하고 발급 Job 을 지운다. 파이프라인을 만들면 단계가 `Build·SAST·Deploy` 이고 `SONAR_TOKEN`(masked)과 정책 변수가 등록된다. 첫 실행은 build·sast·deploy 모두 성공(SonarQube 에 프로젝트 생성, Quality Gate PASSED). `eval` 을 넣은 커밋은 sast 가 "차단 정책" 으로 실패하고 deploy 가 skipped 다. 정책을 warn 으로 바꾸면(플랫폼이 파이프라인 변수로 즉시 반영) 같은 코드가 "경고 정책에 따라 통과" 로 deploy 까지 간다. 화면으로 만든 파이프라인도 같은 단계를 갖는다.

  스택 정보(`StackSummary`)에 SonarQube 주소를 더했다(외부 SonarQube 는 제외). 주소 규칙과 토큰 경로는 `internal/shared/domain` 이 갖는다.

- **설치 화면에서 SonarQube(SAST)를 고를 수 있다** (`web/src/features/stack`, `web/src/features/cicd`, nullus-plan#64): 백엔드는 `security.sast` 슬롯과 설치 단계를 갖고 있었지만 화면에 고를 칸이 없어 템플릿 밖에서는 도달할 수 없었다. Security 탭에 Static Analysis (SAST) = SonarQube 를 두고, 템플릿·Golden Path 의 보안 도구를 마법사에 채우고, 템플릿 편집기에서 SAST 칸을 고를 수 있게 했다.

  보안 도구를 **설치 목록에 넣었다** — 빠져 있으면 화면이 만든 게이트웨이(서버 기본값을 대신한다)에 `sonarqube.<도메인>` 라우트가 없어 주소가 열리지 않고, 그 주소가 SAML ACS 라 Keycloak 로그인도 실패한다. 같은 목록이 자원 계획(분석 수/일·프로젝트 수, Go `PlanningOptionDefs` 와 같은 값)과 helm 자원 오버라이드(`installing_sonarqube`·`installing_trivy` 의 `resources`)에도 쓰인다. Trivy 는 화면이 없어 게이트웨이로 열지 않는다(서버와 같다). 호환성 게이트는 서버(`stackConfigToCategoryMap`)처럼 보안 도구를 매트릭스 대조에서 뺀다 — 넣으면 보안 칸이 있는 몇몇 템플릿 밖에서는 고르는 순간 "일치하는 매트릭스 없음"으로 막힌다. DB 를 외부 연결로 고른 스택에 SonarQube 를 고르면 저장·배포 전에 막는다(백엔드는 앞 단계를 다 깐 뒤 `installing_sonarqube` 에서야 거부했다).

  버전 표에 Trivy·SonarQube 를 넣어 고른 버전이 `1.0.0` 으로 보이던 것을 고쳤고(`connection.go` 와 대조하는 테스트에 묶었다), en/ko 에 두 도구의 설명을 넣어 영어 화면에 한국어 설명이 뜨던 것을 고쳤다. OSS 자원 기본값 화면은 두 도구를 Artifacts 대신 Security 로 분류한다.

- **SonarQube 가 Keycloak 으로 로그인한다 (SAML)** (`internal/auth/adapter/keycloak`, `internal/stack/{port,adapter/helm}`, nullus-plan#64): SonarQube Community 는 SSO 로 OIDC 를 받지 않고 SAML 만 받는다. `provisioning_sso` 가 다른 도구와 함께 SAML 클라이언트(`<스택>-sonarqube`, ACS `https://sonarqube.<도메인>/oauth2/callback/saml`)를 등록하고, SonarQube 는 렐름의 활성 RS256 서명 인증서를 values(`sonar.auth.saml.*`)로 받아 로그인 화면에 Keycloak 버튼이 생긴다. Keycloak 기본값 두 가지를 이 클라이언트에서만 바꾼다 — 요청 서명 요구를 끄고(SonarQube 는 요청에 서명하지 않아 켜 두면 "Invalid requester"), 기본 범위 `role_list` 를 뺀다(역할마다 `Role` 속성을 따로 실어 SonarQube 가 "duplicated Name" 으로 응답을 거부한다). 사용자 속성 `login`·`name`·`email` 의 이름은 포트 상수로 두 모듈이 함께 쓴다.

  SAML 도구는 client secret 이 없다. 포트 `SSOProvisioner` 에 `UsesClientSecret`·`SAMLSigningCertificate` 를 두고, 시크릿 평면과 프로비저닝이 그 값을 만들지도 읽지도 않게 했다. 인증서는 설치 직전에 읽고, SSO 를 쓰는데 못 읽으면 단계를 멈춘다 — SAML 없이 깔고 넘어가면 다시 깔 때까지 로컬 계정으로만 뜬다. SSO 사용자는 일반 사용자(`sonar-users`)로 만들어지고 관리는 `admin` 계정으로 한다. 렐름 키를 회전하면 SonarQube 단계를 다시 돌려야 새 인증서를 받는다 — 배포된 values 를 편집해 저장된 스냅샷이 옛 인증서·주소를 얼려 그 재실행을 이기지 못하도록, 서버 주소와 SAML 설정은 플랫폼 소유 값으로 오버라이드 위에 다시 못박고 values 편집기의 보호 경로에도 넣었다(사용자가 더한 다른 `sonarProperties` 는 그대로 둔다). kind + Keycloak 26.0.8 에서 브라우저의 SAML 흐름(SonarQube 시작 → Keycloak 로그인 → 응답 → SonarQube 세션)을 스크립트로 따라 해 `externalProvider: saml` 로그인, 다시 로그인해도 같은 계정, admin 계정 유지, 단계 재실행(파드 유지·클라이언트와 매퍼 중복 없음), 스택 삭제 경로의 클라이언트 회수를 확인했다.

- **스택에 SonarQube(SAST)를 설치할 수 있다** (`internal/stack/{domain,adapter/helm,adapter/repository,usecase}`, `db/migrations/000086`·`000087`, `scripts/runbook_local.sh`, `airgap/**`, nullus-plan#64): 템플릿 편집기에 "예: Trivy, SonarQube" 가 보였지만 설치기에 SonarQube 단계가 없어 아무것도 깔리지 않았다. 이미지 스캐너와 같은 선택 슬롯 `security.sast` 를 두고, 고르면 SonarQube Community(차트 2026.5.1002 · 빌드 26.9.0.129388, amd64·arm64)를 스택 안에 세운다. 템플릿 `GitLab + Argo CD + SonarQube`(`gitlab-argocd-sonarqube-v1`)를 시드해 `stack-up --template=gitlab-argocd-sonarqube-v1` 로 바로 깔 수 있다.

  **DB 는 스택의 공유 PostgreSQL 을 쓴다.** SonarQube 테이블(users·projects·issues)이 GitLab 과 이름이 겹쳐 같은 DB 는 쓸 수 없으므로, 설치 전에 Job 이 전용 role·DB(`sonarqube`)를 만든다(다시 돌려도 같은 결과). 외부 DB 를 고른 스택에는 공유할 PostgreSQL 이 없어 이유와 함께 멈춘다. **관리자 비밀번호는 설치 뒤 `provisioning_sonarqube` 가 바꾼다** — 차트의 비밀번호 훅은 curl 에 `-f` 가 없어 변경이 거부돼도 성공으로 끝나 관리자가 조용히 `admin/admin` 으로 남는다. 생성기 값(영숫자)은 SonarQube 비밀번호 정책(특수문자 포함)을 못 맞추므로 정책을 맞춘 값으로 계산해 OpenBao 에 두고, 연결정보가 그 Secret 을 안내한다. 차트가 요구하는 에디션·모니터링 패스코드를 넣고 이름을 `sonarqube` 로 고정해 게이트웨이(`sonarqube.<도메인>`)가 찾게 했다. 자원 기본값은 요청 3Gi · 상한 4Gi다 — 분석 없이 떠 있기만 해도 2.69Gi 를 써서(kind cgroup 실측) 요청을 그 위에 두었고, 차트 기본 4096M/10240M 은 로컬에 둘 자리가 없다. 빈 kind 클러스터에서 OpenBao → ESO → 시크릿 → PostgreSQL → SonarQube → 관리자 비밀번호 변경까지 실제로 설치해, 전용 DB(테이블 164개)·새 비밀번호 통과·`admin/admin` 거부·재실행 시 파드 유지(같은 결과)를 확인했다.

  `stack-up` 과 에어갭 설치 스크립트가 템플릿의 보안 슬롯을 설정으로 옮기지 않아 **Trivy 도 조용히 빠지던 것**을 함께 고쳤다. Keycloak SSO(SAML)·설치 마법사 선택·파이프라인 SAST 단계는 뒤따르는 변경에서 붙는다. 그때까지 분석을 손으로 돌리는 방법(토큰 발급 → `sonar-scanner` → Quality Gate)과 처음부터 백업·복구까지 한 바퀴는 로컬 E2E 가이드(`docs/50_운영/Nullus_로컬_E2E_가이드.html`)에 적었다 — 기본 Quality Gate 는 "새 코드" 조건만 봐서 첫 분석은 CRITICAL 이 있어도 통과하고, 그 뒤 새 문제가 생겨야 실패(스캐너 종료 코드 3)한다.

- **이미지 스캐너를 기본으로 고른 템플릿 `GitLab + Harbor + Trivy` 를 시드한다** (`db/migrations/000084`, `internal/stack/adapter/repository`): 스캐너는 매트릭스에서 고를 수 있었지만 기본으로 고른 템플릿이 없어 화면에서 템플릿을 직접 만들어야 했고, 그렇게 만든 템플릿은 DB 를 초기화하면 사라져 스캔 단계가 들어간 스택을 새 설치에서 다시 세울 수 없었다. `gitlab-harbor-trivy-v1` 템플릿과 호환성 매트릭스를 시드와 인메모리 저장소에 함께 둔다. 버전은 설치 경로의 상수(GitLab 8.7.2 · Harbor 1.15.0 · MinIO 5.4.0 · Argo CD 7.7.16 · Trivy 0.26.0)를 따른다 — 000059 의 `gitlab-harbor-v1` 시드가 설치와 다른 버전(GitLab 9.5.1 · Argo CD 6.8.0)을 안내하는 어긋남은 물려받지 않는다. 시드 SQL 과 인메모리 정의가 갈라지면 `TestSeedMigration_GitLabHarborTrivy_MatchesMemory` 가 깨진다.

- **파이프라인 실행과 스택 설치 이미지의 취약점 목록을 보인다 — 베이스 이미지와 앱 의존성을 가른다** (`internal/shared/domain`, `internal/cicd/**`, `internal/stack/**`, `db/migrations/000082`·`000083`, `web/src/components/shared`, nullus-plan#76·#78): 건수와 리포트 링크만으로는 무엇을 고쳐야 하는지 화면에서 알 수 없었다. CVE · 패키지 · 설치/수정 버전 · 심각도 · 링크를 목록으로 보이고, Trivy 결과의 Class 로 **베이스 이미지 OS 패키지**와 **앱 의존성**을 나눈다. 심각도 · 구분 · 수정 가능 · 검색 조건과 쪽 나눔을 받는다. 목록을 보일 수 없으면 빈 목록 대신 이유(`report_expired` · `report_missing` · `ci_unreachable` · `not_recorded`)를 돌려준다.

  **파이프라인은 저장하지 않는다**(`GET /api/v1/cicd/pipelines/:id/image-scans/:scanId/vulnerabilities`). 원본 리포트를 DB 에 넣지 않는다는 결정을 지키고, 동기화가 리포트 위치(`report_ref` — GitLab 잡 id · GitHub 실행 id · Jenkins 빌드 번호)만 남긴 뒤 볼 때 CI 리포트를 다시 읽는다. CI 보관 기간이 지나면 목록은 사라지고 건수는 남는다. **스택 설치 이미지는 스캔할 때 저장한다**(`GET /api/v1/stacks/:stackId/image-scans/vulnerabilities?digest=`) — 다시 읽을 CI 리포트가 없다. 스캔 Job 이 이미지마다 취약점 줄을 gzip+base64 한 줄로 찍어 kubelet 로그 상한(10Mi)을 피하고(kind 실측 alpine 48건 7.2KB → 784B), `stack_image_vulnerabilities` 에 COPY 로 넣는다.

  kind(arm64) `harbor-e2e` 스택에서 실측: 설치 이미지 33개 전부 목록 저장(취약점 40,284건), `gitlab-toolbox` 7,374건이 건수 합계와 일치했고 베이스 이미지 OS 패키지 6,607건 · 앱 의존성(Node.js 27 · Python 68 · Ruby 146)으로 갈렸다. 파이프라인 `harbor-app2` 실행은 주기 동기화가 리포트 위치(GitLab 잡 11)를 채운 뒤 GitLab 리포트를 다시 읽어 48건(alpine OS 패키지)을 보였다. 모르는 이미지·다른 파이프라인의 스캔은 404 다.

- **스택이 설치한 OSS 이미지의 취약점을 스캔해 보고한다** (`internal/stack/**`, `internal/shared/domain`, `db/migrations/000081`, nullus-plan#76·#78): 파이프라인 게이트는 사용자 앱 이미지만 보고, 스택이 설치한 GitLab·Harbor·Argo CD 등의 이미지는 아무도 보지 않았다. 설치 완료 직후 한 번, 이후 `STACK_IMAGE_RESCAN_INTERVAL`(기본 24h)마다 스택 네임스페이스에서 실행 중인 이미지를 digest 단위로 스택 Trivy 서버에 스캔한다. **보고용이라 설치를 막지 않는다** — 업스트림 이미지의 CVE 는 사용자가 고칠 수 없는 경우가 많다. 결과는 `GET /api/v1/stacks/:stackId/image-scans` 와 스택 상세 화면으로 보인다.

  **스캔하지 않는 경우를 숨기지 않는다.** Trivy 를 고르지 않은 스택은 `scanner_not_installed`, 에어갭 설치(`NULLUS_HELM_OCI_REGISTRY`)는 `airgap` 사유로 `not_scanned` 를 돌려준다 — "0건" 으로 보이면 안 된다. 스캔 자체가 실패하면 이전 결과를 지우지 않고, 이미지 하나를 못 스캔하면 `failed` 와 오류를 남기며 건수는 비운다.

  **스택 네임스페이스의 Job 이 스캔한다.** 멀티아치 이미지는 파드가 도는 노드 아키텍처로 스캔한다(Trivy 기본값은 amd64). 결과는 JSON 이 아니라 취약점 하나당 `심각도[+]` 토큰으로 로그에 받는다 — JSON 리포트는 큰 이미지 몇 개만으로 kubelet 로그 상한(10Mi)에서 잘린다. DB 날짜는 서버의 `metadata.json` 에서 읽는다. 결과는 stack 모듈이 소유한 `stack_image_scans` 에 스택 단위로 통째로 교체 저장한다. Trivy 리포트 요약·심각도 건수·DB 신선도는 `internal/shared/domain` 으로 옮겨 cicd 와 같은 방식으로 센다.

  kind(arm64) `harbor-e2e` 스택에서 실측: 이미지 33개 스캔·실패 0, DB 날짜·스캐너 버전 기록, GitLab CE 이미지(`gitlab-toolbox` CRITICAL 61 · HIGH 1569)가 가장 심각했다.

- **파이프라인 스캔 결과에 CI 리포트 링크를 남기고, 실행 기록을 주기적으로 동기화한다** (`internal/cicd/**`, nullus-plan#76): `report_uri` 칼럼은 있었지만 채우는 곳이 없어 무엇에 걸렸는지 보려면 CI 를 직접 뒤져야 했다. 산출물 조회기가 스택 접속 도메인(https)으로 브라우저 링크를 만든다 — GitLab 잡 산출물 파일, GitHub Actions 실행 페이지, Jenkins 빌드 산출물. API 클라이언트의 클러스터 내부 주소로는 만들지 않는다. 리포트를 읽은 실행에만 걸고, 링크 전에 기록한 실행은 리포트를 다시 받지 않고 링크만 채운다.

  실행 기록은 화면 조회 때만 들여, 아무도 보지 않는 파이프라인의 스캔 결과가 쌓이지 않았다. `CICD_RUN_SYNC_INTERVAL`(기본 10m)마다 스택에 묶인 모든 파이프라인을 들인다. CI 클라이언트 번들은 스택마다 한 번만 만들고, 설치 중인 스택은 건너뛴다. kind 실측에서 기존 `harbor-app2` 실행에 GitLab 리포트 링크가 채워졌다.

  cicd 저장소 통합 테스트는 000006 이 만드는 테이블을 미리 만들어 두어 마이그레이션이 `already exists` 로 전부 실패하고 있었다. 낡은 사전 생성을 지웠다.

- **파이프라인 실행 이력과 스택 상세에 이미지 스캔 결과를 보인다** (`web/src/features/{cicd,stack}/**`, `web/src/components/shared/severity-counts.tsx`, nullus-plan#76): 스캔 결과는 저장만 되고 어느 화면에도 뜨지 않았다. 파이프라인 실행 이력의 실행마다 게이트 판정과 심각도 건수를, 선택한 실행에는 이미지·digest·취약점 DB 날짜와 CI 리포트 링크를 보인다. 스택 상세에 **이미지 취약점** 탭을 두어 설치 이미지 보고서(보고용)를 보인다. 건수를 모르는 결과는 0 으로 그리지 않고, `error` 판정과 DB 가 오래된 결과는 초록불로 보이지 않으며, 스캔하지 않는 스택은 이유를 보인다. http(s) 가 아닌 리포트 주소는 링크로 만들지 않는다.

- **이미지 스캔을 파이프라인의 실제 차단 게이트로 만들었다** (`internal/cicd/**`, `internal/shared/domain`, `db/migrations/000077`·`000078`, nullus-plan#76): 스캐너는 스택에서 고르면 설치되지만(#250), 스캐폴딩이 만드는 파이프라인에는 **스캔 단계가 없었다.** 차단 게이트가 실제로는 존재하지 않았다는 뜻이다.

  **렌더러 3종이 같은 두 명령을 만든다.** GitLab CI · Jenkins · GitHub Actions 모두 `build → image-scan → deploy` 이고 deploy 를 스캔 잡에 매달아 스캔을 건너뛰고 배포되지 않게 한다. 한 번은 리포트를 남기고 한 번은 `--exit-code 1` 로 판정한다 — 한 번에 하면 차단된 실행에서 무엇에 걸렸는지 알 수 없다. **차단 기준은 스크립트에 박지 않았다.** 심각도와 unfixed 제외를 파이프라인 변수로 두어, 정책을 바꿀 때 재스캐폴딩이 아니라 변수만 갱신하면 된다. kind 에서 **렌더된 명령을 그대로** 돌려 `alpine:3.18` 통과 · `node:16` 차단, client 쪽 DB 다운로드 0건을 확인했다.

  **스캐너 주소는 조립된 값만 받는다.** `OTLPEndpoint` 선례대로 `StackSummary.ImageScannerEndpoint` 로 받고, 주소 규칙은 shared 가 소유한다(`TrivyServerEndpoint`). 설계는 `ScanSourceFor(StackConfig, …)` 로 적었으나 cicd 는 stack 의 `StackConfig` 를 import 할 수 없어 `StackSummary` 를 받도록 고쳤다.

  **단계는 파이프라인 단위로 기록한다** (`pipelines.stages`). 스캔은 파이프라인마다 켜고 끄므로 템플릿이 담을 수 없다 — 템플릿에 두면 끈 파이프라인이 돌지도 않은 단계를 보여준다(000070 이 되돌린 실패). 스캐폴딩이 렌더에 쓴 입력 그대로 단계를 내고, 기존 파이프라인은 지어내지 않고 비워 둬 화면이 템플릿으로 떨어진다.

  **게이트 판정을 남긴다** (`image_scan_results`, `GET /cicd/pipelines/:id/image-scans`). 실행 기록을 동기화할 때 스캔 단계의 성공/실패로 pass/block 을 남긴다. **리포트는 아직 읽지 않아 건수는 NULL 이다** — 0 으로 채우면 "취약점 0건" 으로 읽힌다(설계 초안의 `NOT NULL DEFAULT 0` 에서 바꿨다). 리포트 파서는 kind 에서 실제 스캔한 리포트로 검증했고, client/server 모드 리포트에 **서버의 DB 시각이 실려** DB 나이를 따로 묻지 않아도 된다. 응답은 `db_stale` 을 서버가 판정해 내려준다(30일).

- **이미지 스캔 정책을 스택 단위로 저장하고 CI 에 푸시한다** (`GET·PUT /stacks/:stackId/image-scan-policy`, `db/migrations/000080`, `internal/cicd/**`, nullus-plan#76): 차단 기준(CRITICAL 등)이 **파이프라인 파일에 박혀 있어** 바꿀 방법이 재스캐폴딩뿐이었다. 설계 §5.4 의 게이트 API(`nullus-ci scan-gate`)는 버렸다 — 플랫폼 인증이 사용자 JWT 뿐이라 CI 가 부를 기계 인증과 CI→플랫폼 인바운드 경로를 새로 만들어야 하고, 플랫폼이 죽으면 모든 스택의 배포가 멈춘다. 대신 **판정은 CI 가 푸시받은 정책으로 스스로 한다.**

  **정책을 싣는 자리는 CI 마다 다르다.** GitLab 은 앱 프로젝트 CI/CD 변수(`.gitlab-ci.yml` 보다 앞서 이미 만든 파이프라인도 재커밋 없이 바뀐다), GitHub 은 리포 Actions **변수**(시크릿이면 `vars` 로 읽히지 않고 로그에서 가려진다), CI 변수 저장소가 없는 Jenkins 는 스택 네임스페이스의 ConfigMap 하나(`envFrom`, optional)다. 정책을 저장할 때 그 스택의 스캔 파이프라인 전체에, 스캔 파이프라인을 새로 만들 때 그 하나에 싣는다. 푸시가 일부 실패해도 저장은 되돌리지 않고 파이프라인별 결과를 돌려준다. 동기화도 같은 스택 정책으로 판정한다 — CI 가 HIGH 로 막았는데 기본 정책(CRITICAL)으로 읽으면 "차단 사유 없는 실패 = 스캔 오류" 로 잘못 센다.

  **정책 항목**: 차단 심각도(CRITICAL·HIGH·MEDIUM·LOW, 바로 아래 등급은 경고), unfixed 제외, 스캔 불가 시 동작(block·allow). 모르는 값은 기본값으로 바꿔 받지 않고 거부한다 — `HIGHT` 오타가 조용히 CRITICAL 로 바뀌면 운영자는 HIGH 를 막는 줄 안다. 요청에서 필드를 빠뜨려도 거부한다(`ignore_unfixed` 누락을 false 로 받으면 수정본 없는 CVE 가 차단 사유가 된다).

  **스캐너 장애 허용(allow)을 스크립트가 실제로 한다.** 리포트 명령이 실패하면(스캔 불가) 기본은 멈추고, allow 면 통과시킨다. 리포트 없이 끝난 실행은 성공이어도 `error` 로 기록한다 — 스캔하지 않은 이미지를 "통과" 로 적지 않는다.

  kind 가 아니라 **실제 Trivy 서버에 렌더된 스크립트를 그대로** 돌려 확인했다: `alpine:3.18` 통과, `node:16` 차단(리포트에 HIGH 256건), HIGH 차단 정책으로도 차단, 서버 도달 불가 시 기본 차단 · allow 통과. 000080 은 Postgres 18 에서 up/down, CHECK 제약, 스택 삭제 CASCADE, 저장소 왕복을 확인했다. 정책 편집 화면은 후속이다.

- **GitLab CI · GitHub Actions 파이프라인도 실행 기록과 스캔 판정을 남긴다** (`internal/cicd/adapter/{gitlab,github}/build_reader.go`, `bundle_factory.go`, nullus-plan#76): 실행 기록을 읽는 경로가 Jenkins 에만 있어, **같은 스캔 단계가 돌아도 GitLab·GitHub 쪽은 이력도 판정도 영원히 비어 있었다.** 두 CI 의 파이프라인/워크플로 실행과 잡을 읽어 공통 단계 어휘로 옮긴다. 화면의 실행 번호는 프로젝트 안의 번호(GitLab `iid`, GitHub `run_number`)이고, 잡·산출물 조회에 쓰는 전역 id 는 따로 싣는다.

  **단계 이름을 CI 어휘와 무관한 키로 맞춘다** (`port.StageKey`, `web/.../stage-states.ts`). Jenkins 는 `ImageScan`, GitLab·GitHub 은 잡 키 `image-scan` 으로 보고한다. 대소문자만 맞추던 비교는 둘을 다른 단계로 봐서 스캔 판정이 기록되지 않았고, 이력 화면에서도 돌고 있는 스캔 단계가 "모름" 으로 그려졌다.

- **스캔 리포트를 읽어 건수를 채우고, 스캐너 장애를 차단과 가른다** (`port.CIArtifactReader`, 어댑터 3종의 `ReadArtifact`, `domain.GateFromStageAndReport`, nullus-plan#76): CI 가 남긴 `trivy-report.json` 을 Jenkins(빌드 산출물) · GitLab(잡 산출물) · GitHub(실행의 zip 묶음)에서 받아 건수·다이제스트·스캐너 버전·DB 시각을 채운다. 건수는 판정이 본 것과 같게 `--ignore-unfixed` 기준으로 센다.

  **단계 실패가 곧 차단은 아니다.** Trivy 는 서버에 닿지 못해도 게이트와 같은 exit 1 로 끝난다. 그래서 리포트에 차단 사유(CRITICAL)가 있을 때만 block 이고, 실패했는데 사유가 없거나 리포트 자체가 없으면 **error** 다 — 스캐너 장애가 "취약한 배포" 로 세지면 대시보드가 거짓말을 한다. 리포트를 일시적으로 못 읽으면 단계 결과로 남기고 다음 동기화 때 다시 읽으며, 이미 읽은 리포트는 다시 받지 않는다.

  **산출물은 사용자 파이프라인이 만든 입력으로 다룬다.** 파일은 32MiB 까지만 읽고, GitHub zip 은 헤더 크기와 실제 해제 크기를 모두 거른다. 다운로드 주소는 API 응답 본문에서 오므로 **API 와 다른 호스트면 토큰을 붙여 보내지 않는다.**

- **Trivy 서버 자원 기본값을 실측으로 넣었다** (`db/migrations/000079`, `resource-defaults.go`, nullus-plan#76): 스캐너 단계는 자원 기본값 키가 없어 **계획을 세워도 차트 기본값(메모리 상한 1Gi)으로 깔렸다.** kind 에서 4 동시 스캔 × 2회를 cgroup v2 로 직접 읽었다 — anon 317Mi, 취약점 DB 파일 캐시 1.3Gi, CPU 1초 최대 927m(스로틀 0), DB 디스크 1.3G. 첫 측정은 상한(1Gi/1core)에 눌린 값이라 버리고 상한을 풀어 다시 쟀다. 기본값은 0.25/1 core · 0.5/2 Gi · 5/10 Gi 이고, 2Gi 는 anon 과 DB 캐시가 함께 들어가는 크기다(1Gi 로도 OOM 은 없지만 캐시가 밀려난다). 관리자가 먼저 넣은 값은 덮지 않는다(`ON CONFLICT DO NOTHING`, 실제 Postgres 18 에서 up/down/보존 확인).

- **Zadara PoC 를 OpenTofu + Kubespray 로 재구축했다** (`deploy/csp/zadara/opentofu/` 신규, `deploy/csp/zadara/{README,INSTALL,INSTALL_LOG_2026-09-13}.md`, `docs/50_운영/zadara_{opentofu_design,cloud_deployment_plan}.md`): 손으로 만든 node-10/11/20/21 두 클러스터를 2026-09-13 에 폐기하고 **m1(4vCPU/8GB, control-plane+worker+bastion) + w1(16vCPU/32GB, private+NAT)** 단일 클러스터로 바꿨다. VPC/서브넷/NAT/보안 그룹/EIP/VM 과 Kubespray 인벤토리까지가 IaC 소유이고 Kubernetes·Nullus 는 기존처럼 Kubespray·Helm 이 맡는다.

  **실제 apply 로 드러난 zCompute 의 AWS 호환 API 차이를 코드에 못박았다.** 보안 그룹 생성 요청의 tags(D7)와 `AssociatePublicIpAddress`(D8) 는 400 으로 거부되고, root 볼륨의 `delete_on_termination=false` 는 무시된 뒤 ModifyInstance 가 끝나지 않는다(D9). 공인 IP 는 `aws_eip.public` 을 `prevent_destroy` 로 보호하고 association 만 VM 에 묶어 **VM 을 교체해도 121.78.39.241 이 유지**되게 했다(D10). SSH 는 운영자가 여럿이라 22 를 전체 개방하되 키 인증만 허용한다.

  README 는 현재 아키텍처(Mermaid 다이어그램 포함), INSTALL 은 재실행 가능한 절차, INSTALL_LOG 는 실패 13건의 원인·수정 기록으로 나눴다. `tofu test` 15건은 mock provider 로 테넌트 없이 돈다.
- **컨테이너 이미지 취약점 스캔 — 스택에서 고르는 선택 항목** (`internal/stack/**`, `internal/cicd/**`, `web/src/features/stack/**`, `airgap/**`, nullus-plan#76): 이미지 스캔 기능이 **전무했다.** 저장소 전수 확인 결과 Trivy 설정 0건이었고, PRD 는 이미 완료 기준으로 "Trivy 스캔 완료" 를 적고 있었다. 설계는 [`docs/11_기능설계/Nullus_컨테이너_이미지_스캔_설계.md`](docs/11_기능설계/Nullus_컨테이너_이미지_스캔_설계.md).

  **차단 게이트를 레지스트리에 두지 않는다.** 지원 레지스트리 5종(`scm_project`·`harbor`·`nexus`·`ghcr`·`external`) 중 자체 스캔 기능이 있는 것은 **Harbor 하나뿐**이다 — GitLab Container Registry 의 Container Scanning 은 CI 잡이지 레지스트리 기능이 아니고, Nexus 는 OSS 에 스캐너가 없으며(Sonatype IQ 는 상용), GHCR 은 네이티브 스캔이 없다. 없는 쪽에 플러그인을 꽂을 확장점도 없다: 확장점이 있는 Harbor 는 이미 스캐너가 있고, 없는 셋은 확장점 자체가 없다. 게이트를 레지스트리에 두면 **5종 중 4종이 게이트 없이 초록불**이 된다.

  **Trivy 를 server 모드로 세운다.** 취약점 DB 를 서버에만 두고 CI 잡은 client 로 붙어 패키지 목록만 보낸다. standalone 이면 파이프라인마다 DB(수백 MB)를 내려받아야 하고, 에어갭에서는 그 반입 지점이 "모든 CI 러너가 닿는 곳" 으로 늘어난다 — 이슈가 파이프라인 스캔의 단점으로 꼽은 바로 그 비용이다. kind 실측에서 client 로그의 DB 다운로드는 **0건**이었고, DB 실크기는 1.3G(PVC 5Gi)였다.

  **기본값은 "고르지 않음" 이다.** 기본으로 켜면 안 쓰는 조직도 스캐너 파드를 떠안는다 — 레지스트리가 Harbor 면 내장 스캐너로 충분하다. 차단 기준은 CRITICAL 차단 · HIGH 경고 · `--ignore-unfixed` 다. 마지막 것이 결정적이다: `debian:11` 은 CRITICAL 5건인데 **전부 수정본이 없어**, 이 옵션이 없으면 평범한 베이스 이미지로 첫 배포가 막힌다(실측).

  **에어갭 반입 경로를 새로 만들었다** (`airgap/images/oci-artifacts.txt`, `scripts/pre/pull-oci-artifacts.sh`, `scripts/14-push-oci-artifacts.sh`). trivy-db 는 컨테이너 이미지가 아니라 **OCI 아티팩트**라 `docker pull` 로 받아지지 않는다. oras 로 OCI layout 을 받아 tar 로 옮기고 내부 레지스트리에 올린다. oras 부재는 경고가 아니라 **실패**로 다룬다 — 조용히 건너뛰면 번들이 초록불인 채로 DB 만 빠진다(`generate-sbom.sh` 가 syft 부재를 `exit 0` 으로 넘겨 SBOM 이 통째로 빠졌던 것과 같은 실패다).

- **상단 내비게이션의 진행 중 작업 알림** (`web/src/features/common/{utils,hooks,components}/` 신규, `components/layout/header.tsx`, nullus-plan#66): 스택 설치나 배포를 걸어 두고 다른 화면으로 옮기면 **진행 중이라는 표시가 어디에도 남지 않았다.** 데모(2026-08-22)에서 지적받은 그대로다 — 사용자는 방금 시킨 일이 아직 도는지, 끝났는지, 실패했는지 알 방법이 없어 목록 화면으로 되돌아가 새로고침을 반복했다. 헤더에 종을 두고 도는 동안 흔들리게 한다. 드롭다운은 이름·단계·경과를 보여 주고, 누르면 해당 상세 화면으로 간다.

  **새 집계 API 를 만들지 않았다.** 후보는 셋이었다(신규 집계 API · 기존 목록 API 폴링 · WS 구독). WS 를 뺀 이유는 지금의 `/ws/deployments/:id/logs` 가 **배포 하나**의 로그 스트림이라는 데 있다 — 종이 그것을 쓰려면 "지금 뭐가 도는지" 를 먼저 알아야 하므로 **목록 조회가 어차피 선행되고**, 작업 수만큼 소켓을 여는 비용까지 붙는다. 서버 집계 API 는 stack·cicd 두 모듈의 상태를 한 핸들러가 읽어야 해 모듈 경계를 깨는데, 화면 하나를 위해 치를 값이 아직 아니다. 그래서 `GET /stacks` 와 `GET /cicd/deployments` 를 화면에서 합친다 — **서버 변경 0**. 두 엔드포인트 모두 이미 조직 스코프로 걸러 나오므로 화면에서 다시 거르지 않고, 상세 이동은 세 역할이 모두 볼 수 있는 라우트로만 보낸다(스택은 admin·devops 전용인 `/stack/deploy/:id` 대신 `/stack/logs/:id`).

  **"완료" 는 응답만으로 알 수 없다.** 스택 목록에는 예전에 끝난 스택이 계속 들어 있어서, 완료 항목을 그대로 알림으로 세면 종은 늘 켜져 있고 드롭다운은 그냥 이력 화면이 된다. **진행 중인 것을 본 적 있는 작업만** 알림으로 싣고, 완료·실패로 바뀐 뒤 5분간 보여 준 다음 내린다. 끝난 작업의 경과 시간은 끝난 시각에서 멈춘다 — 계속 흐르면 아직 도는 것으로 읽힌다.

  폴링은 도는 작업이 있을 때만 3초이고 다 끝나면 스스로 멈춘다. 시작 시점은 폴링이 아니라 배포 mutation 의 쿼리 무효화가 잡으므로 놀고 있을 때의 상시 폴링이 필요 없다. 이를 위해 `useDeployments` 에 옵트인 폴링 옵션을 더했다(기본값은 폴링 없음이라 기존 호출부 동작은 그대로다). 움직임을 줄이도록 설정한 사용자에게는 흔들림을 **아예 끈다** — 전역 규칙은 duration 만 줄여 오히려 더 빠르게 떨게 만들기 때문이다. 진행 중이라는 사실은 배지의 숫자가 대신 말한다.

  F7 의 알림 이력(AlertRule 기반 운영 알림)과 **다른 개념이다.** 여기 뜨는 것은 사용자가 방금 시킨 작업의 진행 상황뿐이고 서버에 남지 않는다 — 세션을 새로 열면 이미 끝난 작업은 보이지 않는다. 집계 방식 결정 기록은 [`docs/plans/2026-08-23-중간점검-피드백-백로그.md`](docs/plans/2026-08-23-중간점검-피드백-백로그.md) N-1 에 있다.

- **문서용 화면 캡처를 재생성할 수 있게 했다** (`web/e2e/shots/`, `playwright.shots.config.ts`, `npm run e2e:shots`): 백업 사용 가이드의 그림 3장을 손으로 찍으면 화면이 바뀔 때 조용히 낡는다. 스크립트로 만들어 다시 찍을 수 있게 한다.

  **검증이 아니라 산출물 생성이므로 CI 게이트에서 뺐다**(chromium 프로젝트의 `testIgnore`). 전용 설정을 따로 둔 이유가 둘 있다: 기본 설정은 5173 을 `reuseExistingServer` 로 재사용하는데 **그 포트에 다른 프로젝트가 떠 있으면 엉뚱한 화면을 찍고**(실제로 그렇게 됐다), 로컬 개발 설정이 OIDC 모드면 Keycloak 으로 튕겨 찍을 화면이 없다. 세션 모드로 띄우고 API 응답을 고정해, 어떤 환경에서도 같은 그림이 나온다.

- **백업 대상 선택 화면** (`web/src/features/admin/pages/backup-page.tsx`, `components/backup-target-dialog.tsx` 신규, `/admin/backup`): 백업은 API 로만 실행할 수 있었고, 무엇을 담을지는 `mode` 세 가지(full·platform_only·stack_only) 중에서만 고를 수 있었다.

  **도메인은 이미 항목별 선택을 지원하고 있었다.** `BackupRun.Scope []Component` 가 있고 `RequiresQuiesce()` 도 모드가 아니라 Scope 를 본다 — API 만 그것을 열지 않아 모드에서 파생하고 있었다. `scope` 를 요청에 받아 다섯 항목(플랫폼 DB · Keycloak DB · 금고 · K8s 리소스 · 볼륨)을 개별로 고르게 한다. 모르는 이름은 **거부한다**(`BACKUP_INVALID_COMPONENT`): 조용히 버리면 고른 것과 백업된 것이 달라지고, 그 사실은 복구할 때에야 드러난다.

  **확인 문구를 모드가 아니라 실제 선택으로 판단한다.** 정지 창을 만드는 것은 볼륨뿐이므로, full 모드라도 볼륨을 빼면 무중단이고 확인이 필요 없다. 멈추지도 않는데 확인을 강요하면 그 문구는 의미 없는 절차가 되고, **정작 진짜 멈추는 백업에서도 사용자가 습관적으로 넘긴다.** 화면도 같은 규칙으로 경고와 입력란을 켜고 끈다 — 서버가 거절한 뒤에야 알게 되면 늦다.

  각 항목이 무엇인지 화면에서 말한다. 이름만으로는 무엇이 빠지는지 알 수 없어서다 — "금고" 를 빼면 복구 후 도구들이 서로 인증하지 못한다는 것을 말해 주지 않으면, 사용자는 용량을 줄이려다 복구를 못 하게 된다. 이력 표는 진행 중인 백업이 있을 때만 폴링하고, `partial` 은 초록이 아닌 경고색으로 칠한다: 성공처럼 보이면 빠진 산출물을 아무도 보지 않는다.

- **백업/복구 — 플랫폼 메타데이터와 설치된 OSS 데이터까지 (`internal/backup/**` 신규, nullus-plan#75)**: 백업 기능이 **전무했다.** 저장소 전수 확인 결과 관련 코드 0 건이었고, PoC 환경 문서에는 *"노드 재생성 시 데이터 소실. 백업 없음"* 이 리스크로 이미 적혀 있었다(`deploy/csp/zadara/README.md:286`). 설계(`docs/11_기능설계/Nullus_백업복구_설계.md`)의 Phase 1~3 을 구현한다.

  **정지 백업을 고른 이유.** 여러 볼륨을 같은 순간의 모습으로 얼리려면 스토리지 스냅샷이 필요한데, PoC 가 쓰는 `local-path` 는 CSI 드라이버가 아니라 지원하지 않는다(저장소에 `snapshot.storage.k8s.io` 참조 0 건). Velero 도 검토했으나 File System Backup 이 **파드가 살아 있어야 볼륨을 읽어** "정지 후 백업" 과 구조적으로 상충하고, 보완하려면 도구 7 종의 정지 훅을 각각 만들어야 한다. 그 작업량이면 정지 백업을 만들고 리허설까지 끝낼 수 있다 — 게다가 정지 백업은 PVC 를 **열거해서** 처리하므로 카탈로그에 도구가 늘어도 자동으로 따라간다.

  **순서가 이 모듈의 값어치다.** ① 목적지 검사(연결·인증·쓰기·용량)는 **정지보다 먼저** 한다 — 정지 창을 소비하고도 산출물을 못 만드는 것이 최악의 조합이라서다. ② 재개는 `defer` 로 보장한다 — 최악의 시나리오는 백업하려다 서비스를 못 살리는 것이다. ③ 복구는 **볼륨을 채운 뒤에** 워크로드를 띄운다 — 순서를 뒤집으면 도구들이 빈 디스크를 보고 재초기화하고, GitLab 이 새 인스턴스가 되는 순간 복원은 무의미해진다. ④ 키(`ENCRYPTION_KEY`·봉인 키·목적지 자격증명)가 없으면 복구는 **아무것도 하지 않고** 멈춘다 — 키 없이 진행하면 "복구된 것처럼 보이는 망가진 상태" 가 된다. 이 네 가지를 순서 검증 테스트로 고정했다.

  **목적지는 클러스터 밖 S3 호환 오브젝트 스토리지다.** 그리고 그 자격증명은 스택 OpenBao 가 아니라 **컨트롤 플레인 설정**에서만 온다 — 금고에서 조달하면 스택이 죽을 때 백업본이 멀쩡해도 가져올 수 없는 순환이 생긴다. 재해 시에만 드러나는 실수라 배선 자체를 테스트로 고정했다.

  **곁들여 필요했던 것들.** `pkg/crypto` 의 AES-GCM 은 `[]byte` 전체를 받아 base64 를 돌려주므로 수십 GB 에 쓸 수 없어, 같은 알고리즘의 **스트리밍 변형**을 만들었다(조각별 AAD 로 뒤쪽 잘림까지 검출한다 — 조용히 짧아진 백업본은 검증을 통과한 손상이라 가장 나쁘다). `pg_dump` 는 서버보다 낮으면 **조용히 실패**하므로 버전 대조를 넣었다. OpenBao 는 단일 replica 라 file 스토리지를 써서 `raft snapshot` API 가 없어, KV 를 재귀 순회하는 논리 export 로 대체했다(`secrets.KVBrowser` 추가).

  API 는 `POST/GET /api/v1/backups`, `POST /api/v1/backups/:id/verify`, `POST /api/v1/restores`, `GET /api/v1/restores/:id`. 정지 창이 생기는 백업과 모든 복구는 **대상 식별자 재입력**을 요구한다 — 다운타임이 생긴다는 사실을 모르고 누르면 안 된다. 주기 백업은 `backup.schedule.enabled` 로 켜고, 보존은 일7/주4/월3 이되 **가장 최근 성공본은 절대 지우지 않는다.**

  마이그레이션 `000075` (backup_runs / backup_artifacts / restore_runs). API 이미지에 `postgresql17-client` 추가. 백업 중 토큰 회전을 멈추기 위해 `TokenRotationScheduler` 에 `Pause`/`Resume` 을 더했다 — 회전이 DB 와 금고를 5 분마다 함께 고쳐써서 두 산출물 사이에 시점 어긋남을 만들기 때문이다.

  **복구 리허설(B4-1) — 축소 규모로 실행해 통과했다(2026-09-02, 2회 연속).** kind(`rancher.io/local-path`) + PostgreSQL 18 + MinIO 로 정지 → 아카이브 → 네임스페이스 파괴 → PVC 재생성 → 복원 → 재개를 돌렸고, 지문(파일 sha256 · replica 수 · DB 행)이 전부 일치했다. 실제 정지 창 3.1초.

  **그 리허설이 단위 테스트와 CI 를 통과한 코드에서 결함 5건을 잡았다.** ① `pg_dump` 버전 가드를 minor 까지 좁혀 잡아, **서버가 마이너 패치만 받아도 백업이 멈추는** 상태였다(major 기준으로 정정). ② Gateway API CRD 가 없는 클러스터에서 리소스 덤프가 통째로 실패했다 — `--ignore-not-found` 는 없는 *객체*를 다루지 없는 *리소스 타입*은 다루지 못한다. ③ Keycloak DB 미설정 시 `pg_dump` 가 로컬 소켓에 붙으려다 죽었고, **기본 설정이 빈 값이라 모든 백업이 `partial` 이 될 수 있었다.** ④ 덤프에 `resourceVersion`·`uid`·`status` 가 그대로 담겨 복구 apply 가 깨졌다. ⑤ PVC 를 볼륨 경로와 리소스 경로가 이중으로 소유해 `spec.volumeName` 충돌로 복구가 실패했다. **①과 ③은 "조용히 잘못되는" 부류라 특히 비쌌다** — 실패했다는 사실이 늦게 드러나는 형태다.

  리허설을 UI·스케줄보다 앞에 두기로 한 판단이 여기서 값을 했다.

  **인클러스터 리허설(`scripts/backup-rehearsal-incluster.sh`)로 egress 를 확인했다** — 플랫폼을 차트로 kind 에 배포하고 **파드 안에서** 백업을 돌려, **클러스터 밖** 오브젝트 스토리지에 산출물이 떨어지는 것을 확인했다(설계 Q9 해소). 그 과정에서 결함 3건이 더 나왔다: ⑥ **차트에 백업 설정이 아예 없었다** — `configmap.yaml` 이 명시적 allow-list 라 `backup:` 블록이 렌더되지 않았고, **차트로는 기능을 켤 방법 자체가 없었다.** ⑦ 봉인 키를 Secret→환경변수로 넣었는데 viper 의 `AutomaticEnv` 가 **설정 파일에 있는 키만** 봐서 조용히 무시됐다. ⑧ 스택이 없는 플랫폼 백업이 금고 export 를 시도해 항상 `partial` 이 됐다. **⑥은 단위·통합 테스트와 축소 리허설을 전부 통과하고 CI 도 초록인 상태에서 나왔다** — 코드가 아니라 배선의 결함이라 코드 테스트로는 원리적으로 잡히지 않는다.

  로컬 검증 절차는 [`docs/50_운영/Nullus_백업복구_로컬_테스트_가이드.md`](docs/50_운영/Nullus_백업복구_로컬_테스트_가이드.md) 에 적었다 — 설치부터 백업·복구까지, 자동 리허설(~90초)·통합 테스트·손으로 하는 전 과정 세 갈래. macOS 에서 `libpq` 가 keg-only 라 `pg_dump` 가 PATH 에 안 잡히는 것, 로컬 Keycloak 이 H2 라 백업 대상 DB 가 없어 대역이 필요한 것처럼 **실제로 걸리는 지점**을 담았고, 로컬로는 확인할 수 없는 것(실제 OSS 정합성·금고·RTO 실측·다중 노드)도 함께 적었다.

  **아직 아닌 것**: **실환경 리허설이 남았다** — 실제 OSS 데이터(GitLab 커밋 · Harbor digest · Jenkins 빌드) · OpenBao 금고 · RTO/정지 창 실측 · 다중 노드. 축소 리허설은 *메커니즘*을 검증했지 *규모와 도구별 정합성*을 검증하지 않았고, **그것이 끝나야 B4-1 완료다.** 알림은 구조화 로그까지이고 채널 발송은 #63 에 달렸다. UI(B3-2)와 운영 런북(B3-4)도 남아 있다.

### Changed

- **README 와 기획 문서를 현재 구현으로 다시 썼다 — "이건 낡았다" 는 주석을 달지 않고 본문을 고쳤다** (`README.md`, `docs/10_제품기획/{Nullus_메뉴체계,Nullus_기능목록}.md`, `docs/20_아키텍처/Nullus_API_설계.md`, `docs/20_개발가이드/{Nullus_CICD 흐름,Nullus_CLI_사용_가이드}.md`, `website/docs/**`): 앞선 작업에서 불일치를 "구현 현황" 블록으로 **표시**해 두었는데, 읽는 사람에게는 본문과 주석을 대조하는 일이 늘어난 것뿐이다. 주석을 걷고 본문을 고쳤다.

  **README.** `GitHub 호환성은 Phase 2 예정` 을 지웠다 — 템플릿 11개로 **GitLab · GitHub + Argo CD · Gitea + Jenkins + Argo CD** 세 조합이 이미 있다. 주요 기능에 파이프라인 보안 게이트(시크릿·SCA·SAST·이미지 스캔) · 알림 채널 · 백업/복구를 더하고, "알림 규칙 관리" 는 화면이 없어 뺐다. **설치 마법사의 Pre-Deploy 게이트 서술을 고쳤다** — 호환성 판정과 리소스 합산은 브라우저가 하고 서버가 배포를 되돌리는 게이트는 켜져 있지 않다(배포 전 Dry Run 으로 확인한다). API 표의 알림 엔드포인트를 `configs` → `channels`·`events`·`test` 로 바꾸고 백업·복구·스택 경보 13행을 더했다. 관측성 그룹에 **역할 검사가 없다**는 사실, Developer 가 `/cicd` 에 쓰기까지 된다는 사실을 역할 표에 적었다. 모듈 6개 → **10개**, `cmd` 1개 → **4개**, DDD 컨텍스트 5개 → **7개**(backup · notification), 프로젝트 구조에 `airgap/` · `website/` 추가. 구현 현황 표에서 F8(호환성 매트릭스 등록은 마이그레이션만) · F10(리소스 예상량은 브라우저 계산)을 사실대로 고치고, Phase 1 이후에 더한 8줄(보안 게이트 · 알림 채널 · 스택 경보 · 백업/복구 · Gitea+Jenkins · 에어갭 · CLI/MCP · 알림 규칙 미구현)을 표로 넣었다. 오브젝트 스토리지 이미지가 `pgsty/silo`(MinIO 의 AGPL 포크)라는 것도 적었다.

  **API 설계 문서.** 2.3~2.6 을 현재 동작으로 다시 썼다 — 응답 봉투(`{data, pagination}`)는 없고 `{items, total}` 이다, `page`·`page_size`·`sort` 를 읽는 엔드포인트는 하나도 없고 `limit`·`offset` 을 받는 다섯 곳만 페이지를 나눈다, 목록 전체에 통하는 공통 필터는 없다, 정렬 파라미터가 없다. 본문의 경로도 실제 라우트로 고쳤다 — `PUT /stacks/:id` → `POST /stacks/:stackId/config`(도구 추가는 `PATCH …/tools`), `GET …/history/:versionId/diff` → `GET …/history/diff?versionA=&versionB=`, `POST …/rollback/:versionId` → `POST …/rollback`(본문 `versionId` 필수, 없으면 400).

  **CI/CD 흐름.** 머리에 세 겹으로 쌓여 있던 "구현 현황 / 추가" 인용 블록을 **0장 "플랫폼이 만드는 파이프라인"** 으로 재구성했다. 단계 이름 6개와 세 조합의 차이(파이프라인 정의 · job 생성 · 러너 자격증명 · 저장소 접근 · 삭제)를 표로 정리하고, GitHub 경로에서 러너가 OpenBao 를 쓰지 않는 이유를 본문에 넣었다.

  **메뉴체계·기능목록·CLI 가이드.** 1장 표의 틀린 세 행(스택 설치의 "5단계", 호환성 매트릭스, 알림 규칙)을 고쳐 "이 장은 초안이라 다르다" 는 경고를 없앴다. 기능목록은 구현되지 않은 이벤트 이름을 열거하는 대신 알림이 가는 두 계기(백업 결과 · 심각 경보)를 적었다. CLI 가이드의 배포 절은 "릴리스에서 받으면 끝 — 아직 아니다" 두 겹을 "지금은 소스에서 빌드한다" 한 줄로 바꿨다.

  **문서 사이트.** 쓰지도 않는 "⚠️·🚫 표식" 설명을 지우고, 홈의 "이 문서를 믿어도 되는 이유" 를 담백한 **출처**·**구현 범위** 두 절로 바꿨다(GitHub Phase 2 서술도 함께 고쳤다). 설계 문서와 대조하던 서술 7곳은 사실만 남겼다 — 예를 들어 "설계 문서는 `manifest.json` 이 버킷의 유일한 평문이라 적지만 다르다" 는 "버킷만 들고 다른 곳에서 복구할 수는 없다" 로, "설계 문서는 감사 로그가 필수라고 적는다" 는 "누가 언제 복구했는지 추적할 수 없다" 로 바꿨다. 화면 문구와 실제 동작이 다른 것(모니터링의 "Changes apply to all users")은 사용자가 겪는 일이라 그대로 뒀다.
- **문서 사이트에 화면 캡처 42장을 넣었다 — Playwright 가 만든다** (`web/e2e/shots/{docs-shots.spec.ts,fixtures.ts}`, `web/playwright.shots.config.ts` 재사용, `website/docs/assets/screens/`, `website/docs/**`, `website/docs/stylesheets/nullus.css`): 사이트가 글만 있어서 어느 화면 이야기인지 읽어 내야 했다. 화면 **21개 × 밝은·어두운 테마**를 찍어 기능 페이지 19곳, 역할 페이지 3곳, 홈과 기능 한눈 표에 넣었다. MkDocs Material 의 `#only-light`·`#only-dark` 로 짝을 지어, 문서 테마를 바꾸면 그림도 같이 바뀐다.

  **데이터는 고정 응답이다.** 살아 있는 환경을 찍으면 IP·토큰·타임스탬프가 매번 달라져 다시 찍을 때마다 그림이 바뀌고, 백엔드 없이 찍으면 목록이 전부 빈 상태가 된다. `fixtures.ts` 가 스택·템플릿·파이프라인·클러스터·구성원·경보·알림 채널·모니터링 스냅샷을 서버와 같은 모양으로 들고 있고, 스펙이 `/api/v1/**` 만 가로채 돌려준다. 시계도 고정했다 — 설치 화면의 스택 이름이 현재 시각으로 만들어져 분이 바뀌면 그림이 달라진다. 화면 언어는 `ko` 로 고정한다(앱 기본값은 `en`). 모니터링의 "스택 컴포넌트 연결" 패널은 건너뛴 것으로 두어 지표와 차트가 보이게 했다.

  `npm run shots:docs` 로 다시 찍는다. 검증이 아니라 그림을 만드는 스펙이라 CI 기본 경로에는 넣지 않았다(`playwright.shots.config.ts`). 캡처 뒤 팔레트 256색으로 줄여 4.1MB → **1.6MB** 로 담았다.

  **찍다가 결함 하나를 찾았다** — `/api/v1/stacks/{id}/integrations` 응답에 `integrations` 키가 없으면 앱 배포 화면이 `Cannot read properties of undefined (reading 'find')` 로 **흰 화면이 된다**(`developer-deploy-page.tsx:304-312` 가 `integrationsData?.integrations.find` 로 중간 옵셔널 체이닝만 한다). 이번 변경에서는 픽스처로 피했고 코드는 그대로 두었다.

- **CI/CD 골든패스를 표로 옮겼다 — 고친 것이 재시작 뒤에도 남고, 카드 순서가 고정된다** (`db/migrations/000099_cicd_golden_paths.{up,down}.sql`, `internal/cicd/adapter/repository/postgres_cicd_golden_path.go`, `internal/cicd/adapter/handler/cicd_golden_path_handler.go`, `internal/cicd/domain/errors.go`, `cmd/api/main.go`): 골든패스 세 건이 Go 코드 안의 고정값이고 저장소가 프로세스 메모리였다. 생성·수정·삭제 API 가 이미 열려 있어 화면은 성공 응답을 받았지만 **API 를 다시 띄우면 전부 되돌아갔다**. 목록도 맵을 돌며 만들어 **요청마다 카드 순서가 바뀌었다**.

  새 표 `cicd_golden_paths` 에 종전 세 건(`gitlab-allinone-v1` · `gitlab-argocd-v1` · `github-argocd-v1`)을 도구 버전까지 그대로 시드했다 — 한쪽만 올리면 스택 템플릿(`db/migrations/000059` 이후)과 어긋나므로 버전은 손대지 않았다. `sort_order` 로 카드 순서를 고정해 종전 화면 순서(GitLab All-in-One → GitLab + Argo CD → GitHub + Argo CD)를 유지한다. `id` 로 정렬하면 GitHub 이 맨 앞으로 와 뒤집힌다. stack 모듈의 `golden_path_templates`(스택 설치 조합 11건)와는 **별개 표**다 — 모듈이 자기 표를 소유한다는 규칙에 따라 따로 둔다.

  저장 규칙도 실제 저장소와 맞췄다. 같은 `id` 로 또 만들면 조용히 덮어쓰지 않고 **409**(종전 메모리 구현은 덮어썼다), 없는 것을 고치거나 지우면 **404**(`PUT` 이 새로 만들지 않는다), `id`·`name` 이 없으면 **400** 이다. `PUT` 은 내용만 바꾸고 `sort_order` 는 건드리지 않는다.

  **쓰기 권한을 admin·devops 로 좁혔다.** 메모리에 있던 동안에는 developer 가 지워도 재시작하면 돌아왔지만 이제는 영구 삭제다. 읽기는 `/cicd` 그룹 그대로 세 역할 모두에게 열어 둔다. 미들웨어는 `cmd/api/main.go` 가 넘긴다 — cicd 모듈이 auth 모듈을 직접 import 하지 않기 위함이다. `development` 모드에서는 비어 있다(그 모드는 모든 역할 검사를 끈다).

  **화면에는 아직 편집기가 없다** — 추가·수정은 API 나 SQL 로 한다. 문서 사이트의 골든패스 페이지와 권한 표를 이 사실에 맞게 고쳤다.

  테스트 14건: 저장소 통합 4건(testcontainers Postgres 18 — 왕복·시드 3건과 순서·중복 거부·없는 행), 핸들러 10건(목록 순서 유지·생성 후 목록 반영·409·400 둘·404 셋·수정 영속·목록 실패 500·쓰기 가드가 읽기는 통과시키고 쓰기만 막는지·가드 없을 때 종전대로 열리는지).
- **낡은 문서를 코드와 맞추고, 그래서 불필요해진 주의 문구를 걷어냈다** (`README.md`, `CLAUDE.md`, `CONTRIBUTING.md`, `.env.example`, `.env.dev`, `Makefile`, `web/src/i18n/{ko,en}.json`, `docs/**`, `website/docs/**`, `internal/shared/config/database_env_test.go`): 문서 사이트를 세우며 찾은 불일치를 **문서 쪽에서** 고쳤다. 사이트에는 "문서가 낡았다" 는 경고가 83개 붙어 있었는데, 원본을 고치면 그 경고는 읽는 사람에게 소음이다.

  **실제로 동작하지 않던 환경변수 9개를 고쳤다.** `.env.example` · `.env.dev` · `Makefile` 의 `run` 타깃이 `NULLUS_DB_HOST` 같은 이름을 쓰는데 설정 키가 `database.*` 라서 **코드가 읽지 않았다** — 포트나 비밀번호를 바꿔 적어도 `configs/config.yaml` 의 기본값으로 붙었고, 그 기본값이 우연히 같아서 드러나지 않았다. 여섯 개를 `NULLUS_DATABASE_*` 로 바꿨고, 어느 설정 키에도 없어 완전히 죽어 있던 `NULLUS_MINIO_*` 세 개는 지우고 실제로 먹는 `NULLUS_BACKUP_DESTINATION_*` 주석으로 대신했다. 먹는 이름과 먹지 않는 이름을 함께 못 박는 테스트를 붙였다. 같은 이름을 쓰던 로컬 개발환경 세팅 가이드와 개발자 온보딩 가이드도 고쳤다.

  **버전 표기**: `Go 1.24+` → **1.26+**(`go.mod` 는 1.26.1), `PostgreSQL 18+` → **17**(차트가 깔는 것은 17.5.0 — 18 은 CI 에서만 쓴다. Bitnami 차트 버전 16.7.21 을 PG 버전으로 읽은 자리도 고쳤다), `Kubernetes 1.26+` → **1.34+**(근거는 `client-go v0.35.2` 의 ±1 마이너 호환 범위다. 차트에 `kubeVersion` 제약이 없어 종전 1.26 표기는 근거가 없었다). 커버리지는 "목표 70%" 만 적던 것을 **CI 게이트 49% + v1 GA 목표 70%** 로 갈라 적었다. `CLAUDE.md` 의 "애플리케이션 코드는 아직 없음" 을 모듈 10개 · 화면 32개 · 마이그레이션 96개의 현재 상태로 바꿨다.

  **없는 명령을 안내하던 것**: `CONTRIBUTING.md` 의 `npm run test` · `lint:fix` · `eslint` · `prettier` 는 **없는 스크립트**다(`npx vitest run` · `npx eslint . --fix` · `npx prettier --write .` 로 고쳤다. Prettier 는 의존성이 아니고 CI 가 자체 prettier 를 쓴다). `.env` 가 아니라 **`.env.dev`** 를 읽는다는 것도 바로잡았다. 인프라 배포 설계의 워크플로 예시도 실제 CI(`npx vitest run --coverage`, Node 22)와 맞췄다. CLI 사용 가이드는 `mcp serve` 를 "설계" 로 적고 있었지만 **구현돼 있고**(도구 9종, stdio), 반대로 "릴리스 아티팩트에서 받으면 끝" 은 아직 사실이 아니다(빌드 타깃·릴리스 자산 없음 — `go build ./cmd/nullus`).

  **메뉴·단계·구성요소**: 메뉴체계 문서가 사이드바 **18개**라고 적던 것을 **19개**로 고치고, 없는 `알림 규칙`(평가되지 않아 내린 화면)을 빼고 **백업 · 알림 채널**을 넣었다. 없어진 별칭 쌍(`alerts`↔`alert-rules`)도 지웠다 — 별칭은 2쌍이다. CI/CD 흐름 문서에 플랫폼이 실제로 렌더하는 단계 이름(`SecretScan → DependencyScan → Build → SAST → ImageScan → Deploy`)을 넣었다 — 본문의 흐름도는 사람이 하는 일이라 단계 이름으로 읽히면 안 된다. 기능목록의 알림 이벤트 목록(`tool_down` · `high_cpu` …)은 **하나도 구현되지 않았다** — 실제 5개로 고쳤다. 백업 구성요소를 **6개**로 고쳤다(`shared_resources` 가 빠져 있었고 `volumes` 는 `volume` 이다). API 설계 문서에는 응답 봉투·페이지네이션·경로가 구현과 다른 지점을 표로 넣었다 — `page`·`page_size`·`sort` 를 읽는 엔드포인트는 **하나도 없다**.

  **화면 문구 한 줄**도 고쳤다. 설치 위자드 부제가 "5단계 워크플로우" 라고 적었지만 구현은 순서 없는 탭 10개다.

  **사이트**: `danger` 를 안전·보안·데이터 손실에만 남겨 27 → 14 개로 줄이고(나머지는 "동작하지 않는다" 는 사실이므로 `warning`), 여러 페이지에 같은 말로 반복되던 "화면은 열리는데 조회 API 권한이 좁아 403 으로 빈다" 를 권한 표 한 곳으로 모아 링크로 바꿨다. 사용자 관리 페이지는 상자 5개를 **2개**로 합쳤다. 주의 문구는 83 → 65 개다. 로컬 E2E 가이드에서는 이미 고친 결함 3건의 내력(#327·#328·#330)을 한 문장으로 줄이고, "아직 이 순서대로 끝까지 돌려 보지 않았다" 는 꼬리말을 2026-10-17 전 구간 실행 기록으로 바꿨다.

  **사이트에 잘못 적은 것 하나를 바로잡았다** — "DB 연동 테스트는 testcontainers 를 쓰므로 `make dev` 가 필요 없다" 고 적었는데, `e2e/db_integration_test.go` 는 빌드 태그가 없어 평소 테스트에 섞여 돌고 `localhost:5433` 에 직접 붙는다. 붙지 못하면 **실패가 아니라 `t.Skip`** 이라 결과가 `ok` 로 보인다. 그 사실을 양쪽에 적었다.

- **낡은 가이드 세 편을 지금 코드와 대조해 맞췼다** (`docs/guides/cicd-pipeline-kind-deploy-guide.md`, `docs/20_개발가이드/Nullus_템플릿_추가_가이드.md`, `docs/20_개발가이드/Nullus_CLI_사용_가이드.md`): CI/CD kind 배포 가이드의 파이프라인 생성·배포 요청 본문(`git_repo` → `git_repo_url`, 응답 `.pipeline.id`, `deploy` 는 `version` · `deployed_by` · `manifest_types`)과 템플릿 목록을 현재 핸들러와 시드 기준으로 고치고, 스택 통합(`stack_integrated`)과 플랫폼 직접 배포(`emergency_direct`)의 차이를 적었다. 템플릿 추가 가이드에 `planning_profile` · CI/CD 템플릿의 선택 필드(`git_repo_url` 등)를 더하고, 호환성 매트릭스 API 가 등록돼 화면에서도 만들 수 있다는 사실로 고쳤다(404 라는 옛 안내 삭제). CLI 가이드에 **구현 현황 표**를 두어 지금 동작하는 것(`version` · `stack ls`)과 설계만 있는 것을 가르고, `pipeline deploy` 는 스택 통합 파이프라인에 "배포" 명령이 없다는 현재 모델로 다시 적었다. 로컬 E2E 가이드 부록 C 의 마지막 제약(낡은 문서)을 지웠다.

### Fixed

- **CI 의 e2e 잡이 모든 PR 과 main 에서 테스트 전에 실패하던 것** (`.github/workflows/ci.yml`): GitHub 의 `ubuntu-latest` 러너가 Ubuntu 26.04 로 바뀌자 Playwright(`^1.58.2`)가 `Playwright does not support chromium on ubuntu26.04-x64` 로 브라우저 설치 단계에서 멈췄다. e2e 잡만 `ubuntu-24.04` 에 묶는다 — 다른 잡은 26.04 에서 통과한다. Playwright 를 26.04 지원 판으로 올리면 풀어도 된다.

- **게이트웨이 라우터가 앱 주소(demo-api.<도메인> 등)를 끊던 것** (`scripts/port-forward-gateway.sh`): 로컬 SNI 라우터가 스택 네임스페이스의 HTTPRoute 호스트(gitlab · argocd …)만 알아, 다른 네임스페이스에 배포한 앱의 HTTPRoute 호스트로 들어오면 `no host in upstream` 으로 연결을 끊었다 — 배포한 앱을 브라우저로 열 수 없었다(10-26). 이제 모든 네임스페이스의 HTTPRoute 중 parentRefs 가 그 게이트웨이를 가리키는 것의 호스트도 넣는다. `--hosts` 가 내는 /etc/hosts 줄에도 앱 주소가 들어간다.

- **AI 어시스턴트가 조회 질문에 도구 없이 답을 지어내던 것 · 템플릿 개수를 틀리던 것 · 답에 다른 언어와 표가 섞이던 것** (`internal/assistant/{domain/tool_first.go,domain/prompt.go,usecase/chat.go,adapter/llm/openai_compat.go,adapter/llm/anthropic.go}`, `internal/mcp/tools_read.go`, `website/docs/reference/mcp{,.en}.md`): 10-25 시연에서 "등록된 클러스터 목록" 에 도구를 부르지 않고 "클러스터가 없다" 고 답했고(실제 2개), 템플릿 개수는 물을 때마다 3 · 6 · 10개로 달랐으며, 한국어 답에 중국어 문장과 마크다운 표가 섞였다. 원인 셋 — 모델이 도구 호출을 건너뛴 것, `template_list` 가 템플릿 원문(계획 프로필 · 자원 표)을 통째로 돌려줘 11개면 도구 결과 상한 12,000자에 잘려 모델이 잘린 목록을 센 것, 언어 · 서식 규칙 부재. 이제 스택 · 클러스터 · 템플릿 · 설치 · 로그를 묻는 질문(`domain.RequiresToolFirst`)은 첫 라운드의 `tool_choice` 를 `required`(Anthropic 은 `any`)로 보내 도구부터 부르고, `template_list` 는 `count` 와 템플릿별 id · name · 용도 · 자원 · 도구(이름 + 버전)만 돌려주며, 시스템 프롬프트에 "도구 결과로만 · 개수는 count 그대로 · 사용자 언어 하나로만 · 표 대신 글머리표" 규칙을 더했다. Upstage(solar-pro4)가 `tool_choice: required` 를 받는 것은 실호출로 확인했다.

- **의존성 스캔이 Maven 프로젝트에서 Maven Central 429 로 전부 막히던 것** (`internal/cicd/adapter/scaffold/dependency_scan.go`, `docs/11_기능설계/Nullus_의존성_취약점_스캔_설계.md`): 전자정부 표준프레임워크 샘플(Boot · Web) 파이프라인이 둘 다 `dependency-scan` 에서 죽었다 — Trivy 가 pom.xml 의 전이 의존성을 풀려고 pom 을 하나씩 Maven Central 에서 받다가 `429 Too Many Requests`(Retry-After 1800) 를 맞고, 스캐너 장애 차단 정책에 따라 빌드까지 못 갔다(10-26 실측). 이제 `trivy fs` 에 `--offline-scan` 을 준다 — 원격 저장소를 묻지 않고 락파일 · pom 에 적힌 것만 본다. Maven 의 전이 의존성은 이미지 스캔 단계가 빌드된 이미지의 jar 로 본다(실제로 들어간 것을 보는 쪽). 에어갭에서는 원래 이렇게 돌았다.

- **상단 헤더의 작업 알림 패널이 페이지 헤더에 가려 홈 말고는 보이지 않았다 — 상단 헤더를 페이지 헤더 위 층에 세운다** (`web/src/components/layout/header.tsx`, `web/scripts/generate-theme.mjs`, `web/src/theme/tokens.generated.css`): 종(진행 중 작업)을 누르면 패널이 열리지만, 화면마다 sticky 로 붙는 페이지 헤더(`--z-page-header: 30`)와 패널(`z-30`)의 층이 같아 DOM 순서가 뒤인 페이지 헤더가 패널을 덮었다 — 페이지 헤더가 있는 거의 모든 화면에서 그림자만 보였다(로컬 시연 녹화의 파이프라인 로그 화면에서 발견). 상단 헤더를 `relative` 로 세우고 새 층 `--z-app-header: 35`(페이지 헤더 30 과 사이드바 40 사이)를 준다 — 헤더 안의 드롭다운이 함께 올라간다. 모달(50)은 여전히 위다.

- **AI 어시스턴트 답변의 마크다운 기호가 그대로 보였다 — 제목 · 목록 · 굵게 · 코드를 그려서 보인다** (`web/src/features/assistant/components/{assistant-text.tsx,assistant-panel.tsx}`): 모델(Upstage Solar 등)은 지시와 무관하게 마크다운으로 답하는 일이 많아 패널에 `**completed**`, `#### 스토리지 구성` 이 그대로 찍혔다(로컬 시연 녹화에서 발견). 답변의 제목(`#`) · 글머리 목록(`-` · `*`) · 번호 목록 · 표(`| … |`) · 굵게(`**`) · 인라인 코드 · 코드 블록만 그린다. HTML 은 만들지 않고 React 요소로만 그려 답변에 섞인 태그는 글자로 보인다. 사용자가 쓴 글은 그대로 둔다.
- **MCP `stack_deploy` 가 stack.yaml 을 생성 API 가 받는 모양으로 바꿔 보낸다 · 배포만 실패하면 만든 스택 ID 를 알린다 · SCM PAT 가 생성 본문으로 새지 않는다** (`internal/mcp/{tools_write.go,tools_read.go}`, `website/docs/reference/mcp{,.en}.md`): `stack_deploy` 가 stack.yaml 을 그대로 `POST /api/v1/stacks` 에 넘겨, 서버는 `cluster_id` · `golden_path_id` 를 빈 값으로 받았다(테스트는 스키마에 없는 모양으로 목 API 만 확인해 통과했다). 이제 스키마 §1.2 대로 `name` · `cluster` · `namespace` · `template` 을 `name` · `cluster_id` · `namespace` · `golden_path_id` 로 옮긴다 — `cluster` 가 UUID 면 그대로 쓰고, 이름이면 `/admin/clusters` 로 ID 를 찾는다(이 목록은 admin 전용이라 다른 역할은 ID 를 넣는다). `name` · `cluster` 가 없거나 이름이 없거나 둘 이상이면 생성 전에 거부한다. 생성 뒤 배포 요청만 실패하면 오류에 만든 스택 ID 를 담고 다시 부르지 말라고 알린다 — 모델이 재시도해 스택이 하나 더 생기던 길이다. 생성 본문에서 지우는 시크릿 키에 스키마의 실제 PAT 키 `personal_access_token` 이 빠져 있어 `config.source_control` 의 토큰이 평문 JSONB(`stacks.config`)에 저장될 수 있었다 — 더했다.

- **e2e 가 개발 모드 API 의 요청 한도에 걸려 간헐적으로 실패했다 — 한도를 설정으로 덮을 수 있게 하고 CI e2e 는 넉넉히 띄운다** (`internal/shared/middleware/rate_limiter.go`, `internal/shared/config/config.go`, `cmd/api/main.go`, `configs/config.yaml`, `.github/workflows/ci.yml`, `website/docs/reference/config{,.en}.md`): 개발 모드는 인증이 없어 모든 요청을 IP 하나로 세고 분당 300 에서 429 를 낸다. e2e 는 워커 둘이 한 IP 에서 화면을 동시에 열어 가장 붐빌 때 분당 310 건을 보냈고(그중 17% 는 #360 의 화면마다 한 번 하는 어시스턴트 상태 조회), 넘는 순간 걸린 테스트가 빈 화면을 보고 실패했다 — PR 에서 `A6: Organization 상태 드롭다운 존재` 가 두 번 연속 조직 목록 0개로 떨어졌고, 로컬에서 CI 와 같은 조건으로 돌리면 main 도 같은 자리에서 실패했다. 한도를 `server.rate_limit.{authenticated,unauthenticated,ip_ceiling}`(환경변수 `NULLUS_SERVER_RATE_LIMIT_*`, 차트 ConfigMap 에 없어도 먹게 따로 묶었다)으로 덮을 수 있게 했다 — 0 이하는 기본값(사용자 300 · 미인증 30 · IP 상한 600), development 의 미인증 한도는 덮은 사용자 한도를 따라가고, 사용자 · 미인증 한도를 올리면 IP 상한도 따라 오른다(사용자 한도의 2배 — 명시한 IP 상한은 그대로, 사용자 한도보다 낮으면 기동 로그에 경고). 로그인 · 배포 한도는 덮지 않는다. 운영 기본값은 바뀌지 않는다(테스트로 고정). CI 의 e2e API 는 사용자 6000 · IP 12000 으로 띄운다. 로컬 재현(빈 DB + 개발 모드 API + Playwright 워커 2): 기본 한도에서 429 70건 · A6 실패 → 덮은 한도에서 429 0건 · A6 통과.

- **오브젝트 스토리지가 SILO 마크 옆에 "MinIO" 로 적히고, 마법사로 만든 스택에서는 `minio` · `seaweedfs` id 가 그대로 보였다 — 이름을 설치되는 것에 맞춘다** (`web/src/features/stack/utils/tool-logo.ts`, `web/src/features/stack/{components,pages,utils}/**`, `web/src/features/observability/components/**`, `web/src/features/cicd/pages/cicd-golden-path-page.tsx`, `web/src/features/home/utils/support-tools.ts`, `web/src/i18n/{en,ko}.json`, `internal/stack/domain/object_storage.go`): `minio` 슬롯으로 서는 것은 MinIO 포크 SILO(`pgsty/silo`)라 마크는 이미 `silo.svg` 였는데 이름은 "MinIO" 여서 둘이 다른 제품을 가리켰다. 스택 설정에는 마법사가 고른 구현체 id 가 그대로 들어가 파이프라인 그림 · 스택 정보 · 워크로드 · 모니터링 화면에 `minio` · `seaweedfs` 가 보였다. 이제 화면 이름은 `toolDisplayName()` 한곳에서 정한다 — `minio` · `MinIO` · `SILO` 는 "MinIO (SILO)", `seaweedfs` 는 "SeaweedFS", 그 밖의 도구는 저장된 그대로. Storage 탭 선택지 · 도구 추가 화면 · 홈 지원 도구 띠 · 호환성 게이트 문구와 백엔드 표시 이름(오류 메시지)도 같은 이름을 쓴다. 접속 주소 · 자격 조회 · 호환성 매트릭스 대조 · 이름→id 변환은 원래 이름을 그대로 쓴다(매트릭스 기준 이름은 "MinIO"). UI 인벤토리 스냅샷에서는 이름을 바꾼 두 문자열("MinIO" 라벨 · "MinIO:")만 뺐다.

- **세션이 끝난 뒤 링크로 들어오면 로그인 뒤 홈으로 떨어졌다 — 열려던 화면으로 돌아간다** (`web/src/lib/{oidc-return-path.ts,oidc-providers.ts}`, `web/src/main.tsx`, `web/src/App.tsx`, `web/src/components/shared/protected-route.tsx`, `web/src/features/auth/pages/login-page.tsx`): Keycloak 액세스 토큰(기본 5분)이 만료된 채 북마크 · 알림 · 문서의 딥링크(예: `/cicd/list?pipeline=…&tab=history`)로 들어오면 ProtectedRoute 가 `/login` 으로, 로그인 화면이 IdP 로 보냈다. IdP 는 `redirect_uri`(`/`)로만 돌아와 열려던 화면 대신 홈이 떴다(로컬 E2E 시연 14단계에서 GitLab · Argo CD 를 다녀온 뒤 Nullus 실행 기록 대신 홈이 녹화됐다). 이제 ProtectedRoute 가 열려던 경로를 로그인 화면에 넘기고, 로그인 화면이 그것을 `signinRedirect` 의 `state` 에 실어 보내며, 콜백(`onSigninCallback`)이 라우터로 그 경로에 옮긴다 — 라우터는 콜백보다 먼저 만들어져 있어 `history.replaceState` 만으로는 화면이 바뀌지 않고, 콜백이 이동을 기다려 홈이 잠깐 비치지 않는다. 토큰 갱신이 실패해(IdP 세션 만료 등) 복구 경로로 다시 로그인할 때도 지금 화면을 싣는다. 돌아갈 경로는 문자열이 아니라 URL 로 해석한 결과로 검사해 앱 밖 주소(`//host` · `/\host` · 탭이나 점 경로가 접혀 `//host` 가 되는 값 · 외부 URL) · 로그인 화면 · 홈은 받지 않는다. OIDC 로그인 경로만 고쳤다(비밀번호 로그인은 그대로 역할별 첫 화면). 실측: 로그인 뒤 저장된 OIDC 사용자를 만료시키고 `/cicd/list?x=1` 을 열면 `/login` → Keycloak SSO → `/` → `/cicd/list?x=1` 로 돌아온다(수정 전에는 `/`).

- **Gitea · Jenkins 스택에서 파이프라인을 지워도 파이프라인 자격증명이 남았다 — ExternalSecret · ESO Secret · OpenBao 값을 회수한다** (`internal/cicd/usecase/delete_pipeline.go`, `internal/cicd/adapter/gitea/pipeline_credentials.go`, `internal/cicd/adapter/kube/externalsecret_deleter.go`, `internal/cicd/port/scm_bundle.go`, `internal/shared/secrets/{store.go,openbao_store.go,apiserver_proxy.go}`, `internal/shared/externalsecret/renderer.go`, `internal/stack/adapter/helm/openbao-bootstrap.go`): CI 변수 저장소가 없는 Gitea 스택은 파이프라인 자격증명을 OpenBao(`kv/nullus/<env>/<org>/cicd/pipelines/<앱>/`) → 스택 네임스페이스의 ExternalSecret `nullus-ci-<앱>` → ESO Secret 으로 나른다. 파이프라인을 지워도 셋 다 남았다. 이제 CI job 처럼 **체크박스와 상관없이** 회수한다(자격증명은 CI job 만 쓴다). ExternalSecret 을 먼저 지우고(ESO Secret 은 `creationPolicy: Owner` 의 소유자 참조로 GC) 금고 값을 지운다 — 금고를 먼저 비우면 남은 ExternalSecret 이 동기화하다 실패한다. ExternalSecret 은 플랫폼 표시가 있거나, 표시가 붙기 전에 만든 것이면 원격 키가 모두 그 파이프라인 경로 아래일 때만 지운다(같은 네임스페이스에서 스택 모듈도 같은 SecretStore 로 ExternalSecret 을 만든다 · UID 전제 조건). 새로 만드는 ExternalSecret 에는 `app.kubernetes.io/managed-by: nullus-cicd` 를 붙인다. 금고 값은 키 목록을 기억하지 않고 경로 아래를 통째로 지운다(재프로비저닝 전의 옛 키까지). 실패해도 나머지 삭제는 이어 가고 경고로 알린다. **경로 탈출을 막는다**(검토에서 재현): client-go 의 proxy 요청은 경로를 정리(path.Join)해서 보내므로 `..` 라는 이름의 파이프라인을 지우면 `pipelines/../pipelines/<다른 앱>/…` 이 조직의 다른 파이프라인 값을 지울 수 있었다. 앱 이름은 경로 한 세그먼트만(`/` · `.` · `..` 거부 — 쓰기 · 회수 모두), 트리 삭제는 접두사와 금고가 돌려준 키에 `.` · `..` · 빈 세그먼트가 있으면 거부하고, 깊이(4단계 이상)는 정리한 뒤의 경로로 센다. 자격증명은 이름으로 찾으므로 같은 스택에 같은 이름의 다른 파이프라인이 있으면(확인하지 못해도) 지우지 않고 이유를 알린다 — 목록 조회(최근 100개)가 아니라 개수를 자르지 않는 이름 조회(`PipelineNameLookup`)로 찾는다. 경로 규칙과 정책 경로는 `internal/shared/secrets/paths.go` 한곳에 두고 깊이가 같은지 테스트한다. **금고 정책**: 컨트롤러 정책에 삭제 권한이 없었다. 부트스트랩 정책에 `kv/metadata/nullus/+/+/cicd/pipelines/+/+` 의 `delete` 만 더한다 — 끝을 `*` 로 두면 OpenBao 가 더 구체적인 `nullus/*` 규칙을 골라 delete 가 무시된다(OpenBao 2.5.5 로 확인: `*` 변형 403, `+/+` 변형 204, 경로 밖 403). 이 권한은 설치 때만 들어간다 — root token 이 폐기된 기존 스택은 금고 값이 남고 "삭제 권한이 없습니다" 로 알린다. API server proxy 를 거친 금고 오류가 client-go 의 `unknown (delete services http:openbao:8200)` 로만 보여 403 과 404 를 가릴 수 없던 것도 금고의 상태 코드 · 본문으로 바꿨다(proxy 에 DELETE 도 더했다 · 본문이 쿠버네티스 Status 인 API server 자체 오류는 그대로 둔다). **로컬 실측**(kind, GitLab 스택의 OpenBao · ESO, 운영과 같은 스택별 resolver → proxy 경로): 자격증명을 만들자 ESO 가 Secret 을 만들었고(소유자 1), 회수 경로가 ExternalSecret 을 지우자 Secret 도 GC 됐다. 이 스택은 권한 추가 전에 설치돼 금고 값은 403 → 안내 메시지로 남았다.

- **새 파이프라인의 첫 배포가 최대 3분 늦었다 — Argo CD 첫 비교를 확인하고, GitLab 스택은 커밋을 Argo CD 에 바로 알린다** (`internal/cicd/adapter/kube/argo_app_refresher.go`, `internal/cicd/adapter/gitlab/webhook.go`, `internal/cicd/usecase/provision_pipeline_repository.go`, `internal/cicd/adapter/provisioning/bundle_factory.go`, `internal/cicd/port/{deployer.go,ci_server.go,scm_bundle.go}`): 화면으로 만든 eGov 파이프라인이 CI 를 마친 뒤 3분 반 동안 배포되지 않았다. 원인이 둘이었다. ① 저장소 자격증명 Secret 과 Application 을 한 번에 적용하는데 Argo CD 컨트롤러는 둘을 서로 다른 감시로 받아, Secret 이 보이기 전에 첫 비교를 돌려 `authentication required` 로 끝났고 다음 정기 재조정(3분)까지 그대로였다. ② Argo CD 는 3분 폴링으로만 새 커밋을 알아, CI 의 배포 되커밋 뒤에도 최대 3분을 기다렸다. 이제 Application 을 만든 직후 최대 20초 동안 첫 비교를 보고, 비교 오류면 `argocd.argoproj.io/refresh` 로 다시 읽게 한다(최대 2회 — 실패가 쌓이면 repo-server 가 그 앱의 생성을 멈춘다). 처리됐는지는 주석이 지워졌는지로만 본다 — `reconciledAt` 은 초 단위라 같은 초 안에 다시 비교하면 바뀌지 않는다(검토에서 찾은 거짓 실패). 그래도 못 읽으면 자격증명 · 경로 문제이므로 생성 경고로 알린다. GitLab 스택은 저장소에 Argo CD 서버(`argo-cd-argocd-server.<ns>.svc:80/api/webhook` — 클러스터 도메인을 가정하지 않는다)로 가는 push webhook 을 건다. GitLab 은 기본으로 사설망 webhook 을 막으므로 그 호스트의 80 포트 하나만 `outbound_local_requests_allowlist_raw` 에 더한다(전체 허용은 켜지 않는다 · 관리자 항목은 그대로 · 응답에 목록이 없으면 덮어쓰지 않는다 · root 자동화 PAT 로). GitLab 17.7 은 배열 인자(`outbound_local_requests_whitelist`)를 400 으로 거부하고, 설정을 프로세스마다 최대 1분 캐시해 목록을 바꾼 직후의 생성이 `422 Invalid url given` 으로 막힌다(둘 다 실측) — 원문 인자를 쓰고, 막히면 생성 요청을 붙잡지 않고 뒤에서 10초 간격으로 최대 2분 다시 건다. 생성 응답에 경고가 있으면 화면이 자동 실행을 멈추므로 webhook 실패는 경고하지 않고 서버 로그에만 남긴다(배포는 늦을 뿐 된다). 정의 갱신도 webhook 을 다시 걸어, 이전에 만든 파이프라인이나 재시도가 API 재시작으로 끊긴 파이프라인을 메운다. GitHub(사설 클러스터에 닿지 못함) · Gitea(기본 `ALLOWED_HOST_LIST=external`, 설치 때만 바꿀 수 있음)는 webhook 없이 첫 비교 확인만 한다. **로컬 실측**(kind, GitLab 스택, eGov 부트 샘플): 자격증명 없는 private 저장소로 첫 비교를 `authentication required` 로 만든 뒤 자격증명을 넣자 refresher 가 1초 만에 회복시켰다. 같은 시각에 만든 파이프라인들에서 배포 되커밋 → Argo CD 동기화가 webhook 없이 85초, webhook 으로 2초 · 1초였다(Argo CD 서버가 `Received push event` 를 받았다 — 1초 쪽은 플랫폼이 허용 목록을 넣고 직접 건 webhook). 셋 다 Healthy.

- **파이프라인을 클러스터 리소스까지 지워도 플랫폼이 넣은 Secret 두 개가 남았다 — 앱별 pull 자격증명과 CD 저장소 자격증명을 함께 회수한다** (`internal/cicd/usecase/delete_pipeline.go`, `internal/cicd/adapter/kube/secret_deleter.go`, `internal/cicd/port/deployer.go`, `internal/cicd/adapter/argocd/repository_secret.go`): 파이프라인을 만들면 플랫폼이 앱 네임스페이스에 이미지 pull 자격증명(`nullus-registry-<앱>`)을, CD 도구 네임스페이스에 저장소 자격증명(`nullus-repo-<앱>`)을 직접 넣는다. 둘 다 Argo CD 가 배포한 것이 아니어서 Application 을 지워도 남았고, 삭제기는 Deployment · Service · Ingress 만 지웠다. pull 자격증명을 앱마다 따로 두게 된 뒤로는 파이프라인을 지울 때마다 Secret 이 하나씩 쌓이고, 지워진 저장소의 토큰을 든 채 남는다. 이제 "클러스터 리소스" 를 골라 지우면 두 Secret 도 지운다. 이름으로 찾되 **플랫폼 표시(`app.kubernetes.io/managed-by=nullus-cicd`)가 없으면 이름이 같아도 지우지 않고**, 읽은 그 객체만 지운다(UID 전제 조건). 이미 없으면 성공이고, 지우지 못하면 레코드를 남겨 다시 시도할 수 있게 한다. 스택이 사라져 CD 네임스페이스를 모르면 저장소 자격증명은 남긴다. 클러스터 리소스를 고르지 않은 삭제는 Application 이 남으므로 두 Secret 도 그대로 둔다. **로컬 실측**(kind, GitLab 스택): 화면으로 만든 eGov 웹 샘플 파이프라인을 세 항목 모두 골라 지웠을 때 저장소 · Argo CD Application · 워크로드는 사라지고 두 Secret 만 남는 것을 보고 고쳤다. Gitea · Jenkins 스택이 하나 더 넣는 파이프라인 자격증명은 아래 항목에서 회수한다. 저장된 파이프라인 이름에 공백이 섞여 있어도 만들 때처럼 다듬은 이름으로 찾는다.

- **앱 배포 화면이 스택 모드에서 저장소 경로를 입력받았지만 서버는 그 값을 쓰지 않았다 — 실제로 만들어질 저장소를 보여 준다** (`web/src/features/cicd/pages/developer-deploy-page.tsx`, `internal/cicd/adapter/provisioning/repository_location.go`, `internal/cicd/adapter/handler/pipeline_handler.go`, `internal/cicd/port/repository_location.go`): 스택에 묶인 파이프라인의 저장소는 언제나 `<그룹>/<앱 이름>` 으로 만들어지고(그룹은 GitLab · Gitea 면 `NULLUS_SCM_GROUP`, GitHub 이면 연동의 organization), 화면이 받은 Source Repository(`root/spring-sample.git` 기본값) · Dockerfile Repository · Image Registry 는 서버가 덮어쓰거나 쓰지 않았다 — 입력한 주소와 실제 저장소가 달랐다. 새 `GET /api/v1/cicd/repository-location?stack_id=` 가 그룹과 웹 주소를 알려 주고(토큰 발급 · SCM 호출 없음), 화면은 세 칸을 읽기 전용으로 바꿔 `<SCM 주소>/<그룹>/<앱 이름>` · "저장소 루트의 Dockerfile" · "플랫폼이 스택 레지스트리에 정합니다" 를 보여 준다. 쓰이지 않던 `dockerfile_path` · `IMAGE_REGISTRY_URL` 은 보내지 않는다. 자리를 알 수 없는 서버에서는 예전처럼 입력받는다.

- **파이프라인을 만들자마자 실행하면 같은 커밋의 파이프라인이 둘 생겨 하나의 deploy 가 실패했다** (`internal/cicd/adapter/gitlab/pipeline_trigger.go`, `internal/cicd/adapter/github/workflow_trigger.go`): 앱 배포 화면은 파이프라인을 만든 직후 "실행" 을 부른다. 트리거는 그 브랜치의 최신 실행이 **이미 돌고 있으면** 붙었지만, 스캐폴딩 커밋의 push 실행은 커밋 API 응답보다 몇 초 늦게 나타나 그 사이에 온 실행 요청은 새 실행을 만들었다 — 두 실행의 deploy 가 같은 브랜치에 태그를 되커밋해 둘째가 non-fast-forward 로 `script_failure` 가 됐다(앱 배포 자체는 다른 쪽으로 됐다, 2026-10-18 로컬 시연). 이제 GitLab CI · GitHub Actions 트리거가 브랜치 머리 커밋이 2분 안에 생겼고 그 커밋의 실행이 아직 없으면 최대 20초(2초 간격) 기다린다. 돌고 있는 것이 나타나면 거기에 붙고, 이미 끝났거나 `[skip ci]` 로 건너뛴 것이면 새로 만든다. 오래된 커밋이나 조회 실패는 기다리지 않는다(예전 동작).

- **arm64 클러스터에서 JS·CSS 가 든 저장소의 SAST 가 분석 실패로 끝나 배포가 막혔다 — 스캐너 이미지에 Node.js** (`deploy/images/sonar-scanner/Dockerfile`, `internal/shared/domain/runtime_images_test.go`): SonarQube 의 JS/TS/CSS 분석기는 Node 런타임을 플랫폼별로 내장하는데 `LINUX_ARM64` 용은 없어 PATH 의 `node` 를 찾는다. 우리 스캐너 이미지(`nullus-sonar-scanner`)는 "JS/TS 분석은 내장 분석기가 한다" 는 전제로 node 를 빼 두었고, 그래서 arm64 노드에서는 `.js`·`.css` 가 하나만 있어도 분석 전체가 `EXECUTION FAILURE` 로 끝나고 SAST 를 기다리는 deploy 가 돌지 않았다(React 스캐폴드·정적 자산이 있는 앱 모두). 실행 단계에 `nodejs22` 를 설치하고 빌드가 `node --version` 으로 확인한다. amd64 는 내장 런타임을 쓰므로 동작이 같다. **로컬 실측**(kind arm64, SonarQube 26.9.0 Community, 전자정부 표준프레임워크 샘플 두 개): 수정 전 이미지는 두 저장소 모두 `Error when running: 'node -v'` 로 실패했고, 이 Dockerfile 로 구운 이미지를 노드에 적재해 다시 돌리자 두 저장소 모두 SAST 통과 → deploy 까지 갔다. **태그에 이미지 리비전을 붙인다** — 태그가 스캐너 버전 그대로면 CD 가 다시 밀어도 이미 받아 둔 노드는 옛 이미지를 계속 쓴다(쿠버네티스 기본 pull 정책 IfNotPresent). Dockerfile 에 `NULLUS_IMAGE_REVISION` 을 두고 태그를 `<스캐너 버전>-<리비전>`(이번 `8.1.0.6389-2`)으로 하며, CD · 이미지 스캔 · 로컬 빌드가 `scripts/sonar-scanner-image-tag.sh` 하나로 태그를 정한다(코드 상수 · 에어갭 목록은 테스트로 묶었다). 새 파이프라인은 새 태그를 쓰고, 기존 파이프라인은 정의 갱신으로 받는다. ghcr 의 새 태그도 첫 push 뒤 공개 여부를 확인한다(릴리즈 정책 §7.1).

- **SAST 가 분석 자체를 못 했는데 "Quality Gate 를 통과하지 못했습니다" 로 안내했다 — 경고 정책이면 분석 실패가 통과로 넘어갔다** (`internal/cicd/adapter/scaffold/sast.go`, `internal/cicd/domain/sast_result.go`): 분석 스크립트와 실행 기록 판정이 sonar-scanner 종료 코드 3 을 Quality Gate 실패로 읽었다. 그런데 SonarScanner CLI 는 엔진 단계의 실패를 모두 3(SCANNER_ENGINE_ERROR)으로 끝낸다 — arm64 에서 Node 가 없어 JS 분석이 죽은 실행도 3 이었다. 그래서 스택 정책이 경고(`NULLUS_SAST_ON_GATE_FAILURE=warn`)면 분석하지 않은 코드가 "경고 정책에 따라 통과" 로 배포됐고, 화면은 분석기 장애를 보안 문제로 보여 줬다. 게이트 판정은 분석을 서버에 올린 뒤에만 있으므로 이제 **올렸다는 표시(`.scannerwork/report-task.txt` · 리포트의 `ce_task_id`)가 있는 3 만** Quality Gate 실패로 보고, 나머지는 분석기 장애 정책(`NULLUS_SCAN_ON_UNREACHABLE`)을 따른다. 기존 파이프라인은 정의 갱신으로 새 스크립트를 받는다(판정은 기존 리포트에도 바로 적용). **로컬 실측**(kind arm64, SonarQube 26.9): Node 가 없는 스캐너로 JS·CSS 가 든 저장소를 경고 정책으로 돌리자 리포트가 `scanner_exit_code:3 · ce_task_id:""` 를 남겼고, 새 스크립트는 "정적 분석을 수행하지 못했습니다 — 분석기 장애 시 차단 정책입니다" 로 막았다(예전 스크립트였다면 통과).

- **앱 HTTPRoute 가 스택 게이트웨이에 붙지 않아 앱 주소가 404 였다 — 스택 네임스페이스의 실제 게이트웨이를 찾아 붙인다** (`internal/cicd/adapter/kube/gateway_locator.go`, `internal/cicd/adapter/provisioning/bundle_factory.go`, `internal/cicd/port/gateway.go`): 스택은 게이트웨이를 만드는 길이 둘이고 이름 규칙도 둘이다 — 화면 설치(`install-manifest-builders.ts`)는 `<스택 이름>-gateway`, 화면이 게이트웨이 매니페스트를 보내지 않는 설치(런북 `stack-up` 등)는 서버 기본값(`manifest-builders.go`)이 **접근 도메인**에서 이름을 만든다(`nullus.local` → `nullus-local-gateway`). 파이프라인은 앞엣것만 가정해, 뒤엣것으로 설치한 스택에서는 앱 HTTPRoute 가 없는 게이트웨이를 가리켰다 — 어느 컨트롤러도 집지 않아 status 도 비고 주소만 404 였다. 이제 파이프라인을 만들 때 스택 네임스페이스의 Gateway 를 조회해 화면 규칙의 이름이 있으면 그것, 아니면 하나뿐인 것(여럿이면 Nullus 라벨이 붙은 하나)에 붙인다. 하나로 고를 수 없거나 클러스터에 닿지 못하면 지금처럼 계산한 이름을 쓴다(생성을 막지 않는다). 스택 쪽 이름 규칙은 바꾸지 않았다 — 설치된 스택의 게이트웨이 단계가 다시 돌 때 같은 리스너의 게이트웨이가 하나 더 생긴다. 이미 만든 파이프라인의 `deploy/httproute.yaml` 은 사용자 파일이라 고치지 않는다(`parentRefs` 를 직접 고치거나 파이프라인을 다시 만든다). **로컬 실측**(kind, 런북 `stack-up` 으로 설치한 GitLab 스택): 기존 앱 라우트는 `<스택>-gateway` 를 가리켜 404 였고, 수정 코드로 만든 앱의 라우트는 `nullus-local-gateway` 에 `Accepted=True · ResolvedRefs=True` 로 붙었고 게이트웨이를 거친 요청이 200 으로 앱에 닿았다.

- **한 네임스페이스에 앱을 둘 이상 두면 앞 앱의 이미지 pull 이 막혔다 — pull 자격증명을 앱마다 따로 둔다** (`internal/shared/domain/app_namespace.go`, `internal/cicd/adapter/kube/pull_secret.go`, `internal/cicd/adapter/scaffold/renderer.go`, `internal/cicd/usecase/provision_pipeline_repository.go`, `internal/backup/adapter/kube/resource_dumper.go`): 파이프라인을 만들면 앱 네임스페이스에 pull Secret 을 만드는데 이름이 네임스페이스마다 하나(`nullus-registry`)였다. GitLab 프로젝트 레지스트리의 토큰은 그 프로젝트 이미지만 읽으므로, 같은 네임스페이스에 둘째 앱을 만들면 첫 앱의 토큰이 덮어써져 첫 앱의 다음 pull 이 `insufficient_scope: authorization failed` 로 막혔다(앱 배포 화면의 네임스페이스 기본값이 첫 네임스페이스라 흔히 겹친다). 이제 Secret 은 `nullus-registry-<앱>` 이고 Deployment 가 그 이름을 참조한다. 이미 만든 파이프라인은 그대로 `nullus-registry` 를 쓰며, 새 파이프라인이 그 Secret 을 더 이상 덮지 않는다. 백업은 이름 하나가 아니라 라벨(`app.kubernetes.io/managed-by=nullus-cicd`)과 종류(`kubernetes.io/dockerconfigjson`)로 골라 앱별·기존 이름을 모두 담는다. **로컬 실측**(kind, GitLab + Argo CD): 같은 네임스페이스의 둘째 앱이 첫 앱의 Secret 을 덮어 첫 앱이 ImagePullBackOff 에 빠지는 것을 재현했고, 수정 코드로 같은 네임스페이스에 새 앱을 만들자 `nullus-registry-<앱>` 이 따로 생기고 기존 `nullus-registry` 는 바뀌지 않았다 — 새 앱과 기존 앱 모두 Running · Argo CD Healthy.

- **문서 캡처의 앱 배포 화면에서 저장소·레지스트리 주소가 빈 칸으로 찍히던 것** (`web/e2e/shots/{fixtures.ts,docs-shots.spec.ts}`, `website/docs/assets/screens/app-deploy-{light,dark}.png`): 연동 픽스처의 `component_type` 을 `source_repository` · `container_registry` 로 적었는데 서버가 내는 이름은 `code_repository` · `package_registry` · `image_registry` 다(`stack_handler.go:205-209`). 화면이 주소를 못 찾아 앞단이 빈 채로 찍혔다 — 화면이 깨진 것은 아니고 그림만 덜 사실적이었다.

  서버가 내는 다섯 가지로 맞추고, **캡처가 그것을 확인하게 했다.** 앱 배포 캡처는 스택을 고른 뒤 주소 칸에 실제 값이 들어갔는지 보고 통과한다 — 이름이 또 어긋나면 빈 그림이 조용히 실리지 않고 캡처가 실패한다. 값이 `disabled` 입력칸에 있어 `getByDisplayValue` 로는 잡히지 않아, 입력칸 값을 직접 읽어 확인한다.

  그 김에 캡처 전에 화면을 만질 수 있는 `prepare` 단계를 두어, 빈 폼 대신 **스택이 선택된 상태**를 찍는다. MUI Select 는 네이티브 `<select>` 가 아니라 열어서 항목을 눌러야 하고, 누른 뒤에는 포커스 테두리와 드롭다운 잔상이 남아 둘 다 치웠다(목록보다 바깥 래퍼가 늦게 사라진다).

  다시 찍은 42장 중 **33장은 바이트까지 같았다** — 캡처가 결정적이라는 뜻이다.

- **앱 배포 화면이 스택 연동 응답 한 줄 때문에 흰 화면이 되던 것** (`web/src/features/cicd/pages/developer-deploy-page.tsx`): 저장소·레지스트리 주소의 기본값을 읽는 코드가 `integrationsData?.integrations.find(...)` 로 **중간만** 옵셔널 체이닝했다. 응답 객체는 있고 `integrations` 키만 없으면 `Cannot read properties of undefined (reading 'find')` 를 그대로 던지고, 에러 경계가 받아 화면 전체가 사라진다. **developer 가 로그인하면 바로 오는 화면**이라 흰 화면이 그대로 첫인상이 된다 — 설치가 끝나지 않은 스택이나 프록시가 돌려주는 다른 모양의 본문에서 난다.

  배열인지까지 확인하고 쓰도록 고쳤다. 연동을 못 읽으면 주소 앞단만 비고 나머지 입력은 평소대로 된다. 문서 사이트의 화면 캡처를 만들다 드러났다 — 고정 응답이 그 키를 빠뜨리자 캡처가 에러 화면으로 찍혔다. 저장소 전체에서 같은 패턴(`?.키.메서드`)을 훑어 다른 곳에는 없는 것을 확인했다.

  테스트 4건: `integrations` 키 없음 · `null` · 응답이 빈 문자열일 때 화면이 뜨는지, 연동을 못 읽을 때 주소 앞단이 비는지. 주소가 제대로 올 때 앞단이 채워지는 것은 기존 테스트가 지킨다.

- **로컬 E2E 가이드 — `NULLUS_LOCAL_DOMAIN` 이 2단계 한 번으로 끝나는 것처럼 읽히던 것** (`docs/50_운영/Nullus_로컬_E2E_가이드.html`): 컨테이너 · 클러스터 · 볼륨 · 호스트 `/etc/hosts` 까지 비운 환경에서 가이드를 글자 그대로 다시 돌려(5차) 결함 2건을 찾았다. 앞선 리허설들은 이전 실행이 `/etc/hosts` 에 남긴 줄과 셸에 남은 환경 변수 덕에 둘 다 가려져 있었다.

  **① 2단계가 호스트 `/etc/hosts` 를 넣으라고 하지 않았다.** `up` 이 `NULLUS_LOCAL_DOMAIN` 을 보고 API · 포털의 OIDC issuer 를 `http://keycloak.<도메인>:8180/realms/nullus` 로 잡는데, `setup-local-domain.sh` 가 넣는 것은 클러스터 안 CoreDNS 뿐이다. 호스트 쪽은 그 스크립트의 `--apply-hosts`(또는 출력되는 `sudo` 명령)가 넣는데 가이드 어디에도 없었다. 실측: 넣기 전 `curl http://keycloak.nullus.local:8180/...` → `000 Could not resolve host`, `localhost:8180` → `200` — 3단계가 "로그인으로 넘어간다" 고 적은 그 주소를 브라우저가 찾지 못하는 상태다. 넣은 뒤 같은 주소가 `200`, 로그인 3/3. 5단계의 `port-forward-gateway.sh --hosts` 는 도구 이름만 다루고 `keycloak.<도메인>` 은 포함하지 않아 대신 쓸 수 없다. 2단계를 `--apply-hosts` 로 고치고 경고를 달았다.

  **② 6단계 · 13단계의 `refresh` 가 issuer 를 되돌렸다.** 이 값은 셸 환경 변수라 `~/.nullus-api.env` 에 들어 있지 않다. 가이드 그대로 새 셸에서 `refresh` 를 돌리자 `NULLUS_AUTH_OIDC_ISSUER_URL` 이 `http://keycloak.nullus.local:8180/realms/nullus` → `http://localhost:8180/realms/nullus` 로, `web/.env.development.local` 의 `VITE_OIDC_AUTHORITY` 도 함께 바뀌었다. 같은 시점 이미 설치된 Grafana · MinIO 는 `keycloak.nullus.local:8180` 을 그대로 쓰고 있어 포털과 도구의 issuer 가 갈라진다(그 뒤 스택을 새로 깔면 2단계가 경고한 `installing_minio` 실패가 되살아난다). 3단계 환경 파일에 `NULLUS_LOCAL_DOMAIN` 을 넣고 두 `refresh` 앞에 `source ~/.nullus-e2e.env` 를 두어 셸이 물려받게 했다.

  함께: 5단계의 내부 CA 신뢰 명령에 리눅스(`update-ca-certificates`) 줄을 더했다(그때까지 macOS `security` 뿐이었다). 13단계의 "복구 뒤 SonarQube 프로젝트 생존" 확인 항목을 `코드 기준` → `실측 기록` 으로 올렸다 — 복구 뒤 백업 전 비밀번호로 `valid=true`, 프로젝트 `demo-api` 와 측정값(`ncloc=81` · `bugs=0` · `code_smells=2`)이 그대로였다.

  **같은 5차 실행이 #327 · #328 · #330 · #331 을 머지된 `main` 에서 재확인했다**: 스택 설치 12분 51초 `completed`(파드 39) → 도구 8개 HTTPS(`-k` 없이) → 파이프라인 #1 `secret-scan · build · sast · deploy` 전부 성공, Quality Gate `PASSED` → 백업 66초 `succeeded`(1.07 GB, 정지 창 54.3초, `verify ok` 11 산출물) → **11단계 네임스페이스 삭제 202초, 회수 절차 없이**(ExternalSecret 14 · PVC 6 · 파드 38, 가이드 기록 201초와 일치) → 복구 75초 `succeeded`(PVC 6/6 출처, `dangling` 5 는 `stack_only` 의 정상) → 지문 3/3 일치 → 새 커밋으로 파이프라인 #3 성공, 이미지 `f49d8acd` → `4fad28b2`, Argo CD `Synced/Healthy`.

- **#330 이전에 깐 스택의 ESO 를 공용 오퍼레이터로 옮긴다** (`internal/stack/adapter/helm/external-secrets.go`, `scripts/runbook_local.sh`): ESO 를 클러스터 공용 네임스페이스로 옮기면서(#330) 그 전에 깐 스택은 자기 네임스페이스에 ESO 를 그대로 갖고 있었다. 남겨 두면 그 스택의 네임스페이스를 지울 때 컨트롤러가 먼저 죽어 `ExternalSecret` 의 finalizer 가 남고(#330 이 없애려던 교착이 그 스택에만 그대로 남는다), 컨트롤러 둘이 같은 `ExternalSecret` 을 조정한다. 이제 ESO 설치 단계가 돌 때 옛 릴리스를 걷어내고, 그 단계가 다시 돌지 않는 환경(이미 `completed` 인 스택만 있는 클러스터)에서는 `./scripts/runbook_local.sh eso-migrate` 로 부를 수 있다. **`helm uninstall` 을 쓰지 않는다** — uninstall 은 릴리스에 저장된 매니페스트의 자원을 전부 지우는데 거기에는 공용 ESO 가 쓰는 `ClusterRole`·`ClusterRoleBinding`·웹훅이 함께 들어 있고, 살아 있는 객체에 소유권을 재주석하거나 `helm.sh/resource-policy=keep` 을 달아도 막히지 않는다(helm 은 그 정책도 저장된 매니페스트에서 읽는다 — 2026-10-17 실측으로 두 방법 모두 `ClusterRole` 이 `NotFound` 가 되고 공용 ESO 가 `clustersecretstores ... is forbidden` 으로 돌았다). 네임스페이스 범위 워크로드와 릴리스 기록만 지우고, 클러스터 범위 자원은 소유권만 공용 릴리스로 넘긴 뒤 **공용 릴리스를 한 번 더 올려** RBAC 을 다시 렌더링한다 — 소유권을 넘겨도 `ClusterRoleBinding` 의 subject 는 옛 네임스페이스를 가리킨 채 남기 때문이다. `SecretStore` 가 참조하는 `ServiceAccount` 는 걷어낸 네임스페이스에 되돌린다. **로컬 실측 2026-10-17**: 혼재 상태(옛 릴리스가 클러스터 범위 자원 소유, CRB subject 가 옛 네임스페이스)를 재현해 걷어낸 뒤 CRB subject `external-secrets/external-secrets`, `ClusterRole` 5개 생존, 공용 ESO `forbidden` 0건, `SecretStore` Ready, `ExternalSecret` 14/14 동기화를 확인했다.

- **스택 네임스페이스를 `kubectl delete namespace` 로 지우면 끝나지 않던 것 — ESO 를 클러스터 공용 네임스페이스로 옮긴다** (`internal/stack/adapter/helm/{external-secrets.go,helm_step_metadata.go,openbao-bootstrap.go}`, `internal/stack/usecase/delete_shared_resources.go`, `docs/50_운영/Nullus_로컬_E2E_가이드.html`): ESO 가 스택 네임스페이스에 깔려 있었다. ESO 는 자기가 만든 `ExternalSecret` 에 `externalsecret-cleanup` finalizer 를 붙이고 그것을 뗄 수 있는 것은 ESO 컨트롤러뿐인데, 네임스페이스 삭제는 파드와 네임스페이스 리소스를 **병렬로** 지운다 — 컨트롤러가 먼저 죽으면 finalizer 가 영구히 남아 네임스페이스가 `Terminating` 에서 끝나지 않는다(`NamespaceFinalizersRemaining`). 앞선 두 수정(#327 metrics-server APIService, #328 웹훅 `failurePolicy`)은 다른 두 실패 조건을 없앴지만 이 컨트롤러 의존은 남아 있었다. 오퍼레이터를 `external-secrets` 네임스페이스에 하나만 두어 스택 네임스페이스보다 오래 살게 했다 — cert-manager(`cert-manager`)·metrics-server(`kube-system`) 와 같은 선례다. `SecretStore` 와 그것이 참조하는 `ServiceAccount` 는 스택 네임스페이스에 그대로 둔다(네임스페이스 범위 `SecretStore` 의 `serviceAccountRef` 는 다른 네임스페이스를 가리킬 수 없다 — ESO 가 권한 상승을 막으려고 `ClusterSecretStore` 에만 허용한다). OpenBao 의 Kubernetes Auth role 도 그 스택 네임스페이스를 묶는다. 마지막 스택을 지울 때 공용 ESO 를 회수하고(`reclaimExternalSecrets`), ESO 리소스가 어디든 남아 있으면 남긴다. **로컬 실측 2026-10-17** (같은 템플릿·ExternalSecret 14개·수동 회수 없음): 58분·30분·22분을 기다려도 `Terminating` 이던 삭제가 **201초**에 `NotFound` 로 끝났다. 가이드 11단계의 회수 절차는 이 수정 이전에 깐 스택용으로 접어 두었다.

- **ESO 검증 웹훅이 네임스페이스 삭제를 막던 것** (`internal/stack/adapter/helm/external-secrets.go`, `airgap/helm/charts-catalog-values/installer/installing_external_secrets.yaml`): ESO 차트(2.7.0)의 `externalsecret-validate` · `secretstore-validate` 는 `operations: ["CREATE","UPDATE","DELETE"]` 에 `failurePolicy: Fail` 로 붙는다 — **DELETE 까지 웹훅을 호출한다**. ESO 는 스택 네임스페이스에 깔리므로 웹훅 Service 가 가리키는 곳이 바로 지우려는 네임스페이스고, 파드가 먼저 죽으면 ExternalSecret 삭제가 웹훅 호출 실패로 거부돼 네임스페이스가 `Terminating` 에서 끝나지 않는다(`NamespaceDeletionContentFailure`). `webhook.failurePolicy: Ignore` 로 바꿔 삭제가 웹훅에 매달리지 않게 했다. 검증이 약해지는 폭은 좁다 — Nullus 의 `ExternalSecret` · `SecretStore` 는 사람이 쓰지 않고 제품이 템플릿으로 생성하며(`secret-provisioning.go`), 설치 경로는 웹훅 rollout 을 기다린 뒤 apply 한다(`InstallExternalSecrets`). 웹훅이 내려간 동안 잘못된 스펙이 들어와도 조용히 통과하는 것이 아니라 ESO 가 `status.conditions` 에 실패를 적고 Secret 을 만들지 않는다. 차트에 conversion 웹훅은 없어 이 한 값으로 삭제 의존이 사라진다(`helm template` 실측: 세 웹훅 모두 `Ignore` 로 렌더되고 이미지 집합은 바뀌지 않는다). 제품의 스택 삭제 경로는 이 웹훅을 이미 회수하므로(`delete_stack.go`), 이 변경이 메우는 것은 운영자가 `kubectl delete namespace` 로 직접 지우는 경로다.

- **metrics-server 가 스택 네임스페이스에 깔려 스택을 지우면 클러스터의 모든 네임스페이스 삭제가 교착되던 것** (`internal/stack/adapter/helm/helm_step_metadata.go`, `db/migrations/000098`): `helm_step_metadata.go` 는 이미 `Namespace: "kube-system"` 을 못박고 있었지만 실제 설치에서 그 값이 쓰이지 않았다 — `chartSpecForStep` 이 DB 메타데이터(`stack_helm_step_configs`)를 코드 기본값보다 먼저 보는데, 000056 시드의 `installing_metrics_server` 행이 `namespace = NULL` 이었기 때문이다. 기존 테스트는 `defaultChartSpecForStep` 을 직접 불러 검사했으므로 이 경로를 잡지 못했고, 핀은 사문으로 남아 있었다. 그러면 차트가 만드는 `APIService v1beta1.metrics.k8s.io` 가 스택 네임스페이스의 Service 를 가리키고, 스택을 지우면 Service 만 사라져 APIService 가 죽은 대상을 계속 가리킨다 — API discovery 가 실패하고(`metrics.k8s.io/v1beta1: stale GroupVersion discovery`) **그 클러스터의 모든 네임스페이스 삭제가 교착된다**(무관한 스택까지). 공용 애드온(cert-manager · metrics-server)은 DB 행의 네임스페이스가 비면 코드가 못박은 값으로 떨어지게 하고, 000098 이 기존 설치의 DB 행을 `kube-system` 으로 바로잡는다. **로컬 실측 2026-10-17**: 핀이 들어 있는 커밋으로 설치했는데도 `v1beta1.metrics.k8s.io` 가 `metrics-server.nullus-gitlab-argocd-sonarqube.svc` 를 가리켰고, 그 스택의 네임스페이스 삭제가 끝나지 않았다. DB 경로를 재현하는 단위 테스트와 마이그레이션 최종값 계약 테스트를 더해 둘 중 하나를 되돌리면 실패하는 것을 확인했다.

- **오브젝트 스토리지 이미지를 받을 수 없어 로컬 기동과 스택 설치가 처음부터 멈추던 것** (`internal/shared/domain`, `internal/stack/adapter/helm`, `docker-compose.dev.yaml`, `airgap/`, `scripts/`, `web/`): MinIO 는 Docker Hub 배포를 멈춘 데 이어 **quay.io 저장소도 익명 pull 을 막았다** — 2026-10-17 실측: `quay.io/minio/minio` · `quay.io/minio/mc` 가 `latest` 든 고정 RELEASE 태그든 401 unauthorized 다. 리포가 기대던 마지막 출처라 `up --kind` 가 인프라 기동에서, 스택 설치는 `installing_minio` 에서 멈춘다 (차트 5.4.0 의 기본 이미지도 같은 저장소다). MinIO 서버의 커뮤니티 포크인 **SILO**(`pgsty/silo` · `pgsty/mc`, AGPL-3.0, MinIO Inc. 와 무관)로 옮긴다 — 데이터 포맷(`.minio.sys`)·환경변수(`MINIO_*`)·프로토콜(`/minio/*` 경로, `x-minio-*` 헤더)과 `mc` 바이너리를 그대로 유지하므로 설치 코드·클라이언트·compose healthcheck 를 손대지 않는다. **라이선스가 아니라 배포가 이유다** — SILO 도 AGPL-3.0 이라 의무는 그대로 남는다(`THIRD_PARTY_NOTICES`). 차트 기본값은 설치 values 로 덮고, 그 values 에서 자동 생성되는 에어갭 목록도 따라간다. 기존 가드 테스트가 "quay.io 에서 받아야 한다" 를 고정하고 있었는데 이제 그쪽도 막혔으므로 **받을 수 없는 출처 둘(`minio/`, `quay.io/minio/`)을 모두 막는** 가드로 바꿨다. 화면의 마크도 설치되는 실물과 맞춘다 — 포크의 로고에서 원형 엠블럼만 뽑아 `tool-icons/silo.svg` 로 두고 홈 지원도구 띠와 스택 화면이 그것을 쓴다(백엔드 슬롯 이름은 `minio` 그대로다). 로컬 실측: `pgsty/silo` 가 받아지고 health `healthy`, S3 API `:9000/minio/health/live` 200, 콘솔 `:9001` 200.

- **스택 템플릿 상세에서 "이 템플릿 사용" 클릭 시 도구 구성이 마법사에 누락되던 결함 교정** (`web/src/features/stack/utils/template-overrides.ts`, `web/src/features/stack/pages/stack-template-page.tsx`, `web/src/i18n/{ko,en}.json`, #170): Lite 템플릿 등 레거시 도구 배열(`tools: string[]`)을 갖거나 `category`가 누락된 템플릿 상세에서 "이 템플릿 사용"을 눌러 마법사로 진입할 때 카테고리를 추론하지 못해 모든 슬롯이 빈 값으로 초기화되어 생성 스택에 도구가 0개로 배포되는 문제가 있었다. 도구명 기반 카테고리 역추론 폴백을 추가해 템플릿 도구(Gitea, Jenkins, Harbor, Argo CD 등)가 마법사 슬롯에 온전히 선반영되도록 교정하고, 모달 버튼 라벨을 일반 템플릿은 "이 템플릿 사용"(Use This Template), 빈 템플릿은 "빈 기반에서 시작"(Start with Empty Base)으로 명확화했다.

- **도구 추가 3단계에서 배포가 시작되지 않는데 "배포 시작됨" 토스트를 띄우던 결함을 정직한 안내로 교정한다** (`web/src/features/stack/pages/stack-add-tools-page.tsx`, `web/src/i18n/{ko,en}.json`, #169): Add Tools 3단계에서 확인 클릭 시 설정만 저장(`PATCH /stacks/:id/tools`)하고 실제 배포는 트리거하지 않으면서 "도구 추가 배포를 시작했습니다" 토스트를 띄워 배포가 진행 중인 것처럼 오해를 유발했다. 단계 타이틀을 "검토 및 저장"으로, 버튼을 "확인 및 저장"(Confirm & Save)으로 바꾸고, 토스트 안내도 "도구 설정이 저장되었습니다 (배포는 별도로 진행해야 합니다)"로 정직하게 수정했다.

- **Deploy YAML 매니페스트 로드 실패 시 네트워크/DNS 실패와 404 경로 오류를 구분해 안내한다** (`web/src/features/cicd/pages/developer-deploy-page.tsx`, #158): Developer Deploy 폼에서 매니페스트 fetch 실패 시 오류 원인을 무시하고 일괄적으로 "경로와 파일명을 확인하세요"로 표시하여 네트워크/DNS 실패 상황에서도 사용자가 경로를 잘못 입력한 것으로 오진하도록 유도했다. fetch 예외(네트워크/DNS 실패)와 HTTP 상태코드(404 경로 부재 등)를 분기하여 구체적인 원인에 맞는 안내 메시지를 노출한다.

- **`/health` 의 버전 하드코딩을 제거하고 릴리즈 태그와 동기화한다** (`cmd/api`, `Dockerfile`, `Makefile`, `.github/workflows/cd.yml`, `docs/20_개발가이드/Nullus_릴리즈 정책.md`, #239): `cmd/api/main.go` 의 `/health` 가 `"version": "0.1.0-alpha"` 로 하드코딩되어 있어 `pkg/nullusclient.MinServerVersion` 의 버전 스큐 검사가 무력화되고 배포 버전 식별이 불가능했다. `var version = "dev"` 변수로 전환하고 빌드 시 `ldflags "-X main.version=$TAG"` 를 주입하도록 파이프라인을 배선했다. 기동 로그에도 버전을 남긴다.

- **비활성 버튼이 활성 버튼과 똑같이 보이던 것** (`web/src/components/ui/button.tsx`): variant 색을 sx 로 덮으면서 MUI 의 비활성 색까지 덮여, 눌러도 아무 일이 없는 버튼이 눌릴 것처럼 보였다(알림 채널 양식의 "저장" 등 앱 전체). 공용 Button 의 비활성은 variant 색을 그대로 두고 **흐리게**(불투명도 0.45) 하고, 커서를 금지 모양으로, 호버에 반응하지 않게 했다. 진행 중(loading)은 스피너가 상태를 말하므로 흐리지 않는다. 다섯 variant 모두 테스트로 묶었고, 브라우저에서 비활성 "저장" 의 불투명도 0.45 · `not-allowed` 를 확인했다.

- **스캐폴딩한 `.gitleaks.toml` 을 gitleaks 가 설정 오류로 거부해 모든 새 앱의 첫 파이프라인이 secret-scan 에서 막히던 것** (`internal/cicd/adapter/scaffold/secret_scan.go`): 오탐 자리로 넣은 `[allowlist]` 에 검사 항목(paths·regexes 등)이 하나도 없었다. gitleaks v8.30.1 은 이것을 "[[allowlists]] must contain at least one check" 로 거부하고 종료 코드 1 로 끝나, 단계가 "스캐너 장애 시 차단" 으로 막혔다(2026-10-12 로컬 GitLab 실측 — #316 의 실측은 스캐폴딩 설정 없이 돌렸다). allowlist 블록을 주석 예시로 바꿨다. 테스트는 주석이 아닌 allowlist 에 검사 항목이 없으면 실패한다. 실 이미지로 확인 — 새 설정에서 누출 있음 exit 2, 없음 exit 0. **정의 갱신은 이 파일을 덮어쓰지 않으므로**, #316 이후 이 수정 전에 만든 저장소는 `.gitleaks.toml` 의 `[allowlist]`·`description` 두 줄을 주석 처리해야 한다.

- **스택을 지우면 Prometheus 계열 릴리스가 지워지지 않아 다음 스택 설치가 `installing_prometheus` 에서 실패하던 것** (`internal/stack/domain/helm_releases.go`, `internal/stack/usecase/delete_stack.go`, `internal/stack/adapter/helm/cluster-scoped-adoption.go`): 삭제가 `prometheus-operator-crds` 를 두 번째로 지웠다. 그 뒤 ServiceMonitor·Probe 를 담은 argo-cd · nullus-minio · kube-prometheus-stack · grafana 의 `helm uninstall` 은 매니페스트를 객체로 만들지 못해 **아무것도 지우지 않고** "failed to delete release" 로 멈췄다. 네임스페이스 회수가 안쪽은 치웠지만 kube-system 의 컨트롤 플레인 Service 5개 · ClusterRole/Binding · admission 웹훅이 남았고, 다음 설치가 "kube-prometheus-stack-coredns ... cannot be imported into the current release" 로 실패했다(2026-10-12 실측).

  **삭제** — CRD 만 담은 릴리스를 그 CRD 를 쓰는 릴리스 뒤에 지운다(`domain.HelmReleaseNamesInUninstallOrder`, 설치 순서는 그대로). Operator 가 kube-system 에 스스로 만드는 `kube-prometheus-stack-kubelet` Service 는 릴리스가 소유하지 않아 uninstall 로 사라지지 않으므로, 스택의 kube-prometheus-stack 을 지웠을 때 이름으로 지운다(라벨로 훑지 않는다 — 고객 Operator 의 것도 같은 라벨이다). **설치** — 이미 이렇게 오염된 클러스터를 위해, cluster-scoped 리소스에만 하던 소유권 인수를 kube-system Service 에도 한다(옛 릴리스가 살아 있으면 인수하지 않는 같은 안전 조건). 실클러스터(kind-nullus-platform)에서 실패한 스택을 고친 삭제로 지워 uninstall 실패 0건 · kube-system Service 잔여 0 을 확인했고, 인수는 통합 테스트(`TestIntegration_NamespacedAdoption_AdoptsKubeSystemService`)로 확인했다.

- **GitLab 초기 root 비밀번호가 금고·연결 정보와 다른 것이던 것** (`internal/stack/adapter/helm/values.go`, `internal/stack/domain/connection.go`): 설치는 금고 값(`artifacts/gitlab/root-password`)을 ESO 로 `gitlab-initial-root-password` 에 프로비저닝했지만 GitLab 차트 values 가 그것을 참조하지 않아, 차트가 `gitlab-gitlab-initial-root-password` 에 임의 비밀번호를 만들었다 — 금고의 값·백업·연결 정보 안내가 가리키는 것과 실제 root 비밀번호가 달랐다(실측: 두 Secret 의 값이 다르고 로그인되는 것은 차트 것). 이제 차트의 `global.initialRootPassword` 가 프로비저닝된 Secret 을 읽고, 연결 정보 안내도 같은 이름을 쓴다(값의 단일 출처는 domain). **이 변경 전에 설치한 스택은 차트가 만든 `gitlab-gitlab-initial-root-password` 가 실제 비밀번호다.** 에어갭 설치 values 와 이미지 목록을 함께 갱신했다.

- **배포 되커밋(`[skip ci]`)이 실행 기록에 실패로 남던 것** (`internal/cicd/{usecase/sync_pipeline_runs.go,adapter/gitlab,adapter/github,port}`): GitLab 은 CD 가 매니페스트를 되커밋한 `[skip ci]` 커밋에 `skipped` 파이프라인을 만드는데, 동기화가 이를 중단(ABORTED)으로 읽어 실패로 기록했다 — 배포마다 실패 하나가 화면에 남았다(2026-10-12 리허설 실측). 아무 잡도 돌지 않은 빈 파이프라인은 실행이 아니다. GitLab·GitHub 의 `skipped` 를 `SKIPPED` 로 옮기고 동기화가 `SKIPPED`·`NOT_BUILT`(Jenkins) 를 기록하지 않는다. 이 변경 전에 실패로 남긴 기록은 다음 동기화가 거둔다(`DeploymentRepository.Delete`).

- **복구의 금고(OpenBao KV) 가져오기가 빈 스택 ID 로 전역 금고를 향하던 것** (`internal/backup/usecase/run_restore.go`, 백업복구 설계 §6.1 8단계): 백업은 스택 ID 로 **스택 금고**를 뜨는데(`KV.Export`) 복구는 빈 스택 ID 로 `KV.Import` 를 불러 전역 주소(`OPENBAO_ADDR`)로 갔다 — 인클러스터면 다른 금고에 쓰고, 호스트에서는 닿지 못해 네 번의 리허설 모두 "금고 경로 27건 복원 실패" 로 남았다. 이제 뜬 곳으로 되돌린다. 스택을 되돌리는 복구에서는 금고 파드가 워크로드 재개 뒤에 뜨므로 재개 뒤로 미루고 응답할 때까지 기다려 다시 시도한다(기본 2분·10초 간격). 스택을 건드리지 않는 복구(`platform_only`)는 금고가 이미 떠 있어 바로 한다. 참조 정합성 검사는 원래 스택 금고를 봤으므로 이제 import 와 같은 금고를 본다.

- **로컬 런북의 kind 노드 배선이 `stack-up --wait` 에서만 되던 것** (`scripts/runbook_local.sh`): 노드 `/etc/hosts`(registry.<도메인> → 게이트웨이 ClusterIP)와 내부 CA 신뢰, GitLab 포트포워드 + `NULLUS_GITLAB_URL` 은 `stack-up --wait` 의 끝에서만 했다 — 화면에서 설치한 스택, `--wait` 없이 띄운 스택, 복구로 되살아난 스택은 배선이 안 돼 앱이 `ImagePullBackOff` 로 멈췄다. 배선을 스택 ID 기준 함수(`wire_stack_host`)로 빼 `stack-status <id> --wait` 가 완료 시 같이 하고, 새 명령 `wire [--stack=<id>]` 가 kind 의 completed 스택 전부(또는 하나)를 다시 잇는다. 몇 번 돌려도 안전하다.

- **앱 네임스페이스를 잃은 뒤 복구하면 앱이 ImagePullBackOff 로 멈추던 것** (`internal/backup/adapter/kube/resource_dumper.go`, `internal/shared/domain/app_namespace.go`, 백업복구 설계 §10.2.3): 앱의 Deployment 는 Argo CD 가 Git 에서 되살리지만, Nullus 가 파이프라인을 만들 때 앱 네임스페이스에 둔 이미지 pull Secret(`nullus-registry`)과 네임스페이스 라벨은 Git 에도 백업에도 없었다 — 클러스터를 통째로 잃거나 앱 네임스페이스까지 지운 뒤 복구하면 Deployment 는 돌아오는데 `FailedToRetrieveImagePullSecret` 로 pull 이 실패했다(2026-10-12 리허설 2차 실측). 이제 네임스페이스 덤프가 Argo CD Application 의 destination 네임스페이스마다 네임스페이스(라벨 포함)와 pull Secret 을 `app_namespaces` 로 담고, 복구가 스택 리소스보다 먼저 **없을 때만** 만든다 — 앱 네임스페이스가 살아 있으면 지금 쓰는 자격증명을 덮지 않는다. 이름은 CI/CD 와 백업이 함께 보도록 공용 도메인으로 옮겼다. 옛 덤프(`app_namespaces` 없음)도 그대로 복원된다.

- **full 복구 직후의 플랫폼 질의가 간헐적으로 `cached plan must not change result type (SQLSTATE 0A000)` 으로 죽던 것** (`internal/backup/{port,usecase/run_restore.go,wiring.go}`): `pg_restore --clean` 이 테이블을 지우고 다시 만드는데, API 의 pgx 연결 풀이 들고 있던 준비된 문장은 옛 테이블을 가리킨다. 복원 직후 그 연결을 잡은 첫 질의가 죽는다 — 2026-10-12 리허설 4차에서 게이트웨이 주소 재설정의 스택 조회가 그렇게 실패해 `hostAliases 를 손으로 맞춰야 합니다` 로 남았다(어느 연결이 잡히느냐에 따라 간헐적이라 앞선 세 번은 지나갔다). 플랫폼 DB 를 되돌린 직후 풀을 비운다(`pgxpool.Pool.Reset`) — 이후 질의는 새 연결로 간다.

- **복구의 워크로드 재개가 거짓 "수동 조치가 필요합니다" 경보를 내던 것** (`internal/backup/{domain,adapter/kube/scaler.go,usecase/run_restore.go}`): 두 경우였다. (1) 오퍼레이터가 CR 에서 만드는 Prometheus·Alertmanager StatefulSet 은 덤프에 없고(ownerReferences) 복구 뒤 오퍼레이터가 다시 만드는데, 재개가 그것을 조정하려다 `statefulsets … not found` 를 ERROR 로 남겼다 — 백업이 워크로드의 소유자 유무를 매니페스트에 적고(`owner_managed`) 재개가 그것은 건너뛴다. (2) 리소스 단계가 replicas 를 세운 직후 재개가 같은 객체를 조정해 `the object has been modified` 가 났다 — 최신 것을 다시 읽어 세 번까지 재시도한다. 남는 ERROR 는 진짜 조치가 필요한 것만이다.

- **full 복구의 플랫폼 DB 단계가 백업 이력 FK 에 막히던 것** (`db/migrations/000092`, `internal/backup/adapter/postgres/pg_dumper.go`): #298 의 000091 이 `backup_runs.org_id → organizations(id)` FK 를 걸었는데, 복구는 백업 이력(backup_runs·backup_artifacts·restore_runs)을 보존한 채 나머지를 `pg_restore --clean` 으로 되돌린다 — `organizations_pkey` 를 지우려는 순간 그 FK 가 막아 `cannot drop constraint organizations_pkey … backup_runs_org_id_fkey depends on` 으로 복구 전체가 실패했다(2026-10-12 실환경 리허설 실측. #298 머지 뒤의 모든 full 복구가 그랬다). FK 를 거두고 원칙을 세웠다 — **백업 이력 테이블은 플랫폼 테이블을 FK 로 참조하지 않는다**(통합 테스트가 스키마 전체에 대해 지킨다). 조직 검증은 요청 시점의 `OrganizationChecker` 가 그대로 한다. pg_restore 가 같은 모양으로 죽으면 어느 이력 테이블의 FK 인지와 조치를 오류에 덧붙인다.

- **복구 뒤 Prometheus·Alertmanager 가 영영 돌아오지 않던 것** (`internal/backup/adapter/kube/resource_dumper.go`): kube-prometheus-stack 의 두 StatefulSet 은 오퍼레이터가 `Prometheus`·`Alertmanager` CR 을 읽어 만든다. StatefulSet 은 ownerReferences 때문에 덤프에서 빠지는데(소유자가 다시 만든다) 소유자인 CR 이 덤프 종류에 없어 다시 만들 주체가 사라졌다 — 복구는 `succeeded` 인데 워크로드 재개 단계가 `statefulsets … not found` 를 남기고 모니터링이 뜨지 않았다(2026-10-12 리허설 실측). `monitoring.coreos.com` 의 Prometheus·Alertmanager·ServiceMonitor·PodMonitor·PrometheusRule·Probe·ScrapeConfig·AlertmanagerConfig 를 네임스페이스 덤프에 넣었다(모니터링 CRD 가 없는 클러스터에서는 조회하지 않는다). 같은 대조에서 **접근 도메인 인증서의 `Certificate`** 도 복구 뒤 사라진 것이 드러났다 — Secret 은 되살아나지만 갱신할 주체가 없어 만기(기본 90일)에 게이트웨이 TLS 가 조용히 죽는다. cert-manager 의 `Certificate`·`Issuer` 도 덤프에 넣었다(복구가 cert-manager 를 먼저 세우므로 적용할 수 있고, 되살아난 Secret 의 발급 정보가 맞으면 다시 발급하지 않는다). Application(Argo CD)·ExternalSecret 과 같은 뿌리다 — 컨트롤러가 다시 만드는 것의 원본은 덤프에 있어야 한다.

- **스택 삭제가 다른 네임스페이스가 쓰는 ESO CRD·검증 웹훅까지 지우던 것** (`internal/stack/usecase/delete_stack.go`): ESO CRD 와 웹훅은 클러스터에 하나뿐인데 스택 삭제가 무조건 걷어냈다. 다른 네임스페이스의 ExternalSecret 이 CRD 와 함께 사라지고 그것이 만든 Secret 은 가비지 컬렉터가 거둔다 — 그쪽 스택은 다음 파드 재시작에서 `secret "nullus-postgresql-credentials" not found` 로 죽는다. 2026-10-12 리허설에서 DB 에만 남은 유령 스택(설치 실패 뒤 남은 레코드)을 지우자 살아 있던 스택의 자격증명 Secret 이 전부 사라졌고, 그 뒤에 뜬 백업에는 그것들이 없었다. 이제 자기 네임스페이스 밖에 ExternalSecret·SecretStore·ClusterSecretStore 가 하나라도 있으면 CRD·웹훅을 남긴다(Argo CD CRD·공용 자원 회수와 같은 원칙 — 쓰는 곳이 있으면 남기고, 확인하지 못하면 남긴다). 다음 설치는 남은 CRD 를 인수한다.

- **CD 의 sonar-scanner 이미지 빌드가 `entrypoint.sh: not found` 로 실패하던 것** (`deploy/images/sonar-scanner/{Dockerfile,entrypoint.sh}`, `.gitignore`): #301 이 공식 이미지 구조를 따라 엔트리포인트를 `bin/` 아래 두었는데, 저장소 루트의 `.gitignore` 가 Go 빌드 산출물용으로 `bin/` 을 무시해 그 파일은 커밋되지 않았다. 로컬 빌드는 파일이 있어 통과했고, main 의 첫 CD 가 `COPY` 에서 죽어 `nullus-sonar-scanner` 패키지가 만들어지지 않았다 — 그동안 코드 상수는 없는 이미지를 가리킨다(기존 파이프라인은 정의를 갱신하지 않는 한 옛 공식 이미지를 그대로 쓴다). 엔트리포인트를 빌드 컨텍스트 루트로 옮기고, `.gitignore` 에 `!deploy/images/*/bin/` 을 더해 이미지 디렉터리의 `bin/` 은 소스로 본다.

- **SAST 리포트 전에 만든 파이프라인에 결과가 붙지 않던 것과, sonar-scanner 이미지가 amd64 에서만 돌던 것** (`internal/cicd/usecase/{refresh_pipeline_definition,provision_app_project,provision_pipeline_repository}.go`, `internal/cicd/adapter/handler/pipeline_handler.go`, `internal/cicd/adapter/scaffold/renderer.go`, `deploy/images/sonar-scanner` 신규, `.github/workflows/cd.yml`, `internal/shared/domain/runtime_images.go`, `web/src/features/cicd`, `api/openapi.yaml`): SAST 리포트(`sast-report.json`)는 파이프라인 정의 파일의 `sast` 잡이 남기는데, 스캐폴딩은 새 저장소에만 쓰인다 — 기존 저장소에 다시 쓰면 사용자가 고친 Dockerfile·매니페스트와 CI 가 갱신한 이미지 태그가 되돌아간다. 그래서 리포트 전에 만든 파이프라인은 실행 기록에 판정이 붙지 않았고(단계 상태만 보였다), 파이프라인을 다시 만드는 것 말고는 방법이 없었다.

  **CI 정의만 다시 쓰는 길을 열었다** — `POST /pipelines/:id/refresh-definition` 과 목록 상세의 "CI 정의 갱신" 버튼. 이 스택의 파이프라인 정의 파일(`.gitlab-ci.yml` · `.github/workflows/nullus-ci.yml` · `Jenkinsfile` 중 하나)을 플랫폼 기본으로 다시 쓰고 CI 변수(`SONAR_TOKEN` 등)를 다시 등록하며, 레코드의 단계를 돌아온 단계로 맞추고 스캔 정책을 다시 싣는다. 앱 코드 · Dockerfile · `deploy/` 매니페스트 · Argo CD Application 은 건드리지 않는다. 사용자가 손본 정의 파일은 덮어쓰므로 화면이 무엇을 덮어쓰고 무엇은 두는지 말하고 확인을 받는다. 저장소가 사라졌으면 다시 만들고 전체 스캐폴딩을 쓴 뒤 그 사실을 알린다. 스택 없는 파이프라인은 `400 PIPELINE_NOT_STACK_BOUND`.

  **스캐너 이미지를 우리가 멀티아치로 굽는다** — 공식 `sonarsource/sonar-scanner-cli` 는 전 태그가 amd64 뿐이라(Docker Hub 실측) arm64 노드는 에뮬레이션이 있어야 돌고 에어갭 arm64 번들은 그 이미지를 아예 건너뛰었다. 스캐너 zip 은 플랫폼 독립이라 `amazoncorretto:21`(amd64·arm64) 위에 `deploy/images/sonar-scanner` 로 굽고, CD 의 `build-and-push-sonar-scanner` 가 `nullus-jenkins` 와 같은 방식(태그 = Dockerfile 의 `SONAR_SCANNER_VERSION`, provenance 없음)으로 `ghcr.io/cloud-nullus/nullus/nullus-sonar-scanner` 에 민다. 코드 상수와 Dockerfile 버전·CD 잡은 테스트로 묶었다. 공식 이미지의 node·python·poetry 는 싣지 않는다 — 스택 파이프라인이 쓰지 않는다. 에어갭 번들 목록을 갱신했다. 로컬은 `scripts/build-sonar-scanner-image.sh --kind-load`. **ghcr 패키지는 처음 만들어질 때 private 이라 public 으로 바꿔야 한다**(릴리즈 정책 §7.1).

- **제품에서 마지막 스택을 지운 뒤 복구가 Gateway 에서 죽고 내부 CA 를 잃던 것** (`internal/backup/{domain,port,usecase,adapter/kube,wiring.go}`, `internal/shared/domain/shared_cluster_resources.go`, `internal/stack/domain`, `web/src/features/admin`, 가이드 둘, 설계 §11.3 Q16): 클러스터의 마지막 스택을 지우면 Nullus 가 설치한 공용 자원이 회수된다(#284) — cert-manager · 내부 CA · metrics-server · 설치 표시가 붙은 Gateway CRD · GatewayClass. 백업은 그것을 담지 않았다. 네임스페이스 덤프 밖이고, 클러스터 범위 덤프는 Helm 소유 어노테이션으로 거르는데 Gateway API CRD 는 kubectl 로 · GatewayClass 는 `create` 로 만들어져 어노테이션이 없으며, 내부 CA 는 cert-manager 네임스페이스에 있다. 그 상태에서 복구하면 볼륨까지 되돌린 뒤 Gateway CR 적용에서 `no matches for kind` 로 죽고, 다시 설치하면 내부 CA 가 새로 만들어져 되살린 인증서·신뢰 번들과 어긋난다.

  **백업 대상 `shared_resources` 를 더했다** — 설치 표시(`nullus.io/installed-by=nullus`)가 붙은 Gateway CRD · GatewayClass `envoy` · 내부 CA 의 ClusterIssuer 둘 · CA Certificate · CA Secret(키). 스택 백업의 기본 범위에 든다(정지 창과 무관). Nullus 가 설치한 것이 없으면(사용자의 Gateway API 를 재사용한 스택) 산출물을 만들지 않는다. **복구는 이것을 네임스페이스 · 볼륨보다 먼저, 없을 때만 되살린다** — 다른 스택이 쓰는 지금의 CA 나 CRD 를 백업 때의 것으로 덮으면 그 스택이 깨진다. 내부 CA 는 cert-manager 가 지금 설치된 네임스페이스로 옮겨 만든다(ClusterIssuer 의 `secretName` 은 cluster-resource-namespace 에서만 읽힌다). 종류의 CRD 가 없으면(cert-manager 없음) 아무것도 건드리기 전에 어느 종류가 왜 안 되는지와 무엇을 먼저 설치해야 하는지 말하고 멈춘다. **cert-manager · metrics-server 릴리스는 담지 않는다** — 컨트롤러는 데이터가 아니라 설치이고, CRD 만 되살려 두면 재설치를 Helm 소유권 충돌로 막는다(설계 Q16).

  공용 자원의 이름과 판별 규칙(설치 표시 라벨 · 내부 CA 이름 · Gateway CRD 접미사)은 `internal/shared/domain` 으로 옮겨 설치 · 삭제 · 백업이 같은 것을 본다 — 지우는 쪽은 알고 백업하는 쪽은 모르던 것이 이번에도 있었다. kube 어댑터에 kubectl 실행 seam 을 두어 덤프 선택 · create-if-missing · CRD 없음 안내 · 네임스페이스 재지정을 가짜 kubectl 로 검증한다. 화면의 백업 대상에 "클러스터 공용 자원" 이 들어간다.

- **백업 요청이 끊기면 워크로드가 0 으로 남고 실행 기록이 running 으로 남던 것** (`internal/backup/usecase/run_backup.go`): 백업은 HTTP 요청 안에서 동기로 돈다. 클라이언트가 떠나면(탭 닫음·프록시 타임아웃) 요청 컨텍스트가 취소되는데, 정지 창을 닫는 재개(워크로드 scale-up·회전 스케줄러 재개)와 마무리(실행 기록 갱신·알림)가 그 컨텍스트에 묶여 있었다. 취소된 컨텍스트로는 API 서버에도 저장소에도 닿지 못해 첫 호출부터 실패한다 — 백업하려다 서비스를 내린 채 두고, 기록은 running 으로 영영 남아 사용자는 무엇이 일어났는지 모른다. 이제 재개와 마무리는 요청 취소와 분리된 컨텍스트(값은 이어받고 취소만 끊는다, 재개 5분·마무리 30초 제한)로 끝까지 간다. 백업 자체는 종전대로 요청과 함께 멈춘다 — 멈추되 서비스는 살려 두고 기록을 닫는다. 유스케이스 테스트가 아카이브 도중 요청을 끊고 재개·기록 종료를 확인한다.

- **없는 조직으로 만든 백업이 화면에 보이지 않던 것과, 백업 가이드가 바로 그 조직 ID 를 적어 두던 것** (`internal/backup/adapter/{handler,bridge}`, `internal/backup/port`, `internal/shared/middleware/org_context.go`, `db/migrations/000091`, `docs/50_운영/Nullus_백업복구_{로컬_테스트,사용}_가이드.md`): 백업 핸들러는 `X-Org-ID` 헤더를 검증 없이 믿었고 `backup_runs.org_id` 에는 FK 가 없어 어떤 조직 ID 로든 백업이 만들어졌다. 목록은 로그인 사용자의 조직으로만 거르므로 그 백업은 어떤 화면에도 보이지 않았다. 로컬 테스트 가이드가 적어 둔 `00000000-…-0001` 은 어떤 마이그레이션도 만들지 않는 유령 조직이라, 가이드대로 하면 그대로 재현됐다. 헤더를 빼면 빈 조직으로 UUID 오류(500)가 났다.

  **조직 해석을 다른 핸들러와 같게 맞췄다** — 인증된 principal → `X-Org-ID` → 시드 기본 조직. 헤더로 받은 조직은 admin 모듈의 공개 인터페이스(bridge)로 존재를 확인해 없으면 `400 ORG_NOT_FOUND` 로 거절한다(확인 자체가 실패하면 거절도 통과도 아닌 오류). principal 읽기는 `sharedmw.OrgIDFromEchoContext` 로 내보내 핸들러마다 리플렉션을 복사하지 않는다. **DB 도 거절한다** — `backup_runs.org_id → organizations(id)` FK(000091). 이미 들어간 고아 행은 시드 기본 조직(없으면 가장 오래된 조직)으로 옮겨 다시 보이게 한다. 스케줄 백업(`backup.schedule.org_id`)도 같은 FK 를 타므로 잘못된 조직이면 실행이 실패로 남는다 — 조용히 보이지 않는 백업보다 낫다. 가이드 두 곳은 `$ORG` 변수와 시드 조직 ID, "화면이 보는 조직이어야 한다" 는 설명으로 바꿨다. 백업 저장소 통합 테스트는 백업 마이그레이션만이 아니라 전체 마이그레이션을 적용한다(FK 가 `organizations` 를 참조한다).

- **알림 규칙 수정이 늘 실패하던 것** (`internal/observability/adapter/repository/postgres_alert_rule.go`): 수정 쿼리가 `alert_rules` 에 없는 열(`updated_at`)을 써서 `PUT` 이 매번 `column "updated_at" does not exist` 로 500 이었다(2026-03 부터). 도메인과 화면 모두 수정 시각을 쓰지 않아 열을 더하지 않고 쿼리에서 뺐다. 이것을 잡을 통합 테스트가 있었지만 CI 가 통합 테스트를 돌리지 않아 드러나지 않았다.

- **통합 테스트가 깨진 채 남아 있던 것** (`internal/{admin,observability,stack}/adapter/repository`, `e2e`, `.github/workflows/ci.yml`): CI 가 `-tags integration` 테스트를 돌리지 않아 몇 달 사이 스키마·동작이 바뀐 것을 따라가지 못했다. 마이그레이션 재정렬(000006 이 `golden_path_templates` 를 만든다) 전에 넣은 선행 테이블 생성 우회가 이제 000006 과 충돌해 admin·observability·e2e 설정이 처음부터 실패했고, 스택 이력 테스트는 스택 삭제가 hard delete 이던 때의 기대(삭제하면 버전 이력도 사라진다)를 그대로 갖고 있었다 — 지금은 soft delete 이고 이력 화면이 지운 스택의 버전을 불러온다. e2e 는 패키지가 갈려 설정 함수를 찾지 못해 빌드조차 되지 않았고, 바뀐 `List` 시그니처와 UUID 외래키를 따르지 않았다. 모두 지금 스키마·동작에 맞췄고, CI 백엔드 잡이 `go vet -tags integration` 과 `go test -tags integration ./...` 를 돌린다. 백업 S3 저장소 테스트는 공식 MinIO 이미지를 익명으로 받을 수 없어(quay.io·Docker Hub 401, 로컬은 캐시로 통과했다) 같은 서버를 다시 포장한 `bitnamilegacy/minio` 를 쓴다.

- **다른 클러스터로 복구하거나 ClusterIP 를 담지 않은 백업으로 복구하면 러너·Argo CD 가 옛 게이트웨이 주소를 가리키던 것** (`internal/stack/{domain,port,usecase,adapter/helm}`, `internal/backup/{usecase,port,domain}`, `internal/backup/wiring.go`, `cmd/api`): 설치는 스택 게이트웨이의 ClusterIP 를 러너(`runners.config` 의 `host_aliases`)와 Argo CD(`global.hostAliases`)의 helm values 에 박는다. 복구는 Service 를 백업 때의 IP 로 되살리지만, 그 IP 를 쓸 수 없거나(다른 클러스터) 백업에 IP 가 없으면(이 변경 전 백업) 게이트웨이가 새 주소를 받아 CI 는 clone 에서, Argo CD 는 매니페스트 조회에서 멈췄다. 이제 복구 끝(워크로드 재개·정합성 검사 뒤)에 스택 모듈이 게이트웨이의 지금 주소를 읽어, 두 릴리스의 values 에서 스택 도구 항목(`gitlab.<도메인>`·`registry.<도메인>`)의 주소만 바꿔 다시 적용한다 — 다른 항목(helper 이미지·CA 볼륨·사용자가 더한 호스트)은 그대로다. 차트는 릴리스에 저장된 것을 쓰고, 서브차트를 잃은 차트(argo-cd)는 같은 버전을 저장소에서 다시 받는다 — 닿지 못하면 그 릴리스만 실패로 남기고 나머지(러너)는 맞춘다. 릴리스 Secret·러너 ConfigMap·Argo CD 파드가 함께 맞는다. 주소가 그대로면 아무것도 하지 않는다. 재설정은 복구가 실제로 붙은 클러스터(복구를 시작할 때 읽은 kubeconfig)를 본다 — full 복구가 DB 의 클러스터 정보를 백업 시점으로 돌려도 옛 클러스터로 가지 않는다. 결과는 복구 응답의 `integrity_report.gateway_aliases`(주소·다시 적용한 릴리스·오류)에 남고, 실패해도 복구는 성공이다. 백업 모듈은 기본 타입만 주고받는 포트로 부르고 스택 모듈을 직접 참조하지 않는다. 설치와 재설정이 같은 호스트 규칙(`domain.GatewayPinnedHostnames`)을 보고, 설치 코드가 만든 values 를 재설정하면 새 주소로 설치한 것과 같아짐을 테스트로 묶었다.

  kind 로컬 스택에서 확인했다 — 게이트웨이 Service 를 새 IP 로 다시 만든 뒤 재설정이 `argo-cd`·`gitlab-runner` 를 다시 적용했고, Argo CD repo-server 파드의 hostAliases·러너 ConfigMap 이 새 IP 가 됐으며, Argo CD 가 저장소를 다시 읽고(Synced) CI 잡이 새 주소로 clone·이미지 push 했다. kind 노드 `/etc/hosts` 는 로컬 배선이라 대상이 아니다(가이드 13단계).

  **스택 설정의 오버라이드에 굳은 주소도 바꾼다.** OSS 설정 편집(live)은 배포된 values 를 통째로 오버라이드(`yaml_overrides`)에 저장해 그 시점의 게이트웨이 주소가 굳고, 오버라이드는 재설치 때 맨 마지막에 병합되므로 릴리스만 고치면 다음 재설치에서 옛 주소가 돌아온다. 재설정이 러너·Argo CD 오버라이드(설치가 찾는 네 가지 키 — 단계·릴리스·차트 이름과 `installing_` 을 뗀 이름)에서도 스택 도구 항목의 주소를 바꾼다. 다시 직렬화하지 않고 `ip` 값만 텍스트에서 바꿔 주석·서식·다른 값을 지킨다. helm 작업이 끝난 뒤 스택을 새로 읽어 그 키 하나만 저장한다(`SetYAMLOverride`, Postgres 는 `jsonb_set`) — 행 전체를 덮어쓰면 그 사이의 상태 전이·다른 키 편집을 되돌리고 `config.tools` 도 지운다. 릴리스의 주소가 이미 맞아도 오버라이드는 본다. 결과의 `updated` 에 `overrides/<키>` 로 남는다.

- **스택 파이프라인의 앱이 화면에서 고른 클러스터가 아니라 스택 클러스터에 뜨고, 모니터링 탭은 고른 클러스터를 읽어 비어 보이던 것** (`internal/cicd/usecase/{create_pipeline,delete_pipeline,deploy_cluster}.go`, `internal/cicd/adapter/handler/pipeline_handler.go`, `web/src/features/cicd/pages/developer-deploy-page.tsx`, `api/openapi.yaml`): 스택의 Argo CD Application 은 목적지가 자기 클러스터(`kubernetes.default.svc`)이고 Application 자체도 스택 클러스터에 적용되므로, 앱은 늘 스택이 설치된 클러스터에 선다. 그런데 파이프라인에는 화면의 "Deploy Cluster" 로 고른 클러스터가 저장됐다. 개발자 배포 화면은 스택과 클러스터를 따로 고르게 했고, 클러스터 목록은 `target` 타입만 보여 스택 클러스터가 그 타입이 아니면 맞출 수도 없었다. 모니터링 탭(`GET /pipelines/:id/resources`)은 저장된 클러스터를 읽어 빈 네임스페이스를 보고, "클러스터 리소스까지 삭제" 는 거기서 Application 을 찾다 "이미 없음" 을 성공으로 끝내 앱이 스택 클러스터에 남았다.

  **규칙을 하나로 고정했다 — 스택에 묶인 파이프라인의 배포 클러스터는 스택 클러스터다.** 파이프라인 생성은 `stack_id` 가 있으면 `cluster_id` 가 스택 클러스터와 같은지 보고, 다르면 `400 STACK_CLUSTER_MISMATCH` 로 거절한다(조용히 바꾸면 화면이 보여 준 선택이 거짓이 된다). 비우면 스택 클러스터로 채운다. 개발자 배포 화면은 스택을 고르면 클러스터를 스택의 것으로 잠그고 이유를 적는다 — 스택 클러스터가 `target` 타입이 아니어도 그렇다. 모니터링과 삭제는 앱이 실제로 서 있는 클러스터를 읽는다: 러너에 위임하는 스택 파이프라인은 스택 클러스터, 플랫폼이 직접 적용한 경로(스택 없음·긴급 직접 배포)는 파이프라인의 클러스터. 이미 어긋나게 저장된 파이프라인도 이 보정으로 모니터링·삭제가 맞는 곳을 본다 — 정보 탭의 "Cluster" 값은 저장된 그대로다.

  스택 클러스터 밖으로 배포하는 진짜 멀티 클러스터는 Argo CD 에 대상 클러스터를 등록하고 대상에서 레지스트리·게이트웨이에 닿아야 하는 별도 기능이라 여기서 다루지 않았다. 유스케이스·핸들러·화면 테스트로 확인했다. 실클러스터 검증은 하지 않았다.

- **스택 클러스터 규칙이 놓친 세 곳 — 실행 확인 창의 클러스터 선택, 예전 파이프라인의 클러스터 표기, 직접 배포 API** (`internal/cicd/domain/deploy_cluster.go`, `internal/cicd/usecase/{create_pipeline,delete_pipeline,deploy_cluster}.go`, `internal/cicd/adapter/handler/pipeline_handler.go`, `web/src/features/cicd/{api/cicd-api.ts,pages/cicd-list-page.tsx}`, `api/openapi.yaml`): 위 수정 뒤에도 화면에서 고른 클러스터와 앱이 선 클러스터가 어긋나는 곳이 남아 있었다.

  - **실행 확인 창(Execute)의 "Deploy Cluster" 는 고를 수 있었지만 고른 값을 서버에 보내지 않았다.** 실행은 늘 파이프라인에 정해진 클러스터로 갔다 — 스택 파이프라인이면 스택의 Argo CD 가 스택 클러스터에 올렸다. 클러스터 목록을 못 받으면 있지도 않은 `prod-k8s`·`dev-k8s` 를 보기로 내놓기까지 했다. 이제 배포될 클러스터를 읽기 전용으로 보여 준다.
  - **규칙 전에 만든 스택 파이프라인은 정보 탭 "Cluster" 와 목록의 클러스터 필터가 앱이 없는 클러스터를 가리켰다.** 목록 응답(`GET /cicd/pipelines`, `GET /stacks/:id/pipelines`, 생성 응답)에 서버가 계산한 `deploy_cluster_id` 를 더하고 화면은 그 값을 쓴다 — 모니터링·삭제가 쓰는 규칙(`domain.Pipeline.DeployClusterID`)과 같다. 저장된 `cluster_id` 는 그대로 둔다(접속 주소처럼 지금 스택에서 계산한다).
  - **`POST /cicd/deploy-app` 은 스택을 받으면서 고른 클러스터에 직접 적용했다.** 기록은 스택 파이프라인(러너·Argo CD 경로)으로 남아 모니터링·삭제가 스택 클러스터를 뒤지고, 앱은 고른 클러스터에 남았다 — 위 문제의 반대 방향이다. 생성과 같은 규칙을 따른다: 없는 스택은 `400 STACK_NOT_FOUND`, 다른 조직의 스택은 `403 STACK_ORG_MISMATCH`(클러스터 불일치보다 먼저 본다 — 그 오류는 스택의 클러스터를 알려 준다), 스택 클러스터와 다르면 `400 STACK_CLUSTER_MISMATCH`, 비우면 스택 클러스터로 채운다. 스택을 읽지 못하면 확인하지 않은 채 적용하지 않고 `500 STACK_LOOKUP_FAILED` 다. 어느 거절도 적용·기록하지 않는다. 지금 화면은 이 API 를 쓰지 않는다.

  규칙(`MatchStackCluster`·`Pipeline.DeployClusterID`)은 도메인으로, 스택 대상 판정(조직 → 클러스터, `MatchStackTarget`)은 유스케이스로 옮겨 생성·직접 배포·목록·모니터링·삭제가 한 곳을 쓴다. 도메인·유스케이스·핸들러·화면 테스트로 확인했다.

- **호스트에서 도는 API 에 런북이 GitLab 주소를 넣지 않던 것** (`scripts/runbook_local.sh`, `internal/cicd/adapter/provisioning/bundle_factory.go`, `cmd/api/main.go`): 로컬 API 는 클러스터 밖에서 도는데 GitLab 기본 주소는 클러스터 내부 DNS 라 저장소 프로비저닝·실행 기록 동기화·"실행" 이 모두 GitLab 에 닿지 못했다. 사람이 포트포워드 루프를 띄우고 `NULLUS_GITLAB_URL` 을 넣어 API 를 다시 띄워야 했고(로컬 E2E 가이드 6단계·부록 C), `refresh` 때 빠뜨리면 조용히 사라졌다. 런북이 kind 클러스터에서 GitLab 웹서비스가 있는 네임스페이스를 찾아 재접속 루프 포트포워드(`:8181` 부터 스택마다 하나)를 띄우고(`gitlab-forward`, pid·포트는 `.runbook-logs` 에 기록, `status` 에 표시, `down` 이 내린다) `NULLUS_GITLAB_URL` 을 API 에 넘긴다. `up`·`refresh`·`stack-up --wait` 끝의 재기동이 모두 같은 `start_api` 로 띄우므로 어느 길로 다시 떠도 빠지지 않는다. `stack-up --wait` 는 설치한 스택에 GitLab 이 있으면 포워드를 띄우고 API 를 다시 띄운다 — 환경 변수는 돌고 있는 프로세스에 넣을 수 없다. 이미 그 포트에서 GitLab 이 응답하면(런북 밖에서 띄운 루프) 그대로 쓴다. `~/.nullus-api.env`(또는 `NULLUS_API_ENV_FILE`)가 있으면 런북이 읽어 백업 설정 같은 값도 함께 넘긴다 — 가이드가 `set -a; source` 를 매번 하라고 하던 것을 걷어냈다.

  **`NULLUS_GITLAB_URL` 이 "네임스페이스=주소,..." 목록을 받는다.** 주소 하나는 모든 GitLab 스택에 적용돼, 로컬에 GitLab 스택이 둘이면 한 스택의 번들이 다른 스택의 GitLab 에 인증을 시도해 토큰을 돌렸다. 네임스페이스 항목이 있으면 그 주소, 없으면 bare 주소, 그것도 없으면 클러스터 내부 DNS 다(기존 단일 주소는 그대로 동작). 런북은 스택마다 포트를 하나씩 배정해 이 형식으로 넘긴다. kind `nullus-platform` 에서 `gitlab-forward` 가 스택을 찾아 포워드를 띄우고(`/users/sign_in` 200), `status` 에 보이고, `--down` 이 남김 없이 내리는 것을 확인했다.

- **백업 화면이 스택 백업을 하지 못하던 것** (`web/src/features/admin`, `internal/backup/{usecase,domain}`): 화면이 네임스페이스를 `nullus-app` 으로 고정하고 `stack_id` 를 보내지 않았다. 서버는 스택 ID 로 스택 클러스터에 붙으므로, 스택 없이 온 full 요청은 클러스터 어댑터가 비어 있는 채로 리소스·볼륨을 뜨려다 **nil 어댑터를 호출해 패닉**했다. 대화상자에서 백업 대상(스택·플랫폼만)을 고르고, 스택을 고르면 그 스택 ID 와 네임스페이스로 보내며 확인 문구도 그 네임스페이스로 맞춘다. 플랫폼만 고르면 스택 대상(금고·리소스·볼륨)을 고를 수 없다. 이력 표에 대상 열을 더했다. 서버는 스택 클러스터 어댑터 없이 리소스·볼륨을 고른 요청을 실행 기록을 만들기 전에 `BACKUP_STACK_REQUIRED`(400)로 거절한다 — 예약 백업 설정이 잘못돼도 같다.

- **복구가 네임스페이스를 만들지 않던 것** (`internal/backup/{usecase,port,adapter/kube}`): 리소스 덤프는 네임스페이스 안의 것만 담는데 복구는 네임스페이스를 만들지 않아, 지운 네임스페이스나 새 클러스터로 되돌리면 첫 PVC 생성이 `namespaces not found` 로 실패했다(리허설 테스트는 네임스페이스를 직접 만들어 이를 가렸다). 복구가 PVC 보다 먼저 네임스페이스를 보장한다 — 없을 때만 만들고 출처 주석(`backup.nullus.io/restored-from`)을 남기며, 있으면 손대지 않는다. 플랫폼만 되돌리는 복구는 건드리지 않는다. 스택 백업을 스택까지 되돌리는데(`full`·`stack_only`) 네임스페이스를 적지 않으면 `RESTORE_NAMESPACE_REQUIRED`(400)로 묻는다 — 예전처럼 플랫폼 기본 네임스페이스로 떨어지면 이제는 그 이름으로 네임스페이스를 만들어 스택과 무관한 곳에 볼륨·리소스를 풀어 놓는다.

- **복구가 Service 의 ClusterIP 를 버려 러너·Argo CD hostAliases 와 어긋나던 것** (`internal/backup/adapter/kube/resource_dumper.go`): 설치는 스택 게이트웨이의 ClusterIP 를 러너(CI 잡 `host_aliases`)와 Argo CD(`global.hostAliases`)에 박는데, 덤프가 모든 Service 의 IP 를 지워 복구된 게이트웨이는 새 주소를 받았다 — 파이프라인이 `Could not resolve host: gitlab.<도메인>` 으로 멈췄다. 이제 덤프가 ClusterIP 를 남기고 복구는 그 IP 로 되살린다(kind 에서 네임스페이스를 지운 뒤 같은 IP 로 되살아남을 확인). 그 IP 를 쓸 수 없으면(이미 쓰임·다른 클러스터라 범위 밖·이미 있는 Service 와 다름, API 서버의 `spec.clusterIPs` 거절 문구 실측) 복구를 멈추지 않고 **거절된 Service 만** 새 주소로 되살리며 그 이름을 경고로 남긴다. 함께, headless Service(`clusterIP: None` — `openbao-internal`·`gitlab-gitaly`·`*-hl`)가 일반 Service 로 돌아와 StatefulSet 의 파드별 DNS 가 끊기던 것도 고쳐졌다. 다른 클러스터로 복구할 때 hostAliases 를 자동으로 다시 맞추는 일은 남아 있다.

- **full 복구가 백업 이력까지 백업 시점으로 되돌리던 것** (`internal/backup/{adapter/postgres,domain,port}`, `internal/backup/wiring.go`): 백업 이력(`backup_runs`·`backup_artifacts`·`restore_runs`)은 덤프하는 플랫폼 DB 안에 있어, `pg_restore --clean` 이 지금의 이력을 백업 시점 것으로 바꿨다 — 그 뒤의 백업이 목록에서 사라지고(객체는 버킷에 남아 찾을 길이 없다), 진행 중인 복구의 기록이 지워져 조회가 404 였으며, 되돌린 백업 자신은 `running` 으로 돌아와 다시 복구할 수 없었다. 플랫폼 DB 를 되돌릴 때 목차(`pg_restore -l`)에서 세 테이블의 항목(테이블·데이터·제약·인덱스)을 빼고 `-L` 로 복원한다. 덤프에는 남긴다 — 플랫폼 DB 를 통째로 잃었을 때 이전 백업들의 카탈로그(매니페스트·산출물 위치)를 되살릴 사본이 그것뿐이다(버킷에는 매니페스트가 없다). postgres 18 의 `pg_restore` 로 확인했다: 백업 뒤에 생긴 기록과 진행 중인 복구 기록이 남고 다른 테이블은 백업 시점으로 돌아가며, 고치기 전 방식(필터 없음)은 같은 상황에서 기록을 잃었다.

- **GitHub 스택에서 "실행"이 Trigger CI 단계에서 실패하던 것과, Dockerfile 경로 없이 만든 스택 파이프라인이 플랫폼 직접 적용으로 새던 것** (`internal/cicd/adapter/github/workflow_trigger.go` 신규, `internal/cicd/adapter/scaffold/renderer.go`, `internal/cicd/adapter/provisioning/bundle_factory.go`, `internal/cicd/domain/pipeline.go`): GitLab 에 이어 GitHub 번들에도 트리거를 실었다 — 같은 PAT 로 `POST /repos/{owner}/{repo}/actions/workflows/nullus-ci.yml/dispatches` 를 불러 `main` 에서 워크플로를 시작시킨다. GitHub 은 dispatch 에 실행 id 를 돌려주지 않으므로 몇 초 안에 새로 생긴 `workflow_dispatch` 실행을 찾아 그 주소를 실행 기록에 남기고, 못 찾으면 워크플로 페이지 주소를 준다(지어낸 실행 주소는 열리지 않는 링크가 된다). 그 브랜치의 최신 실행이 아직 돌고 있으면 새로 시작하지 않고 붙는다(GitLab 과 같은 이유). 리포·워크플로가 없으면(404) "프로비저닝을 다시", `workflow_dispatch` 가 없어 422 로 거절되면 워크플로의 `on:` 에 트리거를 더하거나 다시 프로비저닝하라고 말한다.

  **스캐폴딩 워크플로에 `workflow_dispatch` 를 둔다.** 없으면 GitHub 이 API 실행 요청을 거절해 실행이 push 로만 돈다. 이 변경 전에 만들어진 GitHub 파이프라인은 워크플로에 트리거가 없어 "실행"이 그 안내로 실패한다 — 파이프라인을 다시 프로비저닝하거나 `.github/workflows/nullus-ci.yml` 의 `on:` 에 `workflow_dispatch:` 를 더하면 된다.

  **스택에 묶인 파이프라인은 Dockerfile 경로가 비어 있어도 러너가 실행한다.** 위임 판정이 Dockerfile 경로를 요구해, API 로 경로 없이 만든 파이프라인(로컬 E2E 가이드의 "화면 대신 API 로 만들기")은 "실행"이 플랫폼의 직접 적용 경로로 가서 Argo CD 가 동기화하는 같은 리소스를 서로 덮어썼다. 이제 스택에 묶였으면 긴급모드만 빼고 모두 CI 에 넘긴다 — 통합모드 설계("플랫폼은 직접 git clone·docker build·kubectl apply 를 하지 않는다")대로다. "CI 플랫폼이 없다" 안내는 GitLab CI·GitHub Actions·Jenkins 를 함께 말한다.

- **GitLab 스택에서 "실행"이 Trigger CI 단계에서 실패하던 것** (`internal/cicd/adapter/gitlab/pipeline_trigger.go` 신규, `internal/cicd/adapter/provisioning/bundle_factory.go`, `internal/cicd/adapter/runner/delegate.go`, `internal/cicd/adapter/jenkins/client.go`, `internal/cicd/port/ci_server.go`): 스택에 묶인 파이프라인의 배포 실행은 플랫폼이 빌드하지 않고 CI 러너에 넘기는데, 그 넘김(`CITrigger`)이 Jenkins 번들에만 있어 GitLab 스택에서는 "실행을 넘길 CI 플랫폼이 없다"로 늘 실패했다(로컬 E2E 가이드 부록 C). GitLab 번들에 트리거를 실었다 — 같은 자동화 토큰으로 `POST /projects/:id/pipeline` 을 불러 `main` 파이프라인을 만들고 그 주소를 실행 기록에 남긴다. 프로젝트가 없으면(404) 상태 코드 대신 "프로비저닝이 끝나지 않았다"로 말하고, 그 밖의 거절(`.gitlab-ci.yml` 없음 등)은 GitLab 의 설명을 그대로 싣는다.

  **그 브랜치의 최신 파이프라인이 아직 돌고 있으면 새로 만들지 않고 그 실행에 붙는다.** 화면은 파이프라인을 만든 직후 "실행"을 한 번 더 부르는데, 스캐폴딩 커밋이 이미 파이프라인을 시작한 뒤라 또 만들면 같은 커밋의 배포 잡 둘이 같은 브랜치에 되커밋을 밀어 둘째가 non-fast-forward 로 실패한다. 이력 조회가 실패하면 중복 여부를 보지 않고 실행한다 — 조회는 중복을 피하기 위한 것이지 실행의 전제가 아니다.

  실행 주소는 플랫폼마다 모양이 달라(Jenkins `/job/…`, GitLab `/-/pipelines/…`) 위임기가 Jenkins 모양으로 지어내던 것을 트리거가 돌려주도록 포트를 바꿨다(`TriggerBuild` 가 주소를 함께 돌려준다). Jenkins 는 외부 주소(`jenkins.<도메인>`)를 알면 그것으로 링크를 만든다 — 클러스터 안 주소는 화면에서 열리지 않는다. "CI 플랫폼이 없다" 안내는 GitLab CI·Jenkins 를 함께 말한다. Gitea 스택의 CI 는 Jenkins 라 그 번들의 Jenkins 트리거가 이미 맡는다.

- **CI/CD 템플릿 생성·수정·삭제가 저장되지 않던 것** (`internal/cicd/adapter/repository/postgres_cicd_template.go`, `internal/cicd/adapter/handler/cicd_template_handler.go`, `internal/cicd/domain`, `db/migrations/000089`, `web/src/features/cicd`, `api/openapi.yaml`): Postgres 저장소의 Create·Update·Delete 가 TODO 로 성공만 돌려줘, 템플릿 화면의 버튼은 성공으로 응답하는데 목록은 바뀌지 않았다(로컬 E2E 가이드 부록 C 의 첫 항목). 세 메서드를 구현했다 — 같은 ID 는 덮어쓰지 않고 409 로 거부하고, 없는 템플릿의 수정·삭제는 404 다. 인메모리 저장소도 같은 에러를 낸다. 만든 사람(`created_by`)은 API 와 도메인이 받고 돌려주면서도 열이 없어 버려졌으므로 열을 더했다(시드 템플릿은 NULL).

  **수정은 요청에 있는 필드만 덧씌운다.** 화면은 이름·설명·유형·단계만 보내므로, 요청 그대로 전체를 바꾸면 시드 템플릿의 이름만 고쳐도 Dockerfile 경로와 환경 변수가 지워진다. 빌드 설정과 설명은 "안 보냄"과 "빈 값으로 지움"을 가려 받는다. 저장 전에 ID·이름·유형(`web`·`backend`·`batch`)·단계를 검사해 400 으로 알린다 — 유형이 틀린 템플릿으로 파이프라인을 만들면 `pipelines.app_type` ENUM 이 거부하므로 템플릿에서 먼저 막는다. 화면이 `appType: "web-backend"` 를 camelCase 키로 하드코딩해 보내 서버가 유형을 빈 값으로 받던 것도 함께 고쳤다 — 폼에 애플리케이션 유형 선택을 두고 서버 필드명(`app_type`)으로 보낸다. 실제 Postgres(testcontainers)에서 생성 → 조회 → 중복 거부 → 수정 → 삭제 왕복과 시드 템플릿의 빈 `created_by` 읽기를 확인했다. `api/openapi.yaml` 에 템플릿 생성·조회·수정·삭제 경로와 실제 응답 모양(snake_case, 빌드 설정·`created_by`)을 적고, `AppType` enum 을 옛 화면 값(`web-backend` 등)에서 서버 값(`web`·`backend`·`batch`)으로, `ErrorResponse` 를 실제 본문(`{"error": {code, http_status, message}}`)으로 맞췄다.

- **폐쇄망에서 생성된 파이프라인의 잡 이미지가 번들에 없던 것** (`internal/shared/domain/runtime_images.go`, `internal/cicd/adapter/scaffold`, `airgap/images/images.txt`, `airgap/scripts/00-generate-images.sh`, `scripts/verify-airgap-runtime-images.sh`, nullus-plan#64): 파이프라인 잡 이미지는 이름을 바꾸지 않고 노드의 containerd 미러가 내부 레지스트리에서 내준다 — 그래서 번들 목록에 오른 것만 받힌다. GitLab 의 `build`(`docker:27`)·`deploy`(`alpine:3.20`) 잡과 SAST 스캐너(`sonarsource/sonar-scanner-cli:12.2`, GitLab·Jenkins)가 목록에 없어, 폐쇄망 GitLab 파이프라인은 첫 실행에서 `ImagePullBackOff` 로 멈췄다. Trivy 스캐너는 카탈로그 차트가 같은 이미지를 써서 우연히 들어가 있었다. 세 이미지를 `RuntimeImages()` 에 올리고 렌더러가 그 상수를 쓰게 했다(dind 는 두 CI 가 같이 쓰므로 `JenkinsDindImage` → `DindImage`).

  **렌더 결과로 지킨다.** GitLab·Jenkins 파이프라인을 모든 단계를 켜고 렌더해 잡·서비스·에이전트 파드 이미지를 뽑고(GitLab 의 `$NULLUS_*_IMAGE` 는 기본값까지 따라간다), 전부 번들 목록에 있는지 본다 — 렌더러에 이미지를 새로 넣고 목록을 잊으면 CI 에서 걸린다. GitHub Actions 는 호스티드 러너라 대상이 아니다.

  스캐너 이미지는 amd64 빌드만 게시된다(태그 전부 확인) — arm64 노드는 에뮬레이션(binfmt·rosetta)이 있어야 돈다. 런타임 이미지 검증 스크립트는 노드 아키텍처로 pull 하므로 이런 이미지에서 실패했다 — `01-pull-images.sh` 와 같은 판정으로 반입 검증을 건너뛰고 끝에 알린다. kind(arm64)에서 `docker:27`·`alpine:3.20` 을 번들 경로(pull → save → `ctr import`)로 넣고 `imagePullPolicy: Never` 로 실행해 확인했다(스크립트 전체는 MinIO 이미지가 레지스트리에서 401 이라 이번에 돌리지 못했다).

- **설치 화면에서 고른 보안 도구가 설치 요청에서 빠지던 것** (`web/src/features/stack/pages/stack-install-page.tsx`): 요청을 만드는 `buildStackRequest` 가 `security` 를 싣지 않아, Security 탭에서 Trivy 를 골라도 요청 본문에는 `enabled: false` 로 나가 스캐너가 설치되지 않았다. 요청 변환(`toCreateStackBody`)은 그 값을 읽고 있어 단위 테스트로는 드러나지 않았다 — 화면에서 고르고 저장한 요청을 보는 테스트를 더했다(수정을 빼면 실패함을 확인).

- **values 편집기가 키에 점이 든 보호 경로를 찾지 못하던 것** (`internal/stack/domain/release_values.go`): 경로를 점마다 쪼개 찾아서 `grafana.ini.auth.generic_oauth` 처럼 키 자체에 점이 든 경로는 한 번도 찾지 못했다. Grafana 의 OIDC 블록을 지우거나 바꿔도 경고가 뜨지 않았다. 각 단계에서 남은 조각을 이어 붙인 긴 키부터 맞춰 본다.

- **SSO 를 다시 프로비저닝하면 Keycloak 매퍼 갱신이 500 으로 실패하던 것** (`internal/auth/adapter/keycloak/sso_client.go`): 이미 있는 프로토콜 매퍼를 갱신할 때 본문에 `id` 를 싣지 않았는데, Keycloak 은 갱신 대상을 경로가 아니라 본문의 `id` 로 찾아 `NullPointerException` 으로 500 을 낸다(26.0 실측). SonarQube SAML 매퍼를 다시 등록하다 드러났고, MinIO 의 `policy` 클레임 매퍼도 같은 경로라 SSO 를 켠 MinIO 스택은 `provisioning_sso` 를 다시 돌리면 이 단계에서 멈춘다. 테스트 스텁도 실제 Keycloak 처럼 id 없는 갱신을 거부하게 했다.

- **인메모리 호환성 저장소가 매트릭스를 Postgres 와 같은 id 순서로 고른다** (`internal/stack/adapter/repository/memory_compatibility.go`): 같은 도구를 담은 매트릭스가 여럿이면 Postgres 저장소는 `ORDER BY id` 의 첫 것을 고르는데, 인메모리 저장소는 맵 순서로 골라 같은 요청의 판정이 실행마다 달랐다. #285 의 `gitlab-argocd-sonarqube-v1` 이 GitLab 의 arm64 를 허용하면서 겹치는 매트릭스끼리 아키텍처 정보가 갈렸고, 혼합 아키텍처 판정 테스트 둘(`TestDeployHandler_Gate_FailsOnArchMiss`, `TestValidateCompatibility_PersistedMode_ClusterIDFallbackTriggersArchCheck`)이 30번에 4번꼴로 통과해 CI 가 운에 따라 깨졌다(고친 뒤 각 100번 모두 통과). `GetAll` 도 같은 순서로 돌려준다. 운영(Postgres) 판정은 바뀌지 않는다.

- **클러스터의 마지막 스택을 지워도 cert-manager·내부 CA·metrics-server·Gateway API CRD 가 남던 것** (`internal/stack/{domain,usecase,adapter/helm,adapter/repository}`, `cmd/api`, `airgap/helm/charts-catalog-values/installer`, `airgap/images/images.txt`): 스택들이 함께 쓰는 공용 자원을 회수하는 코드가 없었다. cert-manager 는 `cert-manager`, metrics-server 는 `kube-system` 에 깔리는데 삭제는 스택 네임스페이스와 `default` 만 봤고, cert-manager CRD 는 `keep` 정책이라 릴리스를 지워도 남는다. 내부 CA 는 10년짜리 개인키(`nullus-internal-ca`)째 남았다. Gateway CRD 정리는 있었지만 설치기가 만든 GatewayClass `envoy` 를 "쓰는 중" 으로 보아 한 번도 돌지 않았고, 이름 목록이라 Envoy 차트가 함께 까는 `*.gateway.envoyproxy.io`·`*.x-k8s.io` CRD 는 대상도 아니었다. 남은 것은 나중에 사용자가 같은 것을 설치할 때 Helm ownership 충돌로 막는다.

  클러스터의 마지막 스택을 지울 때(`deleting_shared`) **Nullus 가 설치한 것은 남기지 않고, 설치하지 않은 것은 건드리지 않는다.** 설치는 클러스터에 있던 cert-manager·metrics-server 를 재사용하므로 둘을 가른다 — 새로 까는 릴리스는 values 에 설치 표시(`nullus.io/installed-by=nullus`, 차트의 `commonLabels`)를 싣고(이미 있는 고객 릴리스를 업그레이드할 때는 싣지 않는다), 표시 전의 설치는 values 의 구조 지문으로 알아본다(`domain.IsNullusInstalledRelease`). 게이트웨이 단계는 새로 생긴 Gateway CRD 에만 표시를 달고, GatewayClass `envoy` 는 `create` 로 없을 때만 만든다 — 예전에는 설치마다 `apply` 로 덮어써 같은 이름의 고객 GatewayClass 도 바꿨다. 표시 전의 GatewayClass 는 옛 설치기가 apply 한 내용(`last-applied-configuration`)과 그대로 같을 때만 Nullus 것으로 보고, 그 무렵 생긴 Gateway CRD 만 함께 회수한다.

  **쓰는 곳이 있으면 남기고 무엇이 쓰는지 알린다**: 인증서·발급자·주인 없는 인증서 요청과 cainjector 주입(웹훅·APIService·CRD), cert-manager 에 기대는 다른 구성요소(trust-manager 등)는 cert-manager 를, 내부 CA 의 두 발급자로 받는 인증서는 내부 CA 를, HPA·VPA 는 metrics-server 를, 다른 GatewayClass(Istio 등)·Gateway·다른 곳의 Envoy Gateway 컨트롤러는 Gateway API 를 붙잡는다. 스택 네임스페이스도 예외로 두지 않는다 — 회수했으면 다 빠지기를 기다린 뒤 보고(finalizer 를 풀 컨트롤러를 먼저 지우지 않는다), `default`·사용자가 고른 이름처럼 회수하지 않는 자리면 거기 남은 것을 사용자 것으로 센다. 확인하지 못하면(조회 실패·values 를 못 읽음·같은 클러스터의 다른 스택 기록, `StackRepository.ListByCluster`) 남긴다. 같은 이유로 스택을 지울 때마다 `default` 의 cert-manager·metrics-server 를 무조건 지우던 것도 멈췄다. 삭제 출력에 섞이는 kubectl 표준 오류(죽은 APIService 의 discovery 오류 등)를 볼륨 이름으로 읽지 않도록 `parseResourceNames` 도 고쳤다.

  빈 kind 클러스터(`kind-nullus-develop`)에서 실제 설치 경로로 cert-manager·metrics-server·Envoy Gateway 를 깔고(표시 CRD 25개) 실측했다. 다른 스택 기록이 있으면 전부 남았다. 사용자 HPA 와 cainjector 를 쓰는 웹훅이 있으면 metrics-server·cert-manager 를 그 이름과 함께 남긴 채 내부 CA 와 Gateway API 만 회수했다. 표시를 모두 걷어 옛 설치와 같게 만든 뒤 지우면 지문으로 알아보고 전부 회수해, CRD 0개 · Helm 릴리스 0개 · 네임스페이스·APIService·Lease 까지 설치 전과 같아졌다.

- **스택을 다시 깔면 배포된 앱이 `ImagePullBackOff` 에서 벗어나지 못하던 것** (`scripts/runbook_local.sh`): kind 노드에 스택 레지스트리를 배선하는 곳이 `/etc/hosts` 에 이름이 **이미 있으면 건너뛰기만** 했다. 스택을 다시 깔면 게이트웨이 ClusterIP 가 새로 배정되는데 노드에는 옛 주소가 남아, kubelet 이 이미지를 받지 못한다 — 설치는 `completed` 이고 파이프라인도 성공하고 Argo CD 도 `Synced` 인데 앱만 뜨지 않으므로, 재설치 때마다 재현되면서도 원인이 드러나지 않는다. 건너뛰지 않고 갈아 끼운다. `/etc/hosts` 는 바인드 마운트라 `sed -i` 가 `Device or resource busy` 로 실패하므로 걸러 낸 내용을 같은 파일에 덮어쓴다.

- **CI 잡과 Argo CD 가 스택 도구 이름을 여전히 풀지 못하던 것** (`internal/stack/adapter/helm`): 게이트웨이가 선 뒤 러너·Argo CD 를 다시 적용하는 호출이 Gateway 매니페스트를 적용하기 **전에** 놓여 있었다. 데이터 플레인 Service 는 Gateway 를 적용해야 생기므로 그 주소 조회가 언제나 빈 값을 받았고, 경고 한 줄만 남기고 재적용을 건너뛰었다 — 설치는 `completed` 로 끝나고 파드도 전부 Running 이라 파이프라인을 돌려 `Could not resolve host` 를 볼 때까지 드러나지 않는다. 호출을 매니페스트 적용 뒤로 옮기고 그 순서를 계약 테스트로 고정한다. kind(arm64 3노드) `gitlab-argocd-v1` 실측: 수정 전에는 `host_aliases` 가 한 줄도 실리지 않았고, 수정 후 러너 TOML 과 Argo CD `hostAliases` 가 모두 게이트웨이 ClusterIP 를 받는다.

- **관측성 템플릿(`gitlab-argocd-otel-v1`)이 설치조차 되지 않고, 로그 도구는 고른 것과 다른 것이 깔리던 것** (`internal/stack/adapter/helm`): 템플릿과 카탈로그는 도구 이름을 사람이 읽는 표기로 담는데(`"Loki"`, `"Tempo"`), 차트를 고르는 쪽만 소문자 리터럴과 그대로 비교해 전부 `default` 로 떨어졌다. 자원 기본값 쪽은 이미 정규화해서 비교하므로 둘이 갈라졌고, **Tempo 의 values 가 OTel Collector 차트에 실려** 스키마 검증에서 설치가 통째로 실패했다 (`additional properties 'tempo', 'tempoQuery' not allowed`). 같은 이유로 **Loki 를 골라도 OpenSearch 가 깔렸다** — 이 증상은 한 번 고쳐진 적이 있지만(빠진 분기 추가) 대소문자 정규화가 빠져 그대로 재현됐다. 덧붙여 `installing_log_search` 의 자원 기본값에는 `loki` 분기 자체가 없어, Loki 를 골라도 `opensearch` 키를 보고 계획값이 한 줄도 닿지 않았다(값 모양도 OpenSearch 의 `master` 키였다). 세 곳 모두 `normalizeToolName` 하나를 쓰게 하고, 차트를 고르는 쪽과 자원 기본값을 고르는 쪽이 같은 도구를 가리키는지 계약 테스트로 고정한다 — 세 번째 어긋남을 찾아낸 것이 그 테스트다.

- **Grafana 가 스택이 함께 깐 백엔드에 연결되지 않던 것** (`internal/stack/adapter/helm`): 설치는 Prometheus·Loki·Tempo 를 세우고 OTel Collector 가 셋으로 내보내도록 배선하는데, 정작 그것들을 보는 화면인 Grafana 에는 데이터소스가 한 줄도 들어가지 않았다. 스택은 `completed` 이고 파드도 전부 Running 인데 Grafana 를 열면 비어 있다. 스택 설정이 어느 도구를 깔았는지 알고 있으므로, 실제로 설치한 백엔드만 데이터소스로 건다 — 고르지 않은 도구를 걸면 Grafana 가 시작부터 연결 오류를 띄워 무엇이 진짜 문제인지 가릴 수 없게 된다.

- **설치가 만든 내부 CA 를 정작 그 신뢰가 필요한 곳에 넣지 않던 것** (`internal/stack/adapter/helm`): 스택은 접속 도메인의 인증서를 자기 내부 CA 로 발급하는데, 그 CA 를 CI 잡에도 Argo CD 에도 넣지 않았다. 스택은 `completed` 이고 파드도 전부 Running 이지만 파이프라인을 돌리면 CI 잡이 clone 에서 `SSL certificate problem: unable to get local issuer certificate` 로, Argo CD 는 `x509: certificate signed by unknown authority` 로 멈춘다. 설치가 CA 사본을 스택 네임스페이스에 두고, CI 잡 파드가 볼륨으로 받아 컨테이너 신뢰 저장소에 더하며, Argo CD 는 차트의 `configs.tls.certificates` 로 받는다. **신뢰를 시스템 번들로 갈아치우지 않는다** — `GIT_SSL_CAINFO` 로 우리 CA 만 가리키면 공인 인증서를 쓰는 곳(모듈 프록시·서브모듈)에 닿지 못한다. 번들에 잇기만 해서도 안 된다: 잡이 `apk add` 같은 것을 하면 `ca-certificates` 트리거가 번들을 다시 만들어 이어 둔 CA 가 지워진다(실측에서 deploy 잡의 `git push` 가 그렇게 멈췄다). 배포판이 번들을 만들 때 읽는 소스 디렉터리에도 넣어 다시 만들어져도 살아남게 한다. CA 를 넣는 스크립트는 실패를 삼킨다 — 그것이 잡을 죽이면 원래 하려던 일까지 못 하게 된다. clone 은 helper 컨테이너가 build 보다 먼저 하므로 `pre_get_sources_script` 와 `pre_build_script` 두 자리에 모두 넣는다. Argo CD 도 러너와 같은 이유로 `gitlab.<도메인>` 을 풀지 못해 `dial tcp: lookup` 으로 멈추므로 게이트웨이가 선 뒤 러너와 함께 다시 적용한다.

- **arm64 클러스터에서 GitLab CI 가 한 건도 돌지 않고, 도는 잡도 스택 자신의 도구 이름을 풀지 못하던 것** (`internal/stack/domain`, `internal/stack/adapter/helm`): 스택은 `completed` 로 끝나고 러너 파드도 Running 이며 Pre-Deploy Gate 도 통과하는데, 파이프라인을 돌리면 전부 실패했다. 두 가지가 겹쳐 있었다. **(1) helper 이미지** — Kubernetes executor 는 잡마다 helper 컨테이너를 띄우고 그 태그에는 아키텍처가 박혀 있는데(`gitlab-runner-helper:x86_64-v17.7.0`), 설정하지 않으면 러너가 arm64 로 돌고 있어도 x86_64 를 고른다. arm64 노드에서는 init 컨테이너가 실행되지 못해 모든 잡이 `runner_system_failure` 로 끝났다. Harbor(#270)와 같은 부류이지만 그 게이트는 차트가 받는 컴포넌트 이미지만 보므로 러너 설정 안의 이 이미지는 잡지 못한다 — 노드 아키텍처가 한 종류일 때 `helper_image` 를 못박고, 모르거나 섞여 있으면 지금까지의 동작을 그대로 둔다. **(2) 스택 도구 이름** — 잡은 스택 자신의 GitLab 에서 소스를 받고(clone 주소는 GitLab 의 외부 주소다) 만든 이미지를 스택 레지스트리에 올리는데, 그 접속 도메인 이름을 클러스터 안에서는 아무도 풀어 주지 않아 `Could not resolve host: gitlab.<도메인>` 으로 끝났다. 게이트웨이가 Host 헤더로 라우팅하므로 서비스 주소로 대신할 수도 없다(포트가 다르다). 러너 설정의 `host_aliases` 로 `gitlab.<도메인>`·`registry.<도메인>` 을 게이트웨이 ClusterIP 에 건다 — 네임스페이스 안에서 끝나므로 클러스터 DNS(CoreDNS)도 개발자 머신의 `/etc/hosts` 도 건드리지 않는다. 게이트웨이는 설치 순서의 마지막이라 러너를 깔 때는 그 주소가 없어서, 게이트웨이가 선 뒤 러너 설치를 다시 적용한다(`helm upgrade --install` 은 멱등하고 등록 토큰 조회도 읽기다). 러너 차트·앱 버전은 `domain.GitLabRunnerChartVersion`·`GitLabRunnerAppVersion` 으로 모아 두었다 — helper 이미지 태그가 앱 버전을 그대로 쓰므로 차트를 올릴 때 함께 올라가야 한다. kind(arm64, 3노드) `gitlab-argocd-v1` 스택에서 실측: 수정 전에는 CI 가 `runner_system_failure` 로 전부 실패했고, 두 값을 넣은 뒤 React + Vite 앱이 `npm install` → `vite build` → 레지스트리 push → Argo CD `Synced/Healthy` → 파드가 React 번들을 서빙하는 데까지 통과했다.

- **kind 에 스택을 깔면 배포된 앱이 `ImagePullBackOff` 에서 벗어나지 못하던 것** (`scripts/runbook_local.sh`): 파이프라인이 이미지를 만들어 스택 레지스트리에 올리고 Argo CD 가 동기화까지 해도, 파드가 뜨지 않았다. 이미지를 받는 것은 파드가 아니라 노드의 containerd 인데, containerd 는 클러스터 DNS 를 쓰지 않아 `registry.<도메인>` 을 풀지 못하고 스택 내부 CA 도 모른다 — 파드 안에서 쓰는 이름 해석·신뢰 배선은 여기에 닿지 않는다. 실제 클러스터에서는 접속 도메인이 실 DNS 로 풀리고 인증서도 공인이라 필요 없는 일이라, 로컬 하네스인 런북이 대신 한다: `stack-up` 이 설치를 마친 뒤 kind 노드에 게이트웨이 주소와 스택 내부 CA 를 넣는다. 레지스트리별 `certs.d` 설정은 넣지 않는다 — 실측에서 CA 만으로 pull 이 성립한다.

- **`setup-local-domain.sh` 가 리눅스에서 아예 실행되지 않던 것** (`scripts/setup-local-domain.sh`): 노드에서 `host.docker.internal` 을 해석해 호스트 IP 를 찾는데, 그 이름은 Docker Desktop 이 넣어 주는 것이라 리눅스 Docker Engine 에는 없다. 그래서 스크립트가 첫 단계에서 멈췄고, SSO 배선이 한 줄도 적용되지 않았다. 안내는 `HOST_IP=<호스트IP>` 로 직접 넣으라고 했지만 코드가 조회 결과로 그 값을 무조건 덮어써서 그 우회도 듣지 않았다. 넘겨받은 값을 먼저 쓰고, 없으면 `host.docker.internal` 을, 그것도 없으면 kind 노드가 붙은 브리지의 기본 게이트웨이를 쓴다. 내부 CA 신뢰 명령도 OS 를 보고 고른다 — 리눅스에서 macOS 의 `security add-trusted-cert` 를 찍어 주면 그대로 붙여 넣었다가 실패한다.

- **런북이 리눅스 + rootful Docker 머신에서 처음부터 끝까지 돌지 못하던 것** (`scripts/runbook_local.sh`, `scripts/seed-token-sources.sh`, `docker-compose.dev.yaml`): `up --kind` 가 세 곳에서 차례로 멈췄다. (1) MinIO 가 Docker Hub 배포를 멈춰 `minio/minio:latest` 가 익명 pull 에서 거절돼 인프라 기동 자체가 실패했다 — 리포의 다른 모든 참조는 이미 `quay.io/minio/minio` 인데 dev compose 만 남아 있었다. (2) 포트 감지가 `lsof` 하나에 기대는데 `lsof` 는 다른 사용자의 프로세스를 보여주지 않는다. 리눅스 rootful Docker 는 root 소유 `docker-proxy` 가 포트를 잡으므로, postgres 가 healthy 이고 5433 이 LISTEN 인데도 "postgres did not start" 로 끝났다 — macOS Docker Desktop 에서는 드러나지 않는다. (3) 시드가 postgres 컨테이너 이름을 `draft-postgres-1` 로 박아 두었는데 compose 프로젝트 이름은 체크아웃 디렉터리 이름을 따라가므로, `nullus` 로 clone 한 체크아웃에서는 `No such container` 로 죽었다. 이미지를 quay 로 옮기고, 포트 감지는 `lsof` 가 비면 실제 TCP 연결로 다시 확인하며(`port_is_listening`), 컨테이너 이름은 `docker compose ps -q postgres` 에게 묻는다.
- **게이트웨이 스크립트를 인자 없이 실행하면 실패하고, 스택 도구를 브라우저로 열 수 없던 것** (`scripts/port-forward-gateway.sh`, `scripts/setup-local-domain.sh`, `docs/20_개발가이드`): 기본값이 `nullus` / `nullus-gateway` / `nullus.internal` 로 박혀 있었는데 실제 스택은 `nullus-<템플릿>` 네임스페이스에 `<도메인>-gateway` 를 세우므로, 그냥 실행하면 "네임스페이스가 없습니다" 로 끝났다 — 네임스페이스와 게이트웨이 이름을 미리 알아야만 쓸 수 있었다. 게다가 kind 가 퍼블리시하는 hostPort 는 30080·30443 을 가리키는데 게이트웨이 Service 는 무작위 NodePort 를 받고 `externalTrafficPolicy` 가 `Local` 이라(kind 는 컨트롤플레인에서 퍼블리시, envoy 는 워커에 뜬다) `localhost:32443` 이 아무 데도 닿지 않았다. 스택을 지정하지 않으면 kind 클러스터 전체에서 게이트웨이를 찾아 도커 네트워크 안의 SNI 라우터로 한 번에 연다 — **sudo 가 필요 없고**(도커가 443 을 잡는다) **스택 여러 개를 동시에** 열 수 있으며, NodePort 를 고정하지 않고 돌고 있는 게이트웨이에서 찾아내므로 다시 깔아 포트가 바뀌어도 스크립트만 다시 돌리면 된다. `externalTrafficPolicy: Local` 때문에 envoy 파드가 도는 노드를 골라 보낸다 — 아무 노드나 고르면 조용히 버려진다. 스택을 콕 집으면(`STACK_NAMESPACE=`) 종전 `kubectl port-forward` 경로를 그대로 탄다: 원격 클러스터처럼 노드에 도커로 닿을 수 없는 환경에는 그 방법밖에 없다. `setup-local-domain.sh` 가 안내하던 `sudo kubectl port-forward` 명령과 접속 도메인 가이드도 함께 고쳤다.

- **arm64(DGX Spark)에서 Harbor 가 뜨지 않고, Pre-Deploy Gate 가 그 설치를 막지 못하던 것** (`internal/stack/domain`, `internal/stack/adapter/helm`, `internal/stack/usecase`, `internal/admin/adapter/handler`, `db/migrations/000085`, `airgap/`, `docs/20_아키텍처`, nullus#270): 공식 goharbor 이미지는 어느 버전도 arm64 를 내지 않아(단일 아키 amd64 매니페스트) arm64 노드에서 `installing_harbor` 가 크래시했다. 게이트는 세 겹으로 놓쳤다 — `gitea-jenkins-argocd(-lite)` 매트릭스만 Harbor 를 amd64·arm64 로 잘못 선언했고, 셀프 등록 클러스터는 노드 탐색을 하지 않아 `node_architectures` 가 비어 `CLUSTER_ARCH_UNKNOWN` warn 에 그쳤으며(29 는 warn 에 동의하고 진행), 설치 파이프라인은 노드를 직접 보지 않았다. 도구별로 공식 이미지가 내는 아키텍처와 빈 아키텍처를 채우는 대체 출처를 도메인에 선언하고(`domain.ToolImageProfile` — 첫 항목: Harbor → [dasomel/harbor](https://github.com/dasomel/harbor) 멀티아키 재빌드 `ghcr.io/dasomel/goharbor/*:v2.15.0-build.32`, cosign 서명·SBOM·SLSA), 설치가 `validate` 단계에서 노드 아키텍처를 직접 읽어 뜰 이미지가 없는 도구가 있으면 헬름 설치 전에 멈추고, 대체 출처를 쓰면 그 사실을 설치 로그에 남긴 뒤 values 를 그 이미지로 채운다(사용자 `yaml_overrides` 가 여전히 이긴다, continue 에서도 돈다). 매트릭스의 ArchSupport 는 도메인 선언을 따르고 DB 는 마이그레이션으로 맞췄다(계약 테스트) — 같은 검사로 Nexus 도 드러났다: 설치하는 `sonatype/nexus3:3.64.0` 은 amd64 뿐(멀티아키는 3.80 부터)인데 amd64·arm64 로 선언돼 있어, 대체 출처 없이 amd64 로 바로잡아 arm64 에서는 설치 전에 막는다. 셀프 등록이 노드를 탐색하고, 아키텍처를 모르는 기존 셀프 클러스터는 재등록 호출에서 채운다. 에어갭 29 의 Harbor 전용 덮어쓰기(`helm/stack-overrides/linux-arm64`)는 걷어냈고, 번들 목록 계약 테스트는 설치 코드가 내는 이미지로 본다. 차트는 1.15.0 그대로이고 arm64 에서만 앱 2.15.0 이미지가 뜬다 — 에어갭 kind(Apple Silicon) 경로가 써 온 조합이다.

- **에어갭 스택 설치가 초반에 멈추던 것 — 번들이 설치 코드의 차트·이미지·스크립트를 다 담지 않았다** (`airgap/`, `internal/stack/adapter/helm`, nullus-plan#82): 에어갭 API 설치는 차트를 내부 OCI 레지스트리에서만 받는데 카탈로그에 openbao · external-secrets · postgresql 등 7개가 없어 어떤 템플릿이든 시크릿 평면 첫 단계에서 멈췄다. 이미지 목록은 차트 기본값으로 렌더해 설치가 덮어쓰는 이미지(스택 PostgreSQL `bitnamilegacy/postgresql:17.6.0-debian-12-r4` 등)가 빠졌고, helm 기본 kubeVersion(v1.20)으로 렌더해 argo-cd · cert-manager 이미지를 놓쳤으며, ESO 이미지가 차트 저장소 주소(`oci.external-secrets.io`)로 잘못 적혀 있었다. 번들은 차트·Trivy DB push와 API 설치 스크립트(28 · 14 · 29)와 oras 를 싣지 않았고 `install.sh` 는 Trivy DB 를 올리지 않았다. 설치 차트를 카탈로그에 추가하고(계약 테스트), 설치 코드가 에어갭 모드에서 쓰는 단계별 values 를 `charts-catalog-values/installer/` 로 뽑아(`-update-airgap-values`) 생성기가 그 values 와 kind 노드 kubeVersion 으로 렌더하며, 목록 헤더의 values 해시로 재생성 누락을 막는다. 번들에 14 · 28 · 29 · oras 를 싣고 `install.sh` 가 Trivy DB 를 올린다. 에어갭 kind 에 `docker.gitea.com` 미러를 추가한다. 대상 플랫폼 이미지를 제공하지 않는 멀티아키 이미지는 `01-pull-images.sh` 가 실패 대신 건너뛰어 `bundle/images.skipped-platform.txt` 에 남기고, `02-save-bundle.sh` · `12-push-to-registry.sh` 가 같은 기록으로 뺀다(매니페스트를 읽지 못하는 실패는 그대로 실패). `29-install-stacks-via-api.sh` 는 기본 스택 네임스페이스가 플랫폼이 사는 `nullus` 라 API 가 거부했고, 토큰을 받는 `nullus-bootstrap` 이 번들에 없었으며, 공식 goharbor 이미지는 어느 버전도 arm64 가 없어 arm64 클러스터에서 Harbor 가 뜨지 않았다 — 기본 네임스페이스를 비워 API 가 `nullus-<스택 이름>` 으로 정하게 하고, `pull-binaries.sh` 가 플랫폼별 `nullus-bootstrap` 을 빌드해 싣고 29 가 번들 bin 에서 찾으며, 29 가 `YAML_OVERRIDES_DIR` 의 단계별 values 를 `config.yaml_overrides` 로 싣는다(arm64 Harbor 이미지는 설치 백엔드가 고른다 — nullus#270).

- **에어갭 번들을 만들 수 없던 것 — 목록에 받을 수 없는 MinIO 이미지** (`airgap/`): 번들 이미지 목록에 GitLab 차트 내장 MinIO 서브차트의 `minio/minio:RELEASE.2017-12-28T01-21-00Z` · `minio/mc:RELEASE.2018-07-13T00-53-22Z` 가 있었다. MinIO 가 Docker Hub 배포를 멈춰 익명 pull 이 거절되고, `01-pull-images.sh` 는 하나라도 못 받으면 멈추므로 어느 머신에서도 번들 생성이 끝나지 않는다. 실제 설치는 `global.minio.enabled=false` 로 그 서브차트를 끄므로 목록을 만드는 카탈로그 values 도 같게 두고 두 이미지를 뺀다. 다시 들어오면 `TestAirgapImages_NoDockerHubMinIO` 가 막는다.

- **에어갭 설치의 Trivy 서버가 취약점 DB 를 인터넷에서 받으려 해 스캔이 전부 실패하던 것** (`internal/stack/adapter/helm`, `airgap/`): 에어갭 스택은 API 가 설치하는데(`29-install-stacks-via-api.sh`), 내부 미러 경로는 그 경로가 읽지 않는 `stack-values/trivy.yaml` 에만 있어 서버의 `TRIVY_DB_REPOSITORY` 가 `ghcr.io/aquasecurity/trivy-db` 로 남았다. 파일의 값도 호스트 주소 `localhost:5001` 이라 파드 안에서는 닿지 않았고, 계약 테스트는 그 값이 반입 경로와 같은지만 봤다. 에어갭 모드(`NULLUS_HELM_OCI_REGISTRY`)면 API 가 같은 레지스트리의 루트(`kind-registry:5000/aquasecurity/trivy-db`)와 `TRIVY_INSECURE=true` 를 넣고, YAML 오버라이드가 있는 분기에서도 빠지지 않는다. `stack-values/trivy.yaml` · 반입 스크립트 안내 · 설계 문서 §7.2 를 맞추고, 계약 테스트가 클러스터 안 주소와 코드 값을 함께 본다. 같은 이유로 **CI 잡의 trivy client 가 Java DB 를 인터넷(mirror.gcr.io)에서 받으려 해**, Maven 메타데이터가 없는 JAR 이 든 이미지의 스캔이 에어갭에서 FATAL 로 끝났다 — 에어갭 모드면 GitLab 스캔 잡 · Jenkins 스캐너 단계에 `TRIVY_JAVA_DB_REPOSITORY`(같은 내부 레지스트리)를 싣는다. 두 미러 경로 규칙은 `internal/shared/domain` 이 소유한다. 에어갭 번들 이미지 목록(`airgap/images/images.txt`)에도 Trivy 서버 · CI 스캔 잡이 쓰는 `aquasec/trivy:0.74.0` 이 없었다 — Trivy 카탈로그를 넣은 뒤 목록을 재생성하지 않았다. 목록에 넣고, 빠지면 `TestAirgapImages_IncludeTrivy` 가 막는다.

- **설치 이미지 스캔이 일시적으로 실패한 이미지를 다음 주기까지 실패로 남기던 것** (`internal/stack/adapter/imagescan`): kind 새 클러스터의 설치 직후 스캔에서 33개 중 2개가 레이어를 받다 끊겨 실패했다(argocd `failed to extract the archive: unexpected EOF`, gitlab-runner 파일 열기 실패). 같은 Trivy 서버로 다시 스캔하면 둘 다 통과했지만, 스캔 Job 이 이미지마다 한 번만 시도해 다음 주기 재스캔(기본 24h)까지 `failed` 로 남았다. 이미지마다 최대 3회(사이 10초) 시도하고, 끝내 실패하면 마지막 오류를 시도 횟수와 함께 남긴다. 스크립트를 가짜 trivy 로 실제 실행해 재시도·횟수·성공 이미지 무재시도를 확인하는 테스트를 둔다.

- **새 클러스터에서 스택 설치가 버킷 부트스트랩의 이미지 pull 실패로 멈추던 것** (`internal/shared/domain/runtime_images.go`, `airgap/`): MinIO 가 Docker Hub 배포를 멈춰 `docker.io/minio/mc` 가 태그와 무관하게 `pull access denied` 로 거절된다. 노드에 이미지 캐시가 남은 클러스터에서는 드러나지 않다가, kind 클러스터를 새로 만든 뒤 `gitlab-harbor-trivy-v1` 스택이 `installing_object_storage_buckets` 에서 ImagePullBackOff 로 실패했다. 버킷 부트스트랩 Job 이미지를 같은 태그의 `quay.io/minio/mc:RELEASE.2025-05-21T01-59-54Z`(amd64·arm64)로 옮기고, 에어갭 생성기·이미지 목록·반입 검증 스크립트를 함께 맞춘다. 런타임 이미지가 Docker Hub 의 `minio/*` 를 참조하면 `TestRuntimeImages_MinIO_이미지는_quay_에서_받는다` 가 막는다.

- **Harbor 레지스트리 인증 realm 이 http 로 나가던 결함, YAML override 가 있는 스택에서 GitLab realm 이 http 로 돌아가던 결함** (`internal/stack/adapter/helm/helm-values.go`, nullus-plan#76): Harbor 는 realm 을 따로 정하는 설정이 없어 `<externalURL>/service/token` 을 광고한다. SSO·TLS 를 켜지 않은 스택은 externalURL 이 http 라, 게이트웨이 HTTPS 리스너로 붙은 스캐너(Trivy 등 go-containerregistry)가 http realm 을 거부하는 구조였다. 접속 도메인이 있으면 externalURL 을 항상 `https://harbor.<도메인>` 으로 둔다 — 업로드 Location 은 `registry.relativeurls` 로 스킴이 나가지 않고, 도구 링크(`domain.ToolAccessURL`)·OIDC redirect 는 이미 https 다. Harbor UI 는 CSRF 쿠키가 Secure 가 되므로 https 로 연다. 또 YAML override 가 하나라도 있으면 `valuesForStep` 이 다른 분기를 타는데, 그 분기에 GitLab 공용 값(`registry.authEndpoint`, `global.hosts.https`)이 빠져 있어 다른 도구 하나만 손봐도 GitLab realm 이 http 로 돌아갔다. kind 실측에서 Harbor 가 https·http 요청 모두에 `realm="https://harbor.<도메인>/service/token"` 을 광고하고, 파이프라인이 우회 없이 Harbor push·Trivy 스캔·Argo CD pull 까지 성공했다.

- **스택 템플릿 생성·수정이 400 으로 거절되던 결함** (`internal/stack/adapter/repository/postgres_template.go`): `golden_path_templates.estimated_install_time` 은 분 단위(int4)이고 시드도 분 값을 넣는데, 저장소가 `time.Duration` 을 나노초 그대로 쓰고 읽었다. 화면·API 로 템플릿을 만들면 `greater than maximum value for int4` 로 거절됐고, 시드 템플릿의 설치 시간은 110ns 로 읽혔다. 경계에서 분 ↔ Duration 으로 바꾼다. 통합 테스트로 시드 읽기·생성·수정 왕복과 저장된 컬럼 값을 고정했다.

- **스택 템플릿에 이미지 스캐너(Trivy)를 담을 수 없던 결함** (`web/src/features/stack/utils/template-{config,overrides}.ts`, `template-tool-editor.tsx`, `tool-copy.ts`, nullus-plan#76): 템플릿 편집기에 Security 섹션이 없었고, API 로 `image_scanner` 를 넣어도 설치 마법사가 그 카테고리를 몰라 버렸다 — 템플릿으로 시작한 설치에서 스캐너가 조용히 빠졌다. 편집기에 Security › Image Scanner(Trivy)를 두고, 템플릿을 설치 초안으로 옮길 때 `security.imageScanner` 를 채운다(템플릿이 고르지 않으면 다른 섹션처럼 비운다). kind 실측에서 `GitLab + Harbor + Trivy` 템플릿을 만들고 그 템플릿으로 스택을 설치했다 — 템플릿 기반 자원 계획도 함께 채워졌다.

- **GitLab + Harbor 스택의 파이프라인이 docker login 에서 죽던 결함** (`internal/cicd/adapter/provisioning/bundle_factory.go`): 스택이 설치한 Harbor·Nexus 관리자 자격증명을 CI 변수로 푸는 배선이 Gitea 번들에만 있었다. GitLab 스택 파이프라인에는 `HARBOR_USERNAME`/`HARBOR_PASSWORD` 가 등록되지 않아 build 가 `Must provide --username with --password-stdin` 로 실패하고 스캔·배포를 건너뛰었다(기본 `GitLab + Harbor` 템플릿도 해당). 파이프라인 삭제 시 Harbor 이미지 저장소 정리도 같은 이유로 빠져 있었다. 두 번들이 같은 헬퍼로 자격증명과 이미지 삭제기를 붙인다. kind 실측에서 변수 등록 → `Login Succeeded` → Harbor push → 스캔 `gate=warn`(HIGH 6 / MEDIUM 23 / LOW 19) → Argo CD 가 Harbor 에서 같은 digest 로 pull 해 앱 파드가 Running 이 됐다.

- **GitLab 레지스트리 인증 realm 이 http 로 나가 이미지 스캔이 실패하던 결함** (`internal/stack/adapter/helm/helm-values.go`, nullus-plan#76): 게이트웨이는 설정과 무관하게 HTTPS 리스너를 여는데, 스택 GitLab 이 http 로 설정되면 레지스트리 인증 realm 이 `http://gitlab.<도메인>/jwt/auth` 로 나갔다. https 로 접속한 엄격한 클라이언트(Trivy·crane 등 go-containerregistry)는 `realm scheme "http" not allowed for a secure registry` 로 거부해 **스캔 잡이 매번 실패했다.** GitLab 차트의 `registry.authEndpoint` 를 `https://gitlab.<도메인>` 으로 둔다. GitLab 외부 주소 전체는 그대로다 — 바꾸면 러너 clone 과 deploy 잡의 push 가 내부 CA 신뢰 문제에 걸린다. kind 에 새로 설치한 스택에서 **우회 없이** 빌드 push · 스캔 · Argo CD 배포 pull 이 모두 성공했다.

- **취소된 실행의 스캔 단계가 `error` 로 남던 결함** (`internal/cicd/**`, `web/src/features/cicd/utils/stage-states.ts`, nullus-plan#76): 새 커밋이 앞선 실행을 밀어내 취소되면 취소가 실패로 정규화되어 스캔 판정이 `error` 로 기록됐다 — 대시보드가 스캐너 장애로 센다. Jenkins `ABORTED`·GitLab `canceled`·GitHub `cancelled` 를 `canceled` 로 따로 정규화하고, 동기화는 취소된 스캔 단계의 판정을 남기지 않는다. 이 규칙 전에 `error` 로 남은 기록은 다시 동기화할 때 걷어낸다. 화면은 지금처럼 끝나지 못한 단계로 그린다. kind 실측에서 자동 취소된 실행의 기록이 사라지고 정상 실행의 기록만 남았다.

- **스택 삭제 뒤 설치 잔여물이 남던 결함** (`internal/stack/usecase/delete_stack.go`, `delete_stack_leftovers.go`): 사용자가 고른 네임스페이스는 통째로 회수하지 않는데, 그 안과 클러스터 범위에 잔여물이 남았다. ① Envoy Gateway 차트 Helm 훅의 `ClusterRole`·`ClusterRoleBinding`(`eg-gateway-helm-certgen:<ns>`)과 `MutatingWebhookConfiguration`(`envoy-gateway-topology-injector.<ns>`) — 훅은 릴리스가 소유하지 않아 uninstall 이 지우지 않고 네임스페이스 삭제로도 사라지지 않는다. ② 이름 목록에 있던 Role/RoleBinding — 청소 목록 조회가 `role`·`rolebinding` 을 가져오지 않았다. ③ OpenBao 부트스트랩 잡·서비스 계정, Envoy Gateway certgen Secret, cicd 가 만든 Argo CD 저장소 Secret. 클러스터 범위는 네임스페이스가 붙은 정확한 이름으로(플랫폼 네임스페이스 제외), 네임스페이스 안은 종류·라벨까지 맞을 때만 지운다 — 같은 네임스페이스의 남의 `envoy` Secret 은 건드리지 않는다. kind 실측에서 삭제 뒤 클러스터 범위 잔여물 0건, 네임스페이스에는 기본 `kube-root-ca.crt`·`default` 서비스 계정만 남았다.

- **새 GitLab 스택에서 러너가 등록되지 않아 CI 가 한 건도 돌지 않던 결함** (`internal/stack/adapter/helm/gitlab-runner.go`): 러너 등록 토큰을 **GitLab DB 마이그레이션이 끝나기 전에** 읽었다. 마이그레이션은 끝날 때 등록 토큰을 차트 Secret 값으로 다시 넣으므로, 러너가 받은 토큰은 곧 무효가 되어 `403 invalid token supplied` 로 등록에 실패했다. kind 실측에서 설치가 넘긴 토큰(20자)은 GitLab 의 현재 토큰(차트 Secret 과 같은 64자)과 달랐고, 마이그레이션 완료(10:26:41) 6초 뒤에 러너가 배포됐다. 토큰을 읽기 전에 마이그레이션 잡(`app=migrations,release=gitlab`) 완료를 기다린다. 잡이 없거나 확인에 실패하면 경고만 남기고 진행한다 — 없는 잡을 기다리다 설치가 멈추면 안 된다.

- **이미지 스캔 잡이 레지스트리에서 이미지를 받지 못해 배포가 전부 막히던 결함** (`internal/cicd/adapter/scaffold/{renderer,jenkins_renderer}.go`, nullus-plan#76): 머지 후 kind 의 GitLab + Argo CD + Trivy 스택에서 파이프라인을 실제로 돌리자 **스캔 잡이 매번 실패했다.** 스캐너는 빌드가 올린 이미지를 레지스트리에서 다시 받는데, 스캔 잡에 레지스트리 자격증명도 인증서 설정도 없었다(`x509: certificate signed by unknown authority`). 스캔 불가는 기본 정책상 차단이라 **스캐너를 켠 스택의 배포가 전부 막히는** 상태였다. 스캔 잡에 빌드와 같은 자격증명(`TRIVY_USERNAME`·`TRIVY_PASSWORD`)을 넘기고, 빌드가 `--insecure-registry` 로 push 하는 GitLab CI·Jenkins 에서는 `TRIVY_INSECURE` 도 켠다. Jenkins 는 트레이스를 끈 채 넘긴다.

  같은 실측에서 이미지 스캔 흐름을 끝까지 확인했다: 스캔 파이프라인을 만들면 기본 정책이 프로젝트 변수(마스킹·보호 없음)로 실리고 `.gitlab-ci.yml` 에는 정책 값이 없다 → `alpine:3.19.0` 이 경고(HIGH 6)로 통과·배포 → 스택 정책을 HIGH 차단으로 저장하자 변수가 `HIGH,CRITICAL` 로 바뀌고 **커밋 없이 돌린 다음 실행이 차단** → Trivy 를 내리고 allow 로 바꾸자 통과. 동기화는 각 실행을 `error`(리포트 없음)·`warn`·`block`·`error` 로, 리포트가 있는 실행은 건수·다이제스트·DB 시각·스캐너 버전과 함께 기록했다. GitHub 리더는 실제 GitHub API(공개 저장소의 실행·잡·26.5MB 산출물 zip)로 확인했다.

  **아직 남은 것**: 스택 GitLab 이 http 로 설정되면 레지스트리 인증 realm 이 `http://` 인데 게이트웨이는 레지스트리를 https 로도 노출한다. https 로 접속한 Trivy(go-containerregistry)는 이 realm 을 거부한다(`realm scheme "http" not allowed for a secure registry`). 실측은 스캔 잡만 `:80` 으로 읽게 우회했고, 제품 해법은 결정이 필요하다.

- **서버 주소 없는 kubeconfig 로 kubectl 을 실행하지 않는다** (`internal/shared/kubeconfig` 신규, `internal/stack/usecase/delete_stack.go`, `internal/stack/adapter/helm/kubectl.go`): kubectl 은 kubeconfig 에서 API 서버를 못 찾으면 **오류 없이 `http://localhost:8080` 으로 폴백한다.** 스택 삭제·설치 경로는 kubeconfig 가 비었는지만 봤으므로, 형식만 맞고 서버가 없는 값이면 apply·delete 가 그 머신의 8080 으로 갔다 — 응답이 없으면 타임아웃 × 재시도로 매달리고, 응답하는 무언가가 있으면 엉뚱한 곳을 건드린다.

  테스트에서 무한 대기로 드러났다. 삭제 유스케이스의 기본 구현 셋(`listNamespaceResources`·`deleteResource`·`deleteManifest`)이 테스트 훅을 거치지 않고 실제 kubectl 을 불렀고, 테스트 kubeconfig 는 `clusters:` 이름만 있고 서버가 없었다. CI 는 8080 이 비어 즉시 실패해 가려졌고, 8080 을 다른 프로세스가 점유한 로컬에서는 `internal/stack/usecase` 가 끝나지 않았다. 실행 직전에 **현재 컨텍스트 → 클러스터 → 서버** 를 네트워크 없이 확인해 막는다. 이제 실제 kubectl 이 PATH 에 있는 채로 `internal/stack/...` 가 66초에 끝난다.

- **두 번째 스택 설치를 매번 막던 ESO 소유권 — 인수 대상을 애노테이션으로 찾는다** (`internal/stack/adapter/helm/external-secrets.go`, `internal/stack/usecase/delete_stack.go`): 스택을 지우고 **다른 네임스페이스에 새로 만들면 그때마다 설치가 죽었다.** 실환경 재설치에서 드러났다.

  **인수 대상이 24분의 2였다.** ESO CRD 는 클러스터 범위라 Helm 이 릴리스 삭제 시 지우지 않는다. 코드는 그 사실을 알고 소유권 인수 로직을 두었는데(주석도 *"멀티 스택 제품에서는 반드시 발생하는 상황"* 이라 적고 있다), 대상 목록에 CRD 두 개만 하드코딩돼 있었다. 차트 2.7.0 이 실제로 만드는 것은 CRD 24개 · ClusterRole 5개 · ClusterRoleBinding 2개 · ValidatingWebhookConfiguration 2개다. 알파벳 순으로 첫 미인수 리소스(`acraccesstokens.generators.external-secrets.io`)에서 `invalid ownership metadata` 로 막혔다.

  종류를 손으로 적는 대신 **Helm 이 소유권 충돌을 판정하는 바로 그 애노테이션**(`meta.helm.sh/release-name`)으로 찾는다. 차트가 리소스를 늘려도 따라가고, 살아 있는 다른 스택의 것을 뺏지 않는 기존 가드는 그대로다. 건별 로그는 30건을 넘겨 설치 흐름을 덮으므로 한 줄로 요약한다.

- **네임스페이스가 영구 Terminating 으로 남던 것 — ESO 웹훅을 커스텀 리소스보다 먼저 지운다** (`internal/stack/usecase/delete_stack.go`): 스택을 지우면 네임스페이스가 삭제되지 않고 **몇 시간이고 Terminating 에 머물렀다.** 사람이 손을 대야만 풀렸다.

  **웹훅과 그것이 검증하는 리소스의 순서 문제다.** 삭제는 ExternalSecret 을 먼저 지우도록 이미 정렬돼 있었지만, 검증 웹훅 설정은 아무도 지우지 않았다. 웹훅이 남은 채 그것을 서빙하던 서비스가 사라지면 남은 ExternalSecret 삭제 요청이 **webhook 호출 실패로 거부되고**, 네임스페이스는 그 리소스를 회수하지 못한다.

  웹훅을 커스텀 리소스보다 **먼저** 지운다. 호출 순서가 곧 규칙이므로 순서 자체를 테스트로 고정했다. 이름으로 찾지 않는다 — 실제 이름이 `externalsecret-validate` / `secretstore-validate` 라 `external-secrets` 로 훑는 코드가 놓친다. ESO CRD 도 Argo CD·Gateway 와 같이 삭제 시 정리한다.

- **게이트웨이 설치가 helm CLI 버전에 묶여 있던 것 — 라이브러리에 레지스트리 클라이언트를 붙인다** (`internal/stack/adapter/helm/installer.go`): `installing_gateway` 가 `missing registry client; fallback helm cli install failed` 로 죽었다.

  `action.Configuration.Init` 은 레지스트리 클라이언트를 만들지 않아 `oci://` 차트 조회가 실패했고, 그동안은 helm CLI 로 폴백해 넘겼다. **그 폴백이 PATH 의 CLI 버전에 묶여 있다** — helm v4 가 잡히면 폴백까지 함께 실패해 게이트웨이가 통째로 막힌다. 런북은 helm 존재만 확인하고 버전은 보지 않는다. `registry.NewClient()` 를 붙여 라이브러리 안에서 해결한다. 폴백 경로는 남겨 두되 이제 타지 않는다.

- **GitLab CI 가 한 건도 돌지 않던 것 — 러너 토큰을 등록 토큰으로 넘긴다** (`internal/stack/adapter/helm/gitlab-runner.go`, `orchestrator.go`): `gitlab-*` 골든패스로 설치한 스택에서 러너가 크래시 루프로 죽어 **파이프라인이 하나도 실행되지 않았다.** 실환경 리허설에서 드러났다.

  **원인은 토큰의 종류를 구분하지 않은 것이다.** 설치기가 rails 로 인스턴스 러너를 만들어 그 **인증 토큰**을 얻고, 그것을 차트의 `runnerToken` 으로 넘겼다. 인증 토큰은 "이미 등록된 러너의 자격증명" 이므로 러너는 등록이 아니라 **검증**을 시도한다. 그 러너가 GitLab 에서 사라지자 `Verifying runner... is removed` 로 30회 재시도 후 죽었고, **복구 경로가 없었다** — 인증 토큰은 일회성이라 다시 등록할 수단이 없다.

  등록 토큰(`runnerRegistrationToken`)을 쓰면 러너가 **스스로 등록**하므로 같은 상황에서 회복한다. 그래서 rails 탐침 한 번으로 `allow_runner_registration_token` 과 두 토큰을 함께 읽고, 등록 토큰을 쓸 수 있으면 그쪽을, 막혀 있으면 인증 토큰을 고른다. 토큰 종류를 타입으로 들고 다녀(`runnerToken{Value, Kind}`) **자리를 잘못 잡는 실수가 컴파일 단계에서 막히게** 했다.

  탐침 출력을 `key=value` 로 고정했다. 예전 파서는 "마지막 공백 없는 줄" 을 토큰으로 집었는데, rails 가 뒤에 경고 한 줄만 찍어도 그것이 토큰이 되는 구조였다.

  **설치 시점 검사만으로는 못 잡는다.** `verifyReleaseRuntimeReadiness` 가 `container.Ready` 까지 보지만, 러너는 설치 직후엔 정상이었고 그 뒤에 무너졌다 — 설치는 `completed` 로 끝났고 CI 는 영영 돌지 않았다. 자가 치유되는 토큰을 쓰는 것이 이 부류에 대한 답이다.

- **Harbor 가 공개된 기본 암호화 키로 돌고 있었다** (`internal/stack/adapter/helm/values.go`, `secret-provisioning.go`, `internal/stack/domain/connection.go`): Harbor 는 로봇 계정 자격증명과 레플리케이션 엔드포인트 비밀번호를 **DB 에 암호화해 저장**하는데, 그 키가 차트 기본값 `not-a-secure-key` 였다. 설치된 클러스터에서 값을 꺼내 확인했다.

  **백업이 이 결함을 증폭한다.** 산출물 `volumes/harbor-database.tar` 를 손에 넣은 사람은 Harbor 차트에 공개된 문자열로 그 안의 자격증명을 전부 풀 수 있다. 백업을 잘 만들수록 노출이 커지는 종류다.

  관리자 비밀번호가 이미 지나가는 길에 얹었다 — Nullus 가 생성 → OpenBao write → ExternalSecret → K8s Secret → 차트가 `existingSecretSecretKey` 로 참조. 값을 values 에 직접 넣지 않는 이유가 있다: **values 는 Helm 릴리스 Secret 에 그대로 저장되므로** 평문으로 넘기면 키를 한 곳 더 흘린다. Secret 이름만 넘긴다.

  길이를 엔트리별로 지정할 수 있게 `SecretEntry.Length` 를 더했다. Harbor 의 이 키는 AES-128 이라 **정확히 16자**여야 하고, 기본 43자를 넣으면 core 가 기동 시 죽는다.

  **부수 효과로 Helm 재적용 복구의 전제가 설계가 된다.** 지금까지 재설치해도 복원된 Harbor DB 를 읽을 수 있었던 것은 그 키가 우연히 고정 기본값이었기 때문이고, 차트가 버전을 올려 랜덤화하면 조용히 깨질 자리였다. 이제 금고가 SoT 이므로 복구가 금고를 되돌리면 같은 키가 돌아온다.

  **기존 설치에는 자동 적용되지 않는다.** 키를 바꾸면 이미 암호화된 데이터를 읽지 못하므로, 이 변경은 신규 설치부터 유효하다. 기존 스택은 Harbor 의 재암호화 절차가 필요하다.

- **백업 화면에 갈 방법이 없었다** (`web/src/app/routes.tsx`, `web/src/components/layout/nav-model.tsx`): 화면은 만들어졌는데 **어디서도 열 수 없었다.** `BackupPage` 의 lazy 선언과 사이드바 아이콘 import 는 들어갔지만 정작 라우트 항목(`{ path: 'admin/backup' }`)과 메뉴 항목이 빠져, 주소를 직접 쳐도 404 였고 사이드바에도 나오지 않았다.

  컴포넌트 테스트 10건은 전부 통과하고 있었다 — **페이지를 직접 렌더하므로 라우팅을 지나간다.** 그래서 선언이 아니라 **등록**을 보는 테스트를 넣었다(`routes.backup.test.tsx`): 라우트 항목 · 메뉴 항목 · 두 언어의 번역 키.

- **백업 목록이 5분간 비어 보였다** (`web/src/features/admin/api/backup-api.ts`): `useBackupRuns` 가 `initialData: []` 를 주는데 전역 `staleTime` 이 5분이다(`lib/query-client.ts`). react-query 는 그 빈 배열을 **신선한 값으로 보고 조회하지 않는다** — 백업이 있어도 화면은 "아직 백업이 없습니다" 로 남고, 5분이 지나거나 다른 이유로 무효화될 때까지 그대로다.

  `initialData` 를 빼고 호출부에서 기본값을 준다. 캐시를 빈 값으로 채우지 않는다는 성질을 테스트로 고정했다.

- **복구가 "이전 상태" 를 재현할 수 있게 하는 두 가지** (`internal/backup/**`, `internal/stack/adapter/helm/preflight.go`, `internal/shared/domain/restore_marker.go` 신규): 실환경 리허설에서 지문이 일치하고 파이프라인까지 다시 도는 것을 확인한 뒤, **그 다음 단계에서 막히는 두 지점**이 드러났다.

  **① 차트 버전을 몰라서 같은 버전으로 되돌릴 수 없었다.** 복구가 다른 버전으로 재설치하면 도구들이 기동하며 **스키마 마이그레이션을 돌린다** — 그 순간 데이터는 백업 시점의 모습이 아니게 되고, 되돌릴 수 없다. "복구했다" 와 "이전 상태다" 가 갈리는 지점인데 근거가 될 값이 어디에도 없었다.

    릴리스 Secret(`sh.helm.release.v1.*`)은 리소스 덤프에 이미 담겨 있었지만 그것은 **암호화된 데다 통째로 풀어야** 읽을 수 있다. 버전 선택은 복구를 시작하기 전에 해야 하므로, 암호화하지 않는 매니페스트에 `helm_releases` 로 따로 남긴다(`HelmReleaseReader`). 리비전마다 Secret 이 남으므로 **가장 높은 리비전만** 고른다 — 낡은 것을 고르면 백업 시점에 실제로 돌던 버전이 아니다. 매니페스트의 "비밀값을 담지 않는다" 불변식은 그대로다(차트 이름·버전은 비밀이 아니다).

    복구는 대상 네임스페이스의 현재 버전과 대조해 어긋나면 무엇이 어긋났는지 남긴다(`CompareHelmReleases`). **막지는 않는다** — 버전을 올린 뒤 데이터만 회수하는 길이 있고, 여기서 멈추면 그 길이 막힌다. 기록이 없는 옛 백업은 비교하지 않는다: 없는 것을 "다르다" 로 읽으면 멀쩡한 복구가 경고투성이가 되어 진짜 경고가 묻힌다.

  **② 설치 preflight 가 복구된 볼륨을 잔여물로 오인해 막았다.** 이 가드는 이유가 있다 — 이전 설치의 볼륨이 남으면 새 설치가 옛 데이터베이스를 물려받고, 그 비밀번호는 이번에 만든 Secret 과 어긋나 **20분 뒤 Gitea 의 28P01 이나 Harbor 의 401 로** 드러난다. 그런데 **복구가 방금 놓아둔 볼륨은 사정이 다르다**: 복구는 볼륨과 함께 그 시점의 Secret 과 금고까지 되돌리므로 어긋날 것이 없다.

    두 경우를 가를 근거를 **볼륨 자체에** 둔다(`backup.nullus.io/restored-from` = 백업 실행 ID). 네임스페이스 밖의 기록에 의존하면 그 기록이 사라진 뒤 다시 구분할 수 없다. 남은 볼륨이 **전부 같은 백업에서 왔을 때만** 통과시킨다 — 하나라도 출처가 없거나 서로 다르면 어느 시점의 상태인지 말할 수 없고, 말할 수 없으면 막는 편이 싸다. 판정은 `kubectl` 호출과 분리해 클러스터 없이 검증한다(`classifyLeftovers`): 이 판정이 틀리면 복구본을 잔여로 오인해 부당하게 막거나, 잔여를 복구본으로 오인해 통과시킨다. **뒤쪽이 훨씬 비싸다.**

  둘 다 **Helm 릴리스 재적용 방식으로 가기 위한 선행 조건**이다. 오늘 나온 결함 ③④⑤ 와 Argo CD 누락은 모두 "손으로 관리하는 종류 목록에서 빠졌다" 는 한 뿌리이고, 그 목록을 없애려면 복구가 릴리스를 다시 설치할 수 있어야 한다. 그러려면 **어느 버전인지**(①) 알아야 하고, **볼륨이 남은 채로 설치가 가능해야**(②) 한다.

- **백업/복구가 실제 스택에서 동작하지 않던 결함 4건** — 실환경 리허설(스택 설치 + React 파이프라인 구동 상태에서 백업·복구)에서 드러났다. 넷 다 단위·통합 테스트와 축소 리허설을 전부 통과한 코드에서 나왔다.

  **① `backup_runs.stack_id` 가 UUID 였다** (`db/migrations/000076`). Nullus 스택 ID 는 UUID 가 아니라 `stk_352e9f68db06` 형태의 varchar 다. 그래서 **스택을 대상으로 하는 백업(`full`·`stack_only`)이 행을 만드는 순간 죽었다** — `platform_only` 만 통과해 그동안 드러나지 않았고, 통합 테스트도 `stack_id` 에 uuid 를 넣고 있어 못 잡았다.

  **② KV export 가 운영 경로에서 동작하지 않았다** (두 겹). `ListKeys` 가 HTTP `LIST` 메서드를 쓰는데, **운영 경로인 API server proxy transport 는 GET/POST 만 지원한다** — 로컬 직결에서는 되고 운영에서만 죽는다. `GET ...?list=true` 로 바꾸자 이번엔 그 쿼리가 `Suffix()` 를 통해 **경로 조각으로 이스케이프돼** 프록시 URL 이 깨졌다. transport 가 쿼리를 분리하도록 함께 고쳤다.

  **③ ESO 시크릿 배선이 백업에서 통째로 빠졌다.** ESO 가 만든 Secret 은 `ownerReferences` 때문에 건너뛴다(소유자가 다시 만들 것이므로 옳다). 그런데 그 **소유자인 `ExternalSecret`/`SecretStore` CR 도 `dumpKinds` 에 없었다.** 다시 만들 주체가 사라져, **복구가 `succeeded` 를 반환하고도 Gitea·Harbor·Jenkins 가 `CreateContainerConfigError` 로 멈춘 채 남았다.** 값은 금고(OpenBao)가 SoT 이므로, 되살릴 것은 배선이고 값은 KV import 가 되돌린 금고에서 ESO 가 다시 끌어온다.

  **④ 클러스터 범위 CRD 가 백업에서 빠졌다.** CRD 는 클러스터 범위라 네임스페이스 덤프에 들어가지 않는다. 그래서 복구가 ESO 의 `SecretStore`/`ExternalSecret` 을 되돌릴 때 **`no matches for kind` 로 죽었다** — CRD 가 등록되기 전에 그 CR 을 밀었기 때문이다. 스택의 Helm 릴리스가 소유한 CRD 를 백업에 넣고, **복원 순서를 CRD → CR 로 강제**했다(등록이 discovery 에 반영될 때까지 기다린다).

  **③④ 는 같은 뿌리다.** 복구 모델이 "네임스페이스 리소스를 apply" 인데 스택 설치는 **Helm 릴리스**로 이루어진다 — Helm 이 만드는 클러스터 범위 리소스(CRD)와 컨트롤러가 재생성하는 리소스(ESO Secret)가 그 사이로 빠진다. 국소적으로는 위 두 수정으로 메웠고, 복구를 Helm 릴리스 재적용으로 바꾸는 근본안은 설계에 남긴다.

  ①은 원래 결함으로 되돌려 회귀 테스트가 실제로 잡는지 확인했다. ②③④ 에도 회귀 테스트를 붙였다.


- **에어갭 번들에서 빠져 있던 런타임 이미지 5종** (`internal/shared/domain/runtime_images.go` 신규): 폐쇄망 설치에서 GitLab 버킷 부트스트랩·Harbor/Nexus 프로비저닝·Jenkins 빌드·React 앱 빌드가 각각 `ImagePullBackOff` 로 실패하는 상태였다. 설치가 한참 진행된 뒤에야 드러나는 종류다.

  **원인은 사각지대였다.** 에어갭 이미지 목록(`airgap/images/images.txt`)은 `helm template` 렌더 결과에서 자동 생성된다 — 그래서 **차트에 없는 이미지는 목록에 오르지 않는다.** Nullus 는 설치·프로비저닝·파이프라인 과정에서 매니페스트를 Go 코드로 직접 만들어 적용하는데, 그 안의 이미지가 정확히 helm 이 볼 수 없는 자리에 있다. 빠져 있던 것: `minio/mc`(버킷 부트스트랩) · `curlimages/curl`(Harbor·Nexus 프로비저닝) · `node:22-alpine`(생성된 앱 Dockerfile) · `docker:27-cli`/`docker:27-dind`(Jenkins 빌드 파드).

  같은 문제가 과거에 한 번 있었고, 그때는 Jenkins 이미지 하나를 손으로 `INFRA_IMAGES` 에 덧붙이며 주석까지 남겨 뒀다 — *"helm render 로는 잡히지 않는다… 빼면 인터넷 없는 설치에서 Jenkins 가 뜨지 않는다."* **한 건씩 손으로 막는 방식으로는 다음 것을 놓친다.**

  그래서 이미지 상수를 `RuntimeImages()` 한곳으로 모으고, 그 목록이 ① 에어갭 번들과 ② 생성기 스크립트 양쪽에 다 들어 있는지 테스트가 지킨다. **둘 중 하나만 고치면 CI 에서 막힌다.** 실제로 드리프트를 잡는지 이미지를 하나 빼서 확인했고, 다섯 태그가 레지스트리에 실제로 존재하는지도 확인했다.

  **검증했다**(`scripts/verify-airgap-runtime-images.sh`): 6종을 에어갭 경로 그대로 pull → save → `ctr import` 로 kind 노드에 넣고, 노드에 실제로 들어갔는지 containerd 로 확인한 뒤, `mc` 이미지로 **실제 버킷 부트스트랩을 `imagePullPolicy: Never` 로** 돌렸다 — 레지스트리로 나가지 못하는 상태에서 버킷 3개가 만들어졌다. 목록에 이름이 오른 것과 폐쇄망에서 실제로 도는 것은 다른 문제라서다.

  발견 경위: 백업/복구 작업(#241) 중 `mc` 태그 불일치를 부수 발견으로 기록해 뒀던 것을 따라가다 나머지 4종이 함께 드러났다.

- **kind 클러스터 확인이 간헐적으로 실패하던 스크립트 버그** (`scripts/backup-rehearsal-incluster.sh`, `scripts/verify-airgap-runtime-images.sh`): `kind get clusters | grep -qx` 에서 `grep -q` 가 매치 즉시 파이프를 닫으면 `kind` 가 SIGPIPE 로 죽고 `set -o pipefail` 이 그 종료 코드를 전파해, **클러스터가 있는데도 "없다"** 가 됐다. 타이밍에 따라 갈려 간헐적으로 보였다 — 처음 마주쳤을 때 일시적 현상으로 넘겼던 것이 실제 버그였다. 출력을 먼저 받아 두고 검사한다.

- **CI 가 실패를 초록불로 보고하던 것 — E2E 게이트 복원** (`.github/workflows/ci.yml`, `web/playwright.config.ts`, `web/e2e/**`): `e2e` 잡이 `continue-on-error: true` 로 묶여 있어, 78 건이 실패하는 동안에도 CI 는 초록이었고 **어떤 회귀도 PR 을 막지 못했다.** 그 플래그는 "아직 통과가 확인되지 않았으니 막지는 말자" 는 뜻이었는데, 확인하는 일이 뒤따르지 않아 다섯 달 동안 방치됐다.

  실패 78 건의 정체는 두 덩어리였다.

  **58 건 — 시각 회귀 베이스라인이 없다.** 저장소에 있는 스냅샷은 `chromium-darwin` 뿐인데 CI 는 리눅스라, Playwright 가 비교 대상을 못 찾아 전부 실패한다. 화면과는 무관하다. 시각 회귀를 별도 프로젝트(`--project=visual`)로 떼고 기본 프로젝트에서 제외했다 — 로컬 `npm run e2e:visual` 은 그대로 돌고, 게이트에 넣으려면 리눅스 베이스라인을 먼저 만들어야 한다.

  **나머지 — API 가 DB 에 한 번도 붙지 못했다.** 워크플로가 `NULLUS_DATABASE_HOST/PORT` 만 넘기고 이름·계정·비밀번호를 빠뜨려, API 는 `configs/config.yaml` 의 기본값(`nullus`/`nullus`/`nullus_dev`)으로 붙으려 했다. 실제 서비스는 `nullus_test`/`nullus`/`nullus_test` 라 SASL 인증이 거절됐다. API 는 떠 있으니 `sleep 3` 은 통과하고, 데이터를 읽는 테스트만 30 초씩 타임아웃으로 죽었다. 자격증명을 넘기고, 기동 확인을 `/health` 의 **`db` 필드**까지 보도록 바꿨다 — 이 엔드포인트는 DB 가 끊겨도 `status: healthy` 를 돌려주므로 상태만 보면 같은 일이 되풀이된다. 마이그레이션의 `|| true` 도 걷어냈다(실패를 삼키면 그 뒤의 모든 실패가 엉뚱한 곳을 가리킨다).

  **테스트 쪽 낡은 가정도 함께 고쳤다.** ① 세 스펙이 로그인을 직접 짜면서 "로그인 뒤 무조건 `/` 로 간다" 를 주석까지 달아 두었는데, 역할별 랜딩이 `role-landing.ts` 로 단일화되면서 통째로 어긋났다 — 공용 `loginAs()` 로 모았다. ② 템플릿 카드를 `Use Base Template` 문구로 찾고 있었으나 그 버튼은 상세 모달로 옮겨졌고 라벨도 `Use As Base` 가 됐다(`t()` 의 인라인 폴백은 키가 있으면 화면에 뜨지 않는다). 카드 개수도 `4` 로 박혀 있어 템플릿이 9 개로 늘자 화면은 멀쩡한데 테스트만 틀렸다 — 서버 목록과 대조하도록 바꿨다. ③ 비활성 입력에 `isVisible()` 가드를 걸어 두어, 가드를 통과한 뒤 `fill()` 이 활성화를 기다리다 30 초 만에 죽었다(`isEditable()` 로 교정). ④ `Select` 가 네이티브 `<select>` 에서 MUI 로 바뀌어 `select[name=…]` 가 아무것도 잡지 못했다 — 그중 하나는 폴백 분기 덕에 **드롭다운이 사라져도 통과하고 있었다.**

  시드 데이터가 있어야만 성립하는 8 건(클러스터·스택 등록이 필요한 흐름)은 전제조건을 명시해 `skip` 한다. 실패로 두면 잡이 빨간불이라 다른 회귀를 다시 덮기 때문이고, `skip` 은 "통과" 가 아니라 "검사하지 않았다" 로 리포트에 남는다. 클러스터와 무관한 단언까지 함께 묻히지 않도록, 클러스터가 필요한 부분은 별도 테스트로 떼어 냈다.

  결과: 게이트 대상 117 건 중 109 통과 · 0 실패 · 8 skip.

### Security

- **v0.6.0 태그 전 사전 게이트에서 나온 제품 이미지의 수정판 있는 CRITICAL 2건을 0 으로 — 2026-10-29 기준선** (`go.mod`, `web/Dockerfile`): 릴리즈 정책 §9.0-3 대로 태그 전에 `main` CD 의 `scan-images` 리포트를 보니 `nullus-api` 1 · `nullus-web` 1 이 있었다 — 이대로 태그를 밀면 태그 런의 게이트가 차트 · Release · 배포를 멈춘다. `nullus-api`: `github.com/labstack/echo/v4` 4.15.3 → **4.16.1**(CVE-2026-118264, 10-28 공개). `nullus-web`: 런타임 베이스 `nginx:alpine`(Alpine 3.24.3)의 `brotli-libs` 1.2.0-r1 → **1.2.1-r0**(CVE-2026-111497) — 베이스 태그가 아직 수정판을 담지 않아, API 런타임처럼 빌드마다 `apk upgrade --no-cache` 를 돈다. 예외(`.trivyignore.yaml`)로 넘기지 않고 고쳤다. 로컬 Trivy(`--severity CRITICAL --ignore-unfixed`)로 API 바이너리와 web 런타임 모두 0 을 확인했다.
- **제품 이미지의 수정판 있는 CRITICAL 취약점을 0 으로 내렸다 — 릴리즈 스캔 게이트(릴리즈 정책 §7.4)의 2026-10-12 기준선 수정** (`Dockerfile`, `deploy/images/jenkins/Dockerfile`, `go.mod`, `db/migrations/000094`, nullus-plan#77): 게이트를 세운 날의 측정에서 `nullus-api` 에 CRITICAL 11 · HIGH 150, `nullus-jenkins` 에 CRITICAL 13 · HIGH 109 가 있었다 — 이 상태로 태그를 밀면 Release 가 나가지 않는다. **API**: 자체 바이너리의 `github.com/jackc/pgx/v5` 5.8.0 → 5.11.0 · `google.golang.org/grpc` 1.72.2 → 1.84.0(CRITICAL), `labstack/echo/v4` 4.15.3 · `golang.org/x/net` 0.60.0 · `oras-go/v2` 2.6.2 · `containerd` 1.7.33 · `spdystream` 0.5.1(HIGH), 빌더를 `golang:1.26.9-alpine` 으로 고정하고 런타임 `apk upgrade`(libssl·libcrypto). 이미지에 **동봉하는 바이너리**가 CRITICAL 의 대부분이었다 — `helm` v3.16.4 → v3.22.0(3 계열 최신, 4 는 CLI 가 바뀐다) · `kubectl` v1.30.0 → v1.34.12(kind·검증 클러스터 1.35 와 ±1) · `migrate` v4.18.1 → v4.20.1. 결과 CRITICAL 0 · HIGH 25(전부 동봉 바이너리의 상류 빌드 — 표준 라이브러리·x/net 등, 다음 상류 릴리즈에서 따라온다). **Jenkins**: 베이스 `2.568.2` → `2.568.3-jdk21`(같은 LTS 줄), 빌드마다 `apt-get upgrade`(Debian perl deb13u1 — 베이스 태그에 수정판이 없었다), 베이스가 넣는 `git-lfs` 3.7.1(Go 1.25.3) 을 상류 3.8.0 으로 교체. 결과 CRITICAL 0 · HIGH 13. Jenkins 태그는 코드 상수(`jenkinsImageTag` · `JenkinsAppVersion`) · 에어갭 이미지 목록 · 빌드 스크립트 · 화면 기본값과 묶여 있어 함께 올렸고, 시드된 템플릿·호환성 행의 `app_version` 은 과거 마이그레이션을 고치지 않고 **000094** 가 2.568.3 으로 옮긴다(down 은 되돌린다). 네 변경 모두 로컬에서 이미지를 빌드해 Trivy(v0.75)로 확인했다. 의존성 상향 뒤 단위·통합 테스트 전부 통과.

## [0.5.0] - 2026-08-31

### Added

- **OIDC 토큰 획득·갱신과 서버 버전 스큐 검사 — 공유 기반 완결** (`pkg/nullusclient/{oidc,session,version}.go` 신규): CLI+MCP 구현 백로그의 S-3·S-4, Phase 1의 마지막 두 조각이다. Authorization Code + PKCE 플로우와 만료/refresh 처리를 라이브러리로 제공한다 — 명령 표면(브라우저 열기·콜백 리슨)은 트랙 A(A-3) 몫이라 여기에는 없다. refresh 재료는 `~/.nullus/session`(0600)에 남기고 토큰 파일(S-2)과 동기로 기록한다. refresh 가 `invalid_grant` 로 거부되면 `ErrLoginRequired` 를 돌려 재로그인을 유도하고, 서버가 refresh token 을 회전하지 않으면 기존 것을 유지한다 — 회전은 서버 재량이라서다. `EnsureFreshToken` 의 우선순위는 env → 세션(만료 임박 시 갱신) → 정적 토큰 → 빈 값 — CI 는 env 만으로 돌고, dev 모드(`auth.mode=session`)는 토큰 없이 통과한다. 버전 스큐는 `/health` 의 version 을 semver 로 비교해 Compatible 여부만 판정한다 — 경고(stderr)·중단(exit 5) 결정은 호출측(CLI/MCP) 몫이다(Automation 계약 §1). `x/oauth2` 와 `blang/semver/v4` 는 direct 의존으로 승격했다.

- **통합 `nullus` CLI 첫 조회 명령** (`cmd/nullus/main.go` 신규, `internal/cli/{root,stack}.go` 신규): `nullus stack ls` 가 동작한다 — 사람용 표와 `-o json`, 그리고 exit code 규약(인증 실패 3, 대상 없음 4, 서버·연결 오류 5, 설정 부재 2). 출력 스키마는 CLI 가 소유한다 — 서버 응답을 그대로 통과시키면 서버 필드 변경이 곧 스크립트 파손이라서다. cobra 는 이번에 direct 의존으로 승격했다.

- **`pkg/nullusclient` — CLI·MCP 공유 기반** (`pkg/nullusclient/{config,client,errors}.go` 신규): 통합 `nullus` CLI(트랙 A)와 MCP 서버(트랙 B)가 함께 쓸 유일한 공유층이다 — API 클라이언트와 설정·토큰 해석(CLI+MCP 구현 백로그 S-1·S-2). 설정 우선순위는 플래그 > `NULLUS_*` env > `~/.nullus/` 파일이라 CI 는 파일 없이 env 만으로 돈다. 토큰 파일은 0600 으로만 쓰고, group/other 가 읽을 수 있으면 **읽기를 거부한다** — 자동으로 고쳐 주지 않는 이유는 이미 노출된 뒤일 수 있어서다(회전 판단은 사용자 몫). API 오류는 `Kind` 하나로 분류되고 그 값이 automation 계약의 exit code(2~5)와 같다 — CLI 는 그대로 종료 코드로 쓰고 재시도는 하지 않는다(재시도 여부는 호출한 자동화가 정한다).

- **파이프라인 삭제가 CI job 과 Nexus 이미지까지 걷어낸다** (`internal/cicd/adapter/nexus/` 신규, `internal/cicd/usecase/delete_pipeline.go`): 두 가지가 더 남고 있었다.

  **하나 — Jenkins job.** `DeleteJob` 은 포트에도 있고 Jenkins 클라이언트도 구현했는데 **아무도 부르지 않았다.** 파이프라인을 지워도 job 이 남아, 없어진 리포를 계속 스캔하며 실패한다. 이제 플래그 없이도 지운다 — job 은 이 파이프라인 몫으로 플랫폼이 만든 것이고, 파이프라인이 사라진 뒤에는 쓸모가 없다.

  지우지 못해도 삭제를 멈추지 않는다. CI 서버가 잠깐 응답하지 않는다고 파이프라인을 못 지우게 되면, 클러스터 리소스는 이미 지워진 뒤라 되돌리기 어려운 상태에 갇힌다. 대신 지우지 못했다는 사실을 경고로 남긴다. GitLab CI·GitHub Actions 는 파이프라인 정의를 리포에서 읽으므로 지울 job 이 없고, 그 구성에서는 조용하다.

  **둘 — Nexus 이미지.** Harbor 와 달리 "저장소를 통째로 지운다" 는 단일 API 가 없어, 이름으로 컴포넌트를 찾아 하나씩 지운다(태그마다 컴포넌트가 하나씩 생긴다). 검색 결과가 쪽으로 나뉘므로 `continuationToken` 을 따라간다 — 첫 쪽만 지우면 나머지 태그가 조용히 남는다. 하나가 실패해도 나머지를 시도한 뒤 실패 사실을 올린다. 첫 실패에서 멈추면 절반만 지워진 채 성공도 실패도 아닌 상태가 된다.

  이름을 가려내지 못하면 지우지 않는다 — 빈 이름으로 검색하면 저장소의 모든 컴포넌트가 걸려 남의 이미지까지 지운다.

- **파이프라인을 지우면 이미지와 배포된 애플리케이션도 함께 지워진다** (`internal/cicd/adapter/harbor/` 신규, `internal/cicd/usecase/delete_pipeline.go`): 두 가지가 남고 있었다.

  **하나 — Harbor 이미지 저장소.** `ImageRepositoryDeleter` 구현체가 GHCR 하나뿐이라, Harbor 를 쓰는 스택에서는 "이 레지스트리는 삭제를 지원하지 않습니다" 만 나왔다. 플랫폼이 프로젝트를 만들고 이미지를 밀어 넣으면서 정리는 못 하니, 파이프라인을 지워도 이미지가 계속 쌓였다. 이제 Harbor 구현체가 프로젝트 안의 저장소를 지운다 — 자격증명은 [#210] 이 만든 `registrycreds` 로 스택 시크릿에서 푼다.

  **둘 — CD 도구가 배포한 애플리케이션.** 삭제 코드는 있었는데 **네임스페이스가 틀렸다.** 애플리케이션은 CD 도구가 사는 네임스페이스에 있는데 배포 대상 네임스페이스(앱이 서는 곳)를 넘겼고, 구현체는 "이미 없음" 을 성공으로 보므로 **조용히 남았다.** 파이프라인을 "클러스터 리소스까지" 지워도 Argo CD 에는 애플리케이션이 그대로였다.

  **도구 이름을 계약에서 걷어냈다.** `ArgoApplicationDeleter` → `CDApplicationDeleter`, `SCMBundle.ArgoNamespace` → `CDNamespace`. 삭제기는 이제 번들이 공급한다 — `CIJobs`·`Images`·`CITrigger` 와 같은 자리다. 어느 도구를 쓰는지는 스택을 아는 쪽이 정하고, 다른 CD 도구를 들이면 그 구현체를 팩토리에서 갈아 끼우면 된다. 레지스트리도 같은 모양이다: 포트는 하나, 구현체는 도구마다.

  지원하지 않는 도구에서는 `nil` 이고, 호출부는 그 사실을 밝히고 넘어간다 — 조용히 성공으로 처리하면 사용자는 지워진 줄 안다.

- **프론트엔드 템플릿이 실제로 도는 React 앱을 만든다** (`internal/cicd/adapter/scaffold/react_app.go` 신규): 화면에서 앱 타입을 "web" 으로 골라도 리포에는 nginx 기본 페이지를 담은 Dockerfile 하나만 들어갔다. 배포는 성공하는데 열어 보면 "Welcome to nginx" 가 뜨고, 개발자는 그제서야 그 안에 앱이 없다는 것을 알게 된다.

  이제 `package.json`·`tsconfig.json`·`vite.config.ts`·`index.html`·`src/main.tsx`·`src/App.tsx`·`.dockerignore` 를 함께 커밋한다. 버전은 플랫폼 자신이 쓰는 조합에 맞춘다(React `^19.2.4`, Vite `^8`, TypeScript `~5.9`) — 함께 도는 것이 이미 검증됐고 팀이 아는 스택과 어긋나지 않는다. "최신" 을 따로 추적하면 서로 맞지 않는 조합을 사용자에게 떠넘기게 된다.

  Dockerfile 은 빌드와 서빙을 나눈 2단계다. node 이미지를 그대로 배포하면 개발 서버가 프로덕션에 뜨고 이미지도 수백 MB 가 된다. nginx 설정에는 `try_files` 를 넣는다 — SPA 는 새로고침하면 서버가 그 경로를 찾으므로, index.html 로 되돌리지 않으면 첫 화면 말고는 전부 404 가 된다. 포트도 배포 매니페스트가 가리키는 값으로 맞춘다(기본 80 으로 두면 Service 의 targetPort 와 어긋나 endpoints 가 비고, 원인이 멀리 떨어진 503 이 된다).

  앱 타입이 파이프라인 생성 → 저장소 프로비저닝 → 스캐폴딩까지 이어지게 배선했다. 웹이 아닌 앱은 예전 그대로다 — 백엔드 리포에 React 소스를 넣지 않는다.

- **CI/CD 목록이 배포된 앱의 접속 주소를 보여준다** (`internal/cicd/domain/app_access_url.go` 신규, `internal/cicd/adapter/handler/pipeline_handler.go`, `web/src/features/cicd/pages/cicd-list-page.tsx`): 앱은 이미 `<앱이름>.<스택 도메인>` 으로 열리고 있었다 — 스캐폴딩이 만드는 HTTPRoute 의 hostname 이 그 형태다. 그런데 그 주소를 어디에서도 보여 주지 않아, 사용자가 규칙을 알고 직접 조합해야 했다.

  이제 목록에 `접속 주소` 열이 서고 상세 패널에도 링크가 뜬다. 파이프라인을 만든 직후 응답에도 실어, 목록으로 돌아가 다시 찾게 하지 않는다.

  주소는 **저장하지 않는다.** 스택의 접근 도메인에서 나오므로, 도메인이 바뀌면 저장된 값은 그 순간 거짓이 된다. 응답을 만들 때 계산한다. 계산 규칙은 `domain.AppAccessURL` 한 곳에 둔다 — 화면이 따로 조합하면 스캐폴딩의 hostname 규칙이 바뀔 때 화면만 거짓말을 한다.

  스택에 접근 도메인이 없으면 빈 값이고 링크를 그리지 않는다. 그때 앱은 클러스터 안에서만 닿는데, 없는 주소를 지어내면 사용자는 열리지 않는 링크를 계속 누른다.

  조회는 스택마다 한 번만 한다. 같은 스택의 파이프라인이 여럿인 것이 보통이라, 파이프라인 수만큼 조회하면 목록 한 번에 같은 질의가 수십 번 나간다.

- **파이프라인을 만든 사람이 자기 저장소를 볼 수 있다** (`internal/cicd/adapter/gitea/org_members.go` 신규, `internal/cicd/usecase/provision_pipeline_repository.go`): SSO 로 Gitea 에 들어가면 화면이 텅 비어 보였다. 저장소가 없어서가 아니라 **보이지 않아서**다.

  플랫폼이 만드는 조직은 `visibility: private` 이고 저장소도 기본 private 이며, 둘 다 소유자는 자동화 계정(`gitea_admin`)이다. 그런데 사람을 그 조직에 넣는 코드가 없었다 — OIDC 로 들어온 계정은 멤버가 아니므로 Explore 에도 뜨지 않는다. 정작 그 저장소에 앱 소스를 밀어야 할 사람이 보지도 못하는 구조였다.

  이제 파이프라인을 만들면 만든 사람을 조직의 write 팀(`developers`)에 넣는다. Owners 가 아니다 — 저장소를 보고 밀 수 있으면 충분하고, 조직 소유권까지 주면 되돌리기 어려운 권한이 조용히 퍼진다. 팀이 없으면 만든다(새 조직에는 Owners 밖에 없다).

  이메일은 **인증 컨텍스트에서 읽는다**. 요청 본문으로 받으면 남의 계정을 조직에 넣을 수 있다. 검색 결과 중 이메일이 정확히 일치하는 것만 쓴다 — 엉뚱한 사람을 조직에 넣는 것이 못 넣는 것보다 나쁘다.

  아직 한 번도 로그인하지 않았으면 Gitea 계정 자체가 없다. 그것은 실패가 아니라 "아직" 이므로 프로비저닝을 멈추지 않고, 무엇을 하면 되는지 경고로 남긴다.

- **설치 로그가 재시작을 견딘다** (`db/migrations/000074_stack_deploy_logs.up.sql` 신규, `internal/stack/adapter/log/persistent_streamer.go` 신규, `internal/stack/adapter/repository/postgres_deploy_log.go` 신규): 지금까지 설치 로그는 API 프로세스 메모리에만 있었다. 파드가 재시작되면 통째로 사라져, 무엇이 왜 멈췄는지 사후에 알 방법이 없었다 — 설치는 20~30분짜리라 그 사이 재시작이 겹칠 확률이 낮지 않다.

  이제 같은 항목을 DB 에도 남긴다. 실시간 팬아웃은 그대로 메모리가 맡고, 재접속했을 때 메모리 이력이 비어 있으면 — 즉 재시작 뒤에만 — 저장소에서 읽어 재생한다. 이 프로세스가 그 배포를 스트리밍했으면 메모리가 진실이다. 겹쳐 읽으면 같은 줄이 두 번 보인다.

  저장 실패는 스트리밍을 막지 않는다. 로그를 남기지 못하는 것이 설치를 멈출 이유는 아니다 — 실패 사실만 서버 로그에 남기고 설치는 계속된다. 저장소 호출에는 3초 상한을 둔다. 곁가지가 본체를 멈추면 안 된다.

  `ClearHistory` 가 실제로 동작하게 됐다. 메모리 스트리머에 그 메서드가 없어 호출부의 타입 단언이 늘 실패했고, 그래서 새 실행이 이전 실행의 로그 위에 겹쳐 쌓였다. 이제 메모리와 저장소 양쪽을 지운다.

- **배포 진행 막대가 차오르고, 끝나면 로켓이 날아간다** (`web/src/features/stack/utils/deploy-progress.ts` 신규, `web/src/features/stack/components/deploy-progress-bar.tsx` 신규, `web/src/index.css`): 배포 화면의 진행 막대가 멈춰 있는 것처럼 보였다. 애니메이션이 아니라 **데이터**가 문제였다 — 서버 진행률은 단계가 바뀔 때만 뛴다(5 → 15 → 90 → 96 → 100). 설치는 15 와 90 사이에서 대부분의 시간을 보내므로, 잘 돌고 있는 배포가 몇 분 동안 한 픽셀도 움직이지 않았다.

  그래서 표시용 값을 따로 둔다. 실제 값이 앞서면 그쪽으로 빠르게 따라붙고, 값이 멈춰 있는 동안에는 다음 이정표를 향해 천천히 차오른다. **다만 이정표에는 닿지 않는다** — 닿으면 아직 시작하지도 않은 단계를 끝난 것처럼 보여 주는 거짓말이 된다. 되감기지 않고, 실패하면 그 자리에 멈춘다. 이정표는 화면의 단계 정의에서 끌어온다(따로 적으면 단계를 늘렸을 때 막대만 거짓말을 한다).

  막대도 1% 짜리 칸 100 개를 색만 바꿔 칠하던 것에서 한 덩어리가 부드럽게 늘어나는 형태로 바꿨고, 채워진 면 위로 빛이 한 번씩 지나가 잠깐 멈춰도 살아 있어 보인다.

  **로켓은 막대 앞머리를 타고 간다.** 배포가 끝나면 오른쪽 위로 회전하며 사라진다 — 100% 에서 그냥 멈추는 것보다 끝났다는 것이 한눈에 읽힌다. 동체는 막대와 같은 그라디언트라 막대에서 뽑혀 나온 것처럼 보이고, 불꽃은 바깥에서 안으로 갈수록 뜨거워지는 3겹(빨강 → 주황 → 흰 심지)이다. 실패하면 불꽃이 꺼지고 회색으로 멈춘다.

  불꽃에 `--color-error` 를 쓰지 않았다. 그 빨강은 이 화면에서 "실패" 를 뜻하고 실패한 배포의 막대가 바로 그 색이다 — 잘 가고 있는 로켓의 불꽃이 같은 빨강이면 오류처럼 읽힌다. 금속 하이라이트·엔진 링에도 `--color-surface-card` 대신 흰빛을 쓴다. 그 토큰은 다크 테마에서 near-black 이라 하이라이트가 아니라 **검은 이음매**로 보였다.

  접근성도 함께 챙겼다 — 옛 막대에는 `role="progressbar"` 가 없어 스크린리더가 진행률을 읽지 못했다. `prefers-reduced-motion` 에서는 불꽃·빛·비행을 모두 끈다.

- **스택 도구가 밖에서 열린다** (`internal/stack/adapter/helm/gateway-bridge.go` 신규): 운영에서 `gitlab.nullus.io` 같은 스택 도구 주소가 404 로 끝났다. Zadara 에는 LoadBalancer 연동이 없어 Gateway 의 Service 가 외부 IP 를 영원히 받지 못하고, 밖에서 유일하게 열린 ingress-nginx 에는 그 호스트 규칙이 없었다. `*.nullus.io` DNS 는 이미 같은 공인 IP 로 잡혀 있어 **요청은 도착하는데 받아 줄 규칙이 없었다.**

  설치가 게이트웨이를 세운 뒤 **브리지 Ingress 를 스택 네임스페이스에 함께 만든다.** 와일드카드 호스트를 받아 그 스택의 Envoy 데이터플레인으로 넘기고, 원래 Host 는 `upstream-vhost` 로 보존한다 — 게이트웨이의 HTTPRoute 가 호스트로 도구를 갈라내기 때문이다. Envoy Gateway 가 만드는 Service 이름에는 해시가 붙어 미리 적을 수 없으므로, 실제로 생긴 것을 조회해 쓴다.

  **게이트웨이·Envoy·라우트·인증서·브리지가 모두 스택 네임스페이스 한자리에 모인다.** Ingress 의 백엔드는 같은 네임스페이스여야 하는데 그 제약이 저절로 풀리고, 스택을 지우면 배선도 함께 사라진다. TLS 는 ingress-nginx 의 기본 인증서가 처리하므로 스택마다 시크릿을 복사할 필요가 없다.

  접속 도메인이 `.internal` 이면 만들지 않는다 — 로컬(kind)에는 ingress 컨트롤러가 없고 포트포워드로 게이트웨이에 직접 붙는다. 브리지를 걸지 못해도 설치는 멈추지 않는다. 클러스터 안에서는 스택이 정상 동작하고, 그 배선은 나중에 손으로도 걸 수 있다.

- **모니터링 대시보드가 스택 컴포넌트 주소를 미리 채운다** (`internal/stack/domain/tool_access_url.go` 신규, `internal/stack/adapter/handler/monitoring_handler.go`, `web/src/features/observability/components/monitoring-connect-panel.tsx`): "Connect Stack Components" 는 `Tools detected in <스택>` 이라고 써 놓고 실제로는 아무것도 감지하지 않았다. 도구 6개와 그 상태·버전이 화면에 상수로 박혀 있어, 깔리지도 않은 Kibana 가 running 으로 뜨고 Grafana 는 무슨 스택을 골라도 warning 이었다. 주소도 설치할 때 이미 받아 둔 접속 도메인을 두고 사용자에게 다시 받아 적게 했다.

  목록은 이제 스택 모니터링 응답에서 온다 — 무엇이 설치되는지는 `domain.InstalledToolWorkloads` 한 곳이 정하므로 스택 상세 화면과 같은 답을 본다. 상태·버전도 실제 값이고, 주소는 서버가 접속 도메인에서 만들어 준 값으로 미리 채운 뒤 고쳐 쓸 수 있다 — 게이트웨이 앞에 다른 주소를 두는 설치가 있으므로 미리 채운 값은 출발점이지 강제가 아니다.

  **주소 규칙을 한 곳으로 모았다.** 같은 질문("Grafana 는 어디로 들어가는가")에 화면마다 다르게 답하고 있었다 — 스택 상세는 `http://grafana.<도메인>`, 임베드 탭은 스킴 없는 값에 `https` 를 덧붙이고, 설치 경로(`toolURLScheme()`)는 SSO 여부로 갈랐다. 접속 도메인은 게이트웨이 TLS 리스너 뒤에 서므로 `domain.ToolAccessURL` 에서 **https 로 고정**하고, 서버가 `oss_statuses[].url` 로 확정해 내려준다. 화면의 `toolLaunchURL` 은 서버가 아직 답하지 못할 때의 대비책으로만 남는다. 설치 목록에 오르는 OSS 가 전부 주소를 갖는지는 테스트로 고정했다 — `InstalledToolWorkloads` 에 도구를 추가하면서 호스트 규칙을 빠뜨리면 화면에는 뜨는데 주소만 빈 항목이 생긴다.

  **기본 동작은 새 창으로 여는 것이다.** Grafana·Argo CD·Harbor 처럼 대부분의 OSS 는 `X-Frame-Options` 로 iframe 을 막아서, 주소를 누가 넣든 임베드 탭은 빈 화면이 된다. 그래서 임베드는 체크한 도구만 탭으로 만든다. 임베드가 실제로 되게 하려면 차트에 `allow_embedding` 을 켜야 하고, 그건 아직 없다.
- **로그인 화면 파비콘을 Nullus 마크로** (`.../login/resources/img/favicon.ico` 신규, `scripts/make-favicon.mjs` 신규, ConfigMap 템플릿·`values.yaml`): 탭에 키클록 로고가 떴다. 부모 테마(keycloak.v2)의 템플릿이 `<link rel="icon" href="${resourcesPath}/img/favicon.ico">` 를 박아 넣는데, 우리 테마에 그 파일이 없어 Keycloak 이 부모 테마의 것으로 폴백하기 때문이다. 템플릿은 복사하지 않는 방침이라, 링크가 가리키는 그 자리에 파일을 두는 것이 유일하게 자바스크립트 없이 듣는 방법이다.

  `knot.svg` 를 16·32·48px PNG 로 구워 ICO 한 장에 담는다(`node scripts/make-favicon.mjs`). 결과물은 커밋한다 — 아이콘 하나 때문에 브라우저를 CI 의 필수 의존성으로 만들 이유가 없다.

  **두 가지가 걸림돌이었고 둘 다 배선으로 풀었다.** (1) `.ico` 는 바이너리라 ConfigMap 의 `data`(문자열)로는 못 싣는다 → `binaryData` 로 base64 로 싣는다. (2) ConfigMap 키에는 `/` 를 못 넣어 `img/` 를 만들려면 볼륨을 중첩 마운트해야 한다 → `projected` 볼륨으로 두 ConfigMap 을 합치고 `items[].path` 에 `img/favicon.ico` 를 준다. 마운트 지점은 그대로 하나다.

  **테스트도 그 자리까지 따라가게 고쳤다.** 종전에는 마운트가 있는지만 봤는데, 그러면 하위 폴더의 파일이 한 단 위에 평평하게 떨어져도 통과한다. 이제 마운트 → 볼륨 → ConfigMap 키/`items[].path` 를 따라가 파드 안에 실제로 생길 경로를 만들어 대조한다. `items` 를 빼거나, ConfigMap 을 볼륨에서 빼거나, `.ico` 를 문자열로 실으면 각각 실패한다(셋 다 확인).

- **로그인 테마를 Keycloak 이 보지 않는 자리에 얹고 있던 것** (`deploy/helm/nullus/values.yaml`, `deploy/helm/keycloak_theme_test.go`): realm 에 `loginTheme=nullus` 를 걸어도 화면은 기본 테마 그대로였다. 차트는 테마를 `/opt/keycloak/themes/` 에 마운트하는데, 차트가 띄우는 이미지는 `bitnamilegacy/keycloak` 이라 테마를 `/opt/bitnami/keycloak/themes/` 에서 찾는다. 파일은 컨테이너 안에 있는데 Keycloak 이 보지 않는 자리였고, 못 찾은 테마는 오류 없이 기본 화면으로 되돌아간다.

  로컬에서 멀쩡했던 건 `docker-compose.dev.yaml` 이 공식 `quay.io/keycloak` 이미지를 쓰기 때문이다 — 그쪽은 `/opt/keycloak` 이 맞다. 두 환경이 서로 다른 이미지 계열을 쓰는 줄 모르고 로컬 경로를 차트에 그대로 옮겼다.

  **테스트가 이걸 놓친 이유도 같이 고쳤다.** `keycloak_theme_test.go` 는 컨테이너 경로를 상수로 박아 두고 있었다. 그러면 ConfigMap 과 마운트가 *서로만* 맞으면 초록불이 나고, 정작 실제 이미지와 어긋난 것은 잡지 못한다. 이제 `keycloak.image.repository` 에서 경로를 끌어낸다 — 경로를 되돌리거나 이미지 계열만 바꿔도 실패한다(양쪽 다 확인).

- **로그인 테마가 배포에 따라 붙는다** (`.github/workflows/cd.yml`, `deploy/csp/zadara/setup-keycloak-realm.sh` 에 `theme` 하위 명령, `scripts/setup-keycloak.sh` 의 `KEYCLOAK_SSL_REQUIRED`): 차트를 배포해도 `https://auth.nullus.io` 는 기본 Keycloak 화면 그대로였다. 차트는 테마 **파일**을 ConfigMap 으로 실어 줄 뿐이고, "그 테마를 쓰라" 고 realm 에 적는 것은 별개인데 그건 사람이 `setup-keycloak-realm.sh` 를 손으로 돌릴 때만 일어났기 때문이다. 실제로 서빙되는 페이지가 `login/keycloak.v2` 를 참조하는 것으로 확인했다.

  `helm upgrade` 뒤에 realm 의 `loginTheme` 과 언어를 거는 단계를 CD 에 넣었다. setup 전체를 돌리면 클라이언트·사용자까지 건드리므로 그 부분만 `theme` 하위 명령으로 떼어 냈다 — 여러 번 돌려도 결과가 같다. realm 은 차트가 만들지 않으므로 아직 없으면 건너뛰고, Keycloak 파드가 없는 구성(외부 Keycloak)에서도 배포를 세우지 않는다.

  **덤으로 평문 허용 되돌림을 막았다.** `setup-keycloak.sh` 는 realm 을 `sslRequired=none` 으로 PUT 한다 — 로컬 dev 전제다. 그런데 zadara 스크립트가 이걸 그대로 호출하고 있어서, 배포 realm 을 손볼 때마다 평문 허용으로 되돌아가고 있었다. `KEYCLOAK_SSL_REQUIRED` 로 밖에서 정하게 하고 배포 경로는 `external` 을 넘긴다.

- **Keycloak 로그인 화면을 제품 화면으로 바꾼다** (`deploy/helm/nullus/files/keycloak-theme/` 신규, `scripts/emit-keycloak-theme-art.py` 신규, `keycloak-theme-configmap.yaml` 신규): 기본 Keycloak 로그인 화면은 이 제품이 무엇인지 한 글자도 말해 주지 않는다. 왼쪽에 파이프라인을 그림으로 설명하고 오른쪽에 로그인 폼을 두는 두 단 화면으로 바꿨다 — 검증된 OSS 를 컨베이어에 실어 Nullus 게이트로 넣으면 반대편으로 CI/CD 스택이 나오고 그 위에 애플리케이션이 얹힌다.

  **그림은 손으로 그리지 않고 생성기가 뽑는다.** 아이소메트릭은 좌표 하나가 어긋나면 조각들이 서로 떠 버리는데, SVG 를 손으로 고치면 CSS 가 얹는 움직이는 조각의 좌표와 조용히 어긋난다. 그래서 `emit-keycloak-theme-art.py` 가 정지 그림(SVG)과 조각 자리·안무(CSS 변수·keyframes)를 **같은 계산에서** 함께 뽑는다. 장면을 옮기면 조각이 따라온다.

  생성기는 눈으로 봐야만 알 수 있는 것들을 불변식으로 들고 있다 — 집게 가로대가 컨테이너 뚜껑을 가로지르지 않는지, 집게발이 옆변 한가운데에 붙는지, 표시등이 화물이 지나는 길·모니터와 화면에서 겹치지 않는지. 겹침은 경계상자가 아니라 **실루엣(볼록 육각형) + 분리축 정리**로 잰다 — 경계상자로 재면 아이소메트릭 상자의 빈 모서리까지 겹친 것으로 쳐서 벨트 옆에는 놓을 자리가 없다고 나온다.

  **움직이는 것은 전부 DOM 요소다.** WebKit 은 CSS 배경 이미지 속 SVG 애니메이션을 정지 프레임으로 렌더해서, SVG 안에 넣으면 사파리에서만 멈춘 채로 보인다.

  테마 파일은 ConfigMap 세 개로 나눠 실어 Keycloak 에 마운트한다(root/resources/messages). `deploy/helm/keycloak_theme_test.go` 가 `helm template` 결과를 뜯어 **파일이 하나도 빠지지 않고 Keycloak 이 찾는 자리에 그대로 도착하는지**, 볼륨이 실재하는 ConfigMap 을 가리키는지, 그림이 최신인지(생성기를 다시 돌려 대조) 검사한다.

  realm 기본 언어를 `en` 으로 바꿨다(`KEYCLOAK_DEFAULT_LOCALE` 로 덮어쓸 수 있다). 한국어·영어 두 벌을 다 싣는다.

- **HTTP 를 HTTPS 로 강제한다** (`deploy/csp/zadara/setup-tls.sh`, `default-cert` → `ingress-https` 로 이름 변경): 기본 인증서를 걸면 새 호스트도 인증서를 받지만, **평문 HTTP 가 그대로 200 을 반환**한다. tls 섹션 없는 Ingress 를 실제로 만들어 확인했다 — `https://` 는 200 에 `*.nullus.io`, `http://` 는 200 에 리다이렉트 없음.

  ingress-nginx 의 `ssl-redirect` 는 **그 Ingress 에 tls 항목이 있을 때만** 켜지기 때문이다. 기존 호스트(`nullus.io`·`auth`)는 tls 항목이 있어 308 이 나가고 있어서, 새 호스트에서만 조용히 빠진다.

  평문으로 열리면 **SSO 로그인이 깨진다.** OIDC PKCE 가 쓰는 `crypto.subtle` 은 secure context 에서만 노출되고, 이건 이 저장소가 `setup-tls.sh` 머리말에 이미 적어 둔 이유다. 인증서를 붙여 놓고 이 구멍을 남기면 "HTTPS 로 들어가면 되는데 왜 안 되지" 가 된다.

  ConfigMap 에 `force-ssl-redirect` 를 넣어 전역으로 건다. Ingress 마다 어노테이션을 붙여도 되지만 그건 도구를 늘릴 때마다 손대는 일이라, 기본 인증서를 쓰는 이유와 정면으로 어긋난다. ACME HTTP-01 은 영향받지 않는다 — Let's Encrypt 는 검증 시 http→https 리다이렉트를 따라가고 리다이렉트 대상의 인증서는 검사하지 않는다.

  하는 일이 인증서 하나가 아니게 되어 `default-cert` 를 `ingress-https` 로 바꿨다. 이전 이름도 같은 동작으로 남겨 둔다.

- **환경별 값을 저장소에서 걷어낸다** (`deploy/csp/zadara/env.example` 신규, `expose-apiserver.sh` · `expose-web.sh` · `kubeconfig.sh` · `tunnel.sh` · `setup-tls.sh`): bastion 주소가 네 스크립트에 기본값으로 박혀 있었다(`BASTION="${BASTION:-ubuntu@<공인IP>}"`). 이건 저장소가 아니라 환경에 속하는 값이다 — 오픈소스로 받은 사람이 우리 인프라 주소가 들어간 스크립트를 받게 되고, 다른 환경에 올릴 때마다 코드를 고쳐야 한다.

  `deploy/csp/zadara/.env`(gitignore, `.env` 패턴이 이미 있었다)에서 읽고, 없으면 환경변수로 받는다. **기본값은 두지 않는다** — 특정 환경의 주소를 코드에 박으면 다른 환경에서 조용히 엉뚱한 곳에 붙는다. 틀린 기본값보다 멈추는 편이 낫고, 멈출 때 무엇을 어떻게 채우는지 함께 출력한다.

  `.env` 의 값은 `"${VAR:-...}"` 형태로 쓴다. 스크립트가 이 파일을 `source` 하므로 평범하게 `VAR=...` 로 쓰면 **명령줄에서 준 환경변수를 조용히 덮어쓴다.** 다른 환경에 한 번만 붙는 경우가 실제로 있어서 이 우선순위가 필요하다. `env.example` 에 그 이유를 적어 두었다.

  `BASTION` 하나만 옮기면 품이 아까워 `DNS01_ZONE` · `ACCESS_DOMAIN` 도 같은 파일에 모았다. 다만 **비밀은 여기 두지 않는다** — API 키·비밀번호는 쿠버네티스 시크릿이고, 여기 있는 값(공인 IP)은 DNS 로 이미 공개된 것이다. 그래서 이 변경이 얻는 것은 기밀 유지가 아니라 이식성과 저장소 위생이다. git 히스토리에는 그대로 남아 있고, 공개 저장소 히스토리 재작성은 비용 대비 얻는 게 없어 하지 않았다.

- **와일드카드 인증서를 실제 서비스에 연결한다** (`deploy/csp/zadara/values-zadara.yaml`, `deploy/csp/zadara/setup-tls.sh`): 인증서는 발급됐지만 어느 Ingress에도 붙지 않아 브라우저에는 여전히 자체서명이 나가고 있었다. 연결하면서 세 가지가 드러났다.

  **`cert-manager.io/cluster-issuer` 어노테이션을 빼야 한다.** 두면 ingress-shim 이 tls 항목마다 Certificate 를 자동 생성하는데, `nullus-wildcard-tls` 는 `setup-tls.sh` 가 만든 Certificate 가 이미 소유한다. 소유자가 둘이 되면 같은 시크릿을 서로 덮어쓰며 재발급을 반복하고 **Let's Encrypt 주 50 건을 태운다.** 조용히 벌어져 한참 뒤에나 드러나는 종류다. 실제로 기존 인증서 3 장이 전부 `owner=Ingress` 로 shim 소유였다.

  **Ingress 는 하나가 아니다.** 플랫폼(`nullus`)과 Keycloak(`nullus-keycloak`)이 별개 리소스라 한쪽만 고치면 `auth.nullus.io` 만 옛 인증서로 남는다. Bitnami keycloak 차트는 `extraTls` 만 있어도 `tls:` 블록을 렌더하므로(`templates/ingress.yaml:50`), `tls:false` + `extraTls` 로 와일드카드를 직접 지정한다.

  **`www` 는 규칙 대신 리다이렉트로 바꾼다.** 같은 내용을 두 호스트에 서비스하면 중복 콘텐츠가 되고 OIDC redirect_uri 도 호스트마다 등록해야 한다. 그렇다고 규칙만 지우면 `www` 를 친 사람이 404 를 본다. `from-to-www-redirect` 로 apex 에 301 보낸다. `tls` 에는 남긴다 — 리다이렉트도 HTTPS 로 받아야 하고, 인증서가 없으면 브라우저가 301 을 보기 전에 경고부터 띄운다.

  전환이 끝나 `<IP>.nip.io` 호스트도 함께 걷어냈다. 원래 주석이 "도메인 전환 중 끊기지 않도록 남겨 둔다, 안정화되면 지워도 된다" 고 적어 둔 것이고, 공인 IP 가 저장소에서 하나 줄어든다.

- **`setup-tls.sh default-cert` — ingress-nginx 기본 인증서** (`deploy/csp/zadara/setup-tls.sh`): Ingress 의 `tls` 항목은 거기 적힌 호스트만 덮는다. 스택이 깔리며 생기는 `argocd` `grafana` `harbor` 등 열둘은 그 목록에 없어, 연결을 마쳐도 여전히 컨트롤러 자체서명(`CN=Kubernetes Ingress Controller Fake Certificate`)이 나갔다.

  `--default-ssl-certificate` 는 tls 항목이 없는 **모든** 호스트에 폴백 인증서를 씌운다. 도구를 하나 늘릴 때마다 values 를 고치는 일이 사라진다 — 라우트만 생기면 인증서는 이미 붙어 있다. 실제로 지정 후 열 개 호스트 전부가 `-k` 없이 curl 을 통과했다.

  시크릿이 없는 채로 지정하면 컨트롤러가 그것을 찾다 실패하고 **그동안 모든 호스트가 자체서명으로 떨어지므로**, 존재를 먼저 확인하고 없으면 멈춘다. `ingress-nginx` 는 이 저장소가 관리하지 않는 릴리스라 `--reuse-values` 로 인자 하나만 더한다 — 스크립트가 남의 릴리스를 건드리는 유일한 자리이고, 그래서 상태 출력에도 현재 지정값을 함께 보여준다.

- **와일드카드 인증서를 DNS-01 로 발급한다** (`deploy/csp/zadara/setup-tls.sh`): `airgap/scripts/23-setup-gateway.sh` 는 이미 `*.<도메인>` HTTPS 리스너와 `nullus-wildcard-tls` 시크릿을 전제하는데, 정작 그 시크릿을 만들 방법이 없었다. `setup-tls.sh` 가 HTTP-01 전용이었고 **와일드카드는 HTTP-01 로 발급할 수 없기 때문이다** — ACME 규격이 그렇다. 그래서 호스트마다 인증서를 따로 받고 있었고, 스택에 도구를 하나 늘릴 때마다 발급이 하나 늘었다. 그중 하나가 실패하면 그 도구만 조용히 접속 불가가 된다.

  `DNS01_ZONE` 을 주면 그 존만 DNS-01 로 검증한다. **HTTP-01 은 남긴다.** 도메인 전환기의 `<IP>.nip.io` 처럼 와일드카드가 덮지 못하는 이름이 섞일 수 있고, 그것까지 DNS-01 로 보내면 nip.io 존의 TXT 를 우리가 쓸 수 없어 발급이 통째로 막힌다. cert-manager 는 더 구체적인 `selector.dnsZones` 를 우선하므로 두 솔버가 한 ClusterIssuer 에 공존해도 서로를 가리지 않는다.

  솔버는 lego 를 감싼 웹훅으로 붙인다. cert-manager 가 내장한 DNS-01 솔버는 Route53·Cloudflare·DigitalOcean·AzureDNS·acme-dns·RFC2136 뿐이고 우리 등록기관(Spaceship)이 없다. 흔한 우회는 `_acme-challenge` 를 지원되는 존으로 CNAME 위임하는 것인데, 그러면 남의 DNS 계정이 발급 경로에 하나 더 끼고 cert-manager #5751(와일드카드 + `cnameStrategy: Follow`)을 정면으로 밟는다. lego 는 v4.22.0 부터 Spaceship 을 1급 프로바이더로 지원하므로(차트 1.4.0 이 lego v4.30.1 을 벤더) 위임도 네임서버 이전도 없이 끝난다. 차트 버전은 고정한다 — 떠 있으면 어제 통하던 발급이 오늘 조용히 깨진다.

  **API 키는 이 스크립트가 만들지 않는다.** 있는지만 보고, 없으면 넣는 방법을 출력하고 멈춘다. 키가 코드나 셸 히스토리, CI 로그를 통과하지 않게 하려는 것이다. 대신 **키 이름을 검사한다** — 웹훅은 시크릿의 키를 그 이름의 환경변수로 그대로 lego 에 주입하므로 `SPACESHIP_API_KEY` 가 아니라 `api-key` 로 넣으면 자격증명을 못 찾는다. 그때 챌린지는 에러 없이 pending 으로 굳어 원인이 어디에도 보이지 않는다. 설계 중 실제로 저지른 실수라 검사로 굳혔다.

  `wildcard` 서브커맨드가 `*.<존>` 과 `<존>` 두 이름을 한 장에 담은 Certificate 를 만든다. 둘 다 적는 이유는 **와일드카드가 apex 를 덮지 않기** 때문이다. 이 한 장이 지금의 `nullus.io+www` 인증서와 `auth` 인증서를 모두 대체한다. 경로를 처음 뚫을 때는 `ISSUER=letsencrypt-staging` 으로 돌려라 — Let's Encrypt 는 등록 도메인당 주 50건이라 시행착오로 태우면 일주일을 기다린다.

- **설치되는 OSS 를 Keycloak 으로 로그인시킨다** (`internal/auth/adapter/keycloak/`, `internal/stack/adapter/helm/oidc-values.go`, `internal/stack/adapter/helm/{harbor,gitea}-provisioning.go`): SSO 프로비저닝 코드는 처음부터 있었지만 **한 번도 돈 적이 없었다**. `KEYCLOAK_URL` 을 API 프로세스에 넣어 주는 곳이 리포 어디에도 없어(런북도, 차트 deployment 의 env 27개도) 팩토리가 항상 nil 이었고, `provisioning_sso` 는 로그 한 줄만 남기고 성공으로 마킹됐다. 설치는 초록불로 끝나는데 도구는 전부 로컬 admin 계정으로 뜨는, 실패가 아니라 **조용한 누락**이었다.

  `configs/config.yaml` 에는 `keycloak` 블록이 처음부터 있었는데 `cfg.Keycloak` 소비처가 0건이었다. 새 환경변수를 파는 대신 그 죽은 설정을 잇는다. 건너뛸 때도 기동 로그에 남긴다 — 같은 누락이 다시 생겨도 이번에는 보이게.

  ArgoCD·Harbor·Gitea·Jenkins·GitLab·Grafana·MinIO 일곱 도구를 붙였다. 도구마다 설정을 받는 방식이 달라 한 가지 규칙으로 덮이지 않는다: Helm values 로 받는 것(ArgoCD/Grafana/MinIO), 자기 API 로만 받는 것(Harbor), CLI 로만 받는 것(Gitea — app.ini 로 DB 를 찾으므로 별도 Job 이 아니라 기동된 파드에 exec 한다), JCasC 로 받는 것(Jenkins), provider 블록 전체를 담은 Secret 으로 받는 것(GitLab).

- **포털에 ID/PW 로그인 경로** (`internal/auth/{domain,usecase,port}/`, `internal/auth/adapter/{token,handler,repository}/`, `web/src/features/auth/`): 포털은 OIDC 아니면 session 둘 중 하나만 썼다. `DualAuthMiddleware` 는 이름과 달리 authMode 로 하나를 골라 반환할 뿐이었고, session 모드는 클라이언트가 보낸 `X-User-*` 헤더를 그대로 믿어 사실상 무인증이었다. 비밀번호를 담을 컬럼도 로그인 엔드포인트도 없어 실제 자격 검증이 어디에도 없었다.

  그래서 OIDC 배포에는 ID/PW 로 들어갈 방법이 아예 없고, IdP 가 죽으면 아무도 들어갈 수 없었다. 두 경로를 함께 세운다. 토큰의 issuer 로 갈래를 정하되, 우리 것이 아니면 기존 검증기로 넘긴다(가로채면 IdP 사용자가 전부 401 이 된다). 반대로 우리 issuer 를 자칭했는데 서명이 틀리면 넘기지 않는다 — 넘기면 위조 토큰이 두 번째 기회를 얻는다.

  없는 이메일·비활성 계정·틀린 비밀번호를 같은 응답으로 답한다(구분하면 가입 여부가 샌다). 저장소 장애는 401 이 아니라 500 이다 — 401 로 답하면 DB 가 죽었을 때 전 사용자가 "비밀번호가 틀렸다" 는 답을 받고 원인을 못 찾는다.

  같은 이유로 ArgoCD 와 Jenkins 에도 비밀번호 경로를 남긴다. 둘은 SSO 를 켜면 보안 영역이 통째로 교체되어 로컬 계정이 막히기 때문이다(Harbor·Gitea 는 admin 이 살아 있어 별도 조치가 필요 없었다).

- **로컬에서 도구 간 SSO 가 성립하도록 단일 Keycloak 주소 배선** (`scripts/setup-local-domain.sh`, `scripts/runbook_local.sh`): Keycloak SSO 세션 쿠키는 호스트 단위다. 포털이 로그인한 주소와 도구가 브라우저를 보내는 주소가 다르면 쿠키가 실리지 않아 도구마다 다시 로그인해야 한다. 게다가 도구는 issuer 로 JWKS 를 직접 가져오는데, 기본값 `http://localhost:8180` 은 파드 안에서 파드 자신을 가리킨다(실측 확인).

  브라우저는 `/etc/hosts`, 클러스터는 CoreDNS 로 같은 이름에 닿게 한다. 호스트 IP 는 노드 안의 `host.docker.internal` 을 읽어서 얻는다 — 박아 두면 Docker 버전이나 네트워크 구성이 바뀔 때 조용히 깨진다. `NULLUS_LOCAL_DOMAIN` 으로 옵트인이라 기존 로컬 구성은 그대로다.

- **플러그인을 구운 Jenkins 이미지** (`deploy/images/jenkins/`, `scripts/build-jenkins-image.sh`, `.github/workflows/cd.yml`): 기본 차트는 파드가 뜰 때마다 `updates.jenkins.io` 에서 플러그인을 받는다. SSO 용 `oic-auth` 를 더하자 의존성 해석에 대용량 메타데이터가 필요해져 준비 검사 600초를 넘겼고(init 컨테이너가 11분째 `Cache miss for: plugin-versions` 에 머문 것을 실측), 에어갭에서는 애초에 나갈 수 없다. 타임아웃을 늘리는 건 해법이 아니다 — 설치 시간이 네트워크에 좌우되고 실패를 늦게 발견할 뿐이다.

  느린 다운로드를 매 설치에서 한 번의 빌드로 옮긴다. 태그는 브랜치가 아니라 Jenkins 버전이다 — 차트가 그 값을 고정 참조하므로 브랜치 태그로 밀면 스택 설치가 없는 이미지를 가리킨다.


- **설치 규모 계획을 서버가 계산한다** (`internal/stack/domain/planning.go`, `internal/stack/domain/planning_plan.go`, `internal/stack/usecase/create_stack.go`): 템플릿은 `planning_profile` 을 들고 있었지만, 그 값을 자원 요청으로 옮기는 계산은 설치 마법사(`web/src/features/stack/utils/install-planning-utils.ts`)에만 있었다. 그래서 API·CLI·에어갭으로 만든 스택은 프로파일을 저장만 하고 크기에는 반영하지 않아, 8Gi 노드용 Lite 템플릿도 standard 크기로 깔렸다. 계산을 도메인으로 옮겨 두 경로가 같은 크기를 내게 한다.

  이식의 성공 기준은 "동작한다" 가 아니라 **"같다"** 다. 숫자가 갈리면 UI 설치와 API 설치가 서로 다른 크기로 깔리는데, 그건 조용히 벌어져 한참 뒤에야 드러난다. 그래서 마법사가 내놓는 값을 그대로 기대값으로 박은 테스트를 둔다(`TestPlanResourceVector_MatchesInstallWizard` — 프로파일 넷 × 슬롯 여섯의 정확값). `standard` 는 배수가 정확히 1 이라 관리자 기본값이 그대로 나와야 한다는 것도 따로 고정했다 — 여기가 어긋나면 프로파일을 고르지 않은 기존 스택의 설치 크기가 조용히 바뀐다.

  마법사가 계획을 실어 보내면 그 값이 이긴다. 사용자가 화면에서 조정한 값을 서버가 덮어쓰면 계획 화면이 무의미해진다.

- **런북의 스택 생성·삭제 명령** (`scripts/runbook_local.sh`): 런북에는 인프라를 올리고 내리는 명령만 있었고, 스택을 설치하거나 지우는 길은 없었다. 그래서 "지우고 처음부터 다시 깔아 본다" 를 하려면 `kind delete cluster` 로 클러스터를 통째로 버리는 수밖에 없었는데, 그 길로는 제품이 실제로 쓰는 삭제 경로(`DeleteStack` 의 helm uninstall + CRD 정리)를 **한 번도 밟지 않는다**. 커뮤니티 사용자는 클러스터를 버리지 않고 스택만 지우므로, 검증되지 않은 채 공개되는 경로가 된다.

  `stack-up` / `stack-status` / `stack-down` / `pipeline-down` / `purge` 를 추가했다. 생성도 삭제도 helm 을 직접 부르지 않고 **백엔드 API 를 통한다** — 스크립트가 helm 을 직접 부르면 설치 구현이 백엔드와 둘로 갈라져 같은 템플릿이 경로마다 다른 결과를 낸다(`airgap/scripts/29-install-stacks-via-api.sh` 가 같은 판단을 적어 두었다). 도구 선택도 템플릿 API 응답에서 가져온다. 차트 버전 표를 스크립트에 복사해 두면 마이그레이션이 버전을 올릴 때마다 스크립트만 낡는다.

  `purge` 는 파이프라인 → 스택 → Nullus/백킹 → kind 순으로 지운다. 파이프라인이 먼저인 이유는 그것이 스택을 참조하기 때문이다 — 스택을 먼저 지우면 남은 파이프라인이 사라진 네임스페이스를 가리켜 화면에 유령 행으로 남는다. 기본값은 DB 볼륨까지 지우므로 다음 `up` 이 빈 DB에서 마이그레이션을 처음부터 돌린다. `stack-down` 은 끝나고 클러스터에 남은 helm 릴리스를 보고한다 — 남은 것을 보여주지 않으면 "지웠다" 고 믿은 채 다음 설치가 ownership 충돌로 깨진다.

- **제품 둘러보기(투어)** (`web/src/features/tour/`, `web/src/stores/tour-store.ts`, `web/src/components/layout/header.tsx`): 처음 들어온 사람이 "무엇부터 눌러야 하는지" 를 알 방법이 화면 어디에도 없었다. 헤더의 언어 버튼 옆 튜토리얼 버튼을 누르면 클러스터 등록 팝업 → 경량 템플릿 상세 → 기본 템플릿 사용 → 설치 마법사 일곱 탭(Authentication·Artifacts·CI/CD·Observability·Storage·Resources·Dry Run) → 배포 → 스택 목록·워크로드·연결 정보 → CI/CD 여섯 단계(기본 정보·코드 체크아웃·빌드·테스트·보안·생성) → 모니터링·알림 규칙까지 **스물아홉 걸음**을 화면과 팝업과 탭을 실제로 열어 가며 훑는다.

  걸음을 이만큼 잘게 나눈 이유는 이 제품의 어려움이 "어느 메뉴에 있는가" 가 아니라 "무엇을 어떤 순서로 정해야 하는가" 에 있기 때문이다. 특히 설치 뒤의 **Gateway PF Copy / /etc/hosts Copy** 는 이름만 보고는 무엇을 하는 버튼인지 알 수 없어 각각 한 걸음을 준다 — 인그레스 없이 스택 화면에 닿는 방법과, 클러스터와 같은 주소로 이미지 pull·브라우저 링크를 맞추는 방법이다.

  **강조는 덮개에 구멍을 뚫어 만든다.** SVG 마스크 하나로 덮지 않고 사각형 넷을 두르는 이유는 그 구멍이 클릭을 그대로 통과시켜야 하기 때문이다 — 마스크로 덮으면 "여기를 눌러 보세요" 라고 해 놓고 누를 수 없게 된다. 강조된 요소를 실제로 누르면 다음 걸음으로 넘어가고, 읽기만 하려는 사람을 위해 앞·뒤 버튼은 우측 하단 한자리에 고정한다. 팝업 안이나 다른 탭에 있는 것을 가리키는 걸음은 그것을 **먼저 눌러 연다**(`activate`). 다만 대상이 이미 보이면 누르지 않는다 — 사용자가 직접 눌러 왔다면 이미 열려 있고, 거기서 한 번 더 누르면 팝업이 닫힌다.

  탭은 라벨이 아니라 id 로 집는다(`data-tab`). 라벨은 번역되면 바뀌므로 문구를 고치는 순간 투어가 조용히 대상을 잃는다. 탭을 가리키는 걸음은 **탭 버튼과 그 안의 본문을 함께 감싼다** — 버튼만 강조하면 그 탭에서 무엇을 고르는지가 화면에서 잘려 나간다.

  걸음이 가리키는 것은 **화면 안으로 끌어온다**(`scrollIntoView`). 스크롤 아래에 있는 탭 본문을 강조하면 화면 밖에 테두리를 그리게 되어 아무것도 보이지 않았다. 강조 사각형은 뷰포트로 자른다 — 탭 + 긴 본문은 화면보다 커서 테두리가 잘린 채 남았다. 설명 상자는 대상의 **중심축**에 맞춘다: 모서리에 맞추면 팝업처럼 큰 대상에서 설명이 반대편 구석으로 떨어져 무엇을 가리키는지 읽히지 않았다.

  `activate` 는 두 종류를 구분한다. **대상과 누를 곳이 같으면(탭) 늘 누른다** — 탭 버튼은 어느 탭이 열려 있든 항상 화면에 있어서 "대상이 보이면 건너뛴다" 로 두면 탭이 영영 바뀌지 않는다(실제로 Artifacts 에 멈춰 있었다). 다르면(팝업) 대상이 없을 때만 누른다 — 열려 있는데 또 누르면 닫힌다.

  **화면을 직접 찍어 가며 맞췄다**(`web/e2e/tour-walkthrough.spec.ts`). 강조가 엉뚱한 것을 잡거나 설명 상자가 대상을 덮는 것은 단정으로 잡기 어렵고 그림을 봐야 안다. 그렇게 찾은 것들:

  - **앱 팝업이 열리면 투어가 그 뒤로 숨었다.** MUI 모달은 z-index 1300 이고 나머지에 `aria-hidden` 을 건다. 투어를 body 로 포털해 그 위(1400)에 두고, 붙는 `aria-hidden` 은 즉시 떼어낸다 — 투어는 그 팝업을 설명하는 중이라 보조기기에서 사라지면 안 된다.
  - **탭을 화면 위로 올리면 sticky 헤더 밑에 깔렸다.** 좌표상으로는 보이는데 화면에는 없는, 찾기 어려운 상태다. `PageHeader` 에 손잡이를 두고 그 높이만큼 비켜 세운다.
  - **부드러운 스크롤이 겹쳐 과하게 밀렸다.** 애니메이션이 끝나기 전에 다음 보정이 위치를 재면서 값이 겹쳤다. 즉시 스크롤로 바꾸고 얼마나 움직일지를 직접 계산한다(`scrollIntoView` 는 어느 상자를 얼마나 움직일지 브라우저가 정한다).
  - **설명 상자가 대상을 덮었다.** 높이를 150px 로 가정했는데 문구가 길어진 걸음에서 그보다 커졌다. 실제로 그려진 높이를 재서 자리를 잡는다.

  걸음은 여러 곳을 순서대로 눌러 열 수 있다. 스택 상세는 목록에서 행을 골라야 탭이 생기므로, 행을 먼저 누르고 탭을 누른다 — 한 곳만 누르던 동안에는 그 걸음들이 강조할 것을 찾지 못해 설명만 떠 있었다. **투어가 스스로 누른 클릭은 "사용자가 눌렀다" 로 세지 않는다**: 그러지 않으면 탭을 열려고 누른 클릭이 곧바로 다음 걸음을 부르고, 보여 주려던 화면을 아무도 보지 못한 채 지나간다(워크로드·모니터링 걸음이 실제로 그렇게 건너뛰어졌다).

  강조와 설명 상자는 걸음 사이를 이어서 움직인다(`motion-safe`). **배경막은 예외로 즉시 옮긴다** — 자리를 250ms 마다 다시 재는데 전환이 300ms 면 배경막이 영원히 뒤따라오며 구멍을 덮어, 강조된 것을 누를 수 없게 된다(Playwright 가 "backdrop intercepts pointer events" 로 잡았다).

  마지막 걸음은 설명이 아니라 **처음 눌러야 할 버튼**으로 돌려보낸다. 투어가 끝나는 자리가 곧 시작하는 자리여야 한다.

  강조가 **아무것도 가리키지 않게 되는 두 경우**를 막는다. 크기가 0 인 것은 없는 것으로 친다 — 조건부로 그려지는 영역(기능을 켜야 생기는 Test·Security 섹션)은 선택자에 걸리지만 실체가 없어 한 줄짜리 빈 조각을 강조하게 된다. 합집합이 화면을 거의 다 덮으면 합치지 않고 누르는 곳만 남긴다 — 화면 전체를 두른 테두리는 강조가 아니다.

  대상을 찾을 때 **투어가 그린 것은 건너뛴다.** 설명 카드도 `role="dialog"` 라, 팝업을 가리키는 걸음이 자기 자신을 강조하고 → 강조가 카드를 움직이고 → 그 움직임이 다시 강조를 옮기는 되먹임으로 화면이 요동쳤다. 앱의 팝업만 가리키도록 `Modal` 에 `data-modal` 손잡이를 따로 두었다.

  **투어 중에는 목록 응답만 목업으로 갈아 끼운다** (`tour-mock-adapter.ts`). 투어를 처음 도는 사람의 계정에는 클러스터도 스택도 파이프라인도 없어 빈 표를 강조하며 흐름을 설명할 수 없다. 화면 코드에 "투어일 때는 이 값" 분기를 넣지 않고 axios 경계 한 곳에서 어댑터를 바꿔 끼운다. **읽기(GET)만 가로챈다** — 투어 중에 실수로 눌린 생성·삭제가 성공한 것처럼 보이면 사용자는 있지도 않은 변경을 믿게 된다. 상세는 투어가 직접 열어 보겠다고 약속한 워크로드·모니터링 둘만 열어 준다. **투어가 끝나면 목업을 캐시에서 걷어 낸다**: 남겨 두면 새로고침 전까지 가짜 스택이 목록에 그대로 남아, 사용자는 자기 계정에 없는 것을 있다고 믿게 된다.

- **8Gi 노드 하나에 들어가는 경량 템플릿과, 규모를 들고 다니는 템플릿** (`internal/stack/domain/template.go`, `internal/stack/adapter/repository/memory_template.go`, `db/migrations/000072`, `web/src/features/`): 출하되던 템플릿 중 클러스터 안에 소스·CI·CD 를 모두 세우는 조합은 전부 최소 `20Gi RAM` 이었다. **단일 노드에서 스택 전체를 돌려 보려는 사람이 고를 것이 없었다.**

  `Gitea + Jenkins + Harbor + Argo CD (Lite)` 를 시드한다. 예산의 대부분은 템플릿이 고르지 않는 것들이 먼저 가져간다 — 실측하면 PostgreSQL 2Gi, Envoy 게이트웨이 0.8Gi(컨트롤러+프록시), OpenBao 0.3Gi, ESO 0.25Gi, 그리고 cert-manager 1.5Gi(관리자 기본값 0.5Gi 가 controller·webhook·cainjector 세 곳에 그대로 실린다). 남는 예산에 들어가는 조합만 담았다. GitLab(4.5Gi)·Prometheus(계산된 벡터가 prometheusSpec·alertmanager·kube-state-metrics·operator·node-exporter **다섯 곳에 그대로** 실려 Local 프로파일에서도 5Gi)·Nexus(JVM 고정 1.5Gi)는 들어가지 않는다.

  **레지스트리는 뺄 수 없다.** 처음에는 Harbor 도 빼서 Gitea·Jenkins·Argo CD 만 담았는데, 스택은 정상 설치되고 파이프라인을 만드는 순간 `registry.ResolverFor` 가 "이미지 레지스트리를 결정할 수 없습니다" 로 400 을 냈다. 폴백인 `ExternalRegistryPrefix` 는 조립 지점 어디에서도 채워지지 않아 실질적인 선택지가 아니다 — **스택은 서는데 아무것도 배포할 수 없는 템플릿**이 된다. 8Gi 안에서 세울 수 있는 레지스트리는 Harbor 뿐이다: core·registry 만 요청을 잡아 512Mi 로 서고, Nexus 는 JVM 을 고정해 1.5Gi 를 요구한다.

  **도구 선택만으로는 스택 크기가 정해지지 않아** 템플릿에 `planning_profile` 을 얹었다. 같은 도구 넷이라도 설치 마법사의 기본값인 standard 로 계획하면 8Gi 에 들어가지 않는다 — 실측에서 Argo CD 한 도구가 관리자 기본값(3Gi 벡터)으로 7개 파드에 3.07Gi 를 잡았다. 지금까지 템플릿은 "무엇을 깔지" 만 담고 "얼마나 크게 깔지" 는 마법사가 매번 standard 에서 시작했으므로, 자원을 약속하는 템플릿은 만들 수 없었다. 템플릿을 고르면 프로파일도 함께 실린다.

  모르는 프로파일 값은 핸들러가 400 으로 막는다 — 조용히 기본값으로 바꾸면 8Gi 를 노린 템플릿이 그 두 배로 설치되고 만든 사람은 그것을 알 길이 없다. 반대로 **빈 값은 standard 로 채운다**: 컬럼이 생기기 전에 만들어진 행과 프로파일을 보내지 않는 기존 클라이언트가 지금까지 하던 동작이 그것이다. 편집 모달에도 프로파일 칸을 두었다 — 폼이 그 값을 들고 있지 않으면 이름만 고쳐 저장해도 프로파일이 기본값으로 되돌아간다.

- **메인 화면의 퀵스타트** (`web/src/features/home/pages/home-page.tsx`): 경량 템플릿 설치로 곧장 보내는 CTA 를 히어로에 더한다. **클러스터가 하나도 등록되지 않았으면 누를 수 없다** — 마법사는 설치할 곳을 찾지 못하는데, 누를 수 있게 두면 사용자는 그 사실을 마법사 마지막 단계에 가서야 알게 된다. 비활성 버튼만 두면 왜 안 눌리는지도 알 수 없으므로 막힌 이유와 다음 걸음("클러스터를 먼저 등록하세요")을 같은 자리에 적는다. 스택을 설치할 수 없는 역할에게는 다른 CTA 와 같은 기준으로 비활성이다.

- **Gitea + Jenkins + Argo CD 파이프라인** (`internal/stack/adapter/helm/`, `internal/cicd/adapter/{gitea,jenkins}/`, `db/migrations/000067~000071`): Gitea·Jenkins 는 **설치 마법사에서 고를 수는 있었지만 배포해도 아무것도 설치되지 않았다** — 저장소가 그 사실을 `NOT_INSTALLABLE` 로 명시하고 있었고 Go 프로덕션 코드의 관련 히트는 0건이었다. 두 도구를 실제 설치 경로와 CI/CD 프로비저닝 경로에 배선한다.

  **Jenkins 는 GitLab CI 와 트리거 모델이 근본적으로 다르다**: `.gitlab-ci.yml` 은 푸시하면 자동 감지되지만 Jenkins 는 job 이 먼저 존재해야 한다. 그래서 렌더러에 case 를 하나 더 다는 것으로 끝나지 않고 `port.CIJobProvisioner` 와 multibranch job 생성 단계가 새로 필요했다. 러너도 다르다 — GitLab 은 `gitlab-runner` 차트를 세우지만 Jenkins 는 kubernetes 플러그인이 빌드마다 agent 파드를 직접 띄운다. 그래서 health check 의 러너 하드 게이트를 CI 플랫폼별로 좁혔다: 좁히지 않으면 Jenkins 스택은 설치가 다 끝나도 `completed` 에 도달하지 못하고, 그러면 bundle factory 가 파이프라인 생성을 거부한다.

  **CI 자격증명은 OpenBao → ESO → K8s Secret 평면에 얹는다.** Gitea 에는 GitLab 같은 프로젝트 CI 변수 저장소가 없다. Jenkins Credentials 를 1차 저장소로 쓰지 않는 이유는 자격증명 사본이 하나 더 생기고 회전 경로가 둘로 갈리기 때문이다 — OpenBao 단일 출처 원칙이 깨진다. 다만 소비자가 둘이고 주입 방식이 다르다: agent 파드는 `secretKeyRef` 로 env 를 받으면 되지만, **multibranch 스캔은 컨트롤러가 하므로 실제 credential 객체가 필요하다**. ESO 가 만든 Secret 을 컨트롤러에 마운트하고 JCasC `${name-keyName}` 보간으로 선언한다.

  자격증명은 발급 시점으로 두 부류다. 사전 생성 가능한 admin 비밀번호는 `provisioning_secrets`(phase A)가 만들지만, **Gitea 액세스 토큰·레지스트리 자격증명은 해당 OSS 가 뜬 뒤에만 얻을 수 있어** 그 단계에 넣을 수 없다 — 파이프라인 프로비저닝 시점과 회전 컨트롤러가 맡는다.

  Jenkins 차트 버전은 자유롭게 내릴 수 없다: Gitea multibranch 스캔에 쓰는 `gitea` 플러그인이 Jenkins 2.528.3 이상을 요구한다. 하한 아래로 내리면 실패가 설치 시점이 아니라 **첫 빌드 시점**에 나타나 원인을 찾기 어렵다.

- **CI 단계를 OSS 무관하게 표현한다** (`internal/cicd/port/ci_stage.go`): CI 마다 단계 어휘가 다르다 — Jenkins 는 `SUCCESS/FAILED/IN_PROGRESS/NOT_EXECUTED`, GitLab 은 `success/failed/running/pending/skipped`, GitHub Actions 는 `status` 와 `conclusion` 두 필드로 나눠 표현한다. 이 변환을 위쪽 계층에서 하면 OSS 를 하나 늘릴 때마다 도메인과 화면이 모두 바뀐다. **변환을 어댑터 경계에서 끝낸다**: port 에 정규화된 어휘를 두고 각 어댑터가 자기 표현을 옮기며, 유스케이스는 CI 종류를 모른 채 도메인 스텝으로 넘긴다. 모르는 값은 `unknown` 이다 — 성공으로 넘겨짚으면 돌지 않은 단계가 성공으로 보인다. 건너뛴 단계는 실패와 구분한다: 건너뛴 것은 잘못된 것이 아니다.

- **CI 서버의 빌드 이력을 실행 통계로 들인다** (`internal/cicd/usecase/sync_pipeline_runs.go`): GitOps 경로에서는 플랫폼이 배포를 실행하지 않는다 — CI 가 빌드하고 Argo CD 가 동기화한다. 그래서 실행 기록이 CI 에만 있었고 `pipeline_deployments` 에 행을 넣는 경로는 플랫폼이 직접 배포하는 두 곳뿐이었다. 빌드가 성공해도 화면의 Success Rate·Total Runs 가 영원히 0 이었다. 배포 ID 를 빌드 번호에서 만들어 멱등하며, 동기화는 특정 파이프라인을 조회할 때만 돈다 — 목록 전체에서 하면 비용이 파이프라인 수에 비례해 CI 서버를 찾는다.

- **Harbor 프로젝트를 만드는 `provisioning_harbor` 단계** (`internal/stack/adapter/helm/harbor-provisioning.go`): Harbor 는 push 전에 프로젝트가 존재해야 하는데 그것을 만드는 경로가 없어 첫 이미지 push 가 `unauthorized: project not found` 로 죽었다. 스택은 정상 설치됐고 빌드도 성공한 뒤라 원인이 멀리 떨어진 실패였다. 기존 `gitlab-harbor-v1` 템플릿도 같은 지점을 겪는다. Nexus 가 `provisioning_nexus` 로 커넥터·저장소를 맞추는 것과 같은 자리에 둔다.

- **OpenTelemetry 수집기를 스택의 관측 계층으로** (`internal/stack/domain/config.go`, `internal/stack/adapter/helm/otel-collector.go`, `db/migrations/000063_seed_otel_stack_template.up.sql`): 설치 마법사의 **Exporter / Agent 선택이 아무 일도 하지 않고 있었다** — 프론트는 배포 요청에 `trace_exporter` 를 실어 보냈지만 도메인 설정에 받는 칸이 없어 조용히 버려졌다. `trace_layer`(추적 저장소)와 칸을 나눈다: 역할이 다르기 때문이다. `trace_layer` 는 추적을 저장·조회하는 백엔드(Tempo/Jaeger)이고, `trace_exporter` 는 그 앞에 서서 OTLP 를 받아 추적·메트릭·로그를 각각의 저장소로 나눠 보낸다 — 한 칸에 묶으면 둘 중 하나만 설치할 수 있어 "수집기를 통해 관측한다" 는 구성 자체가 불가능하다.

  수집기는 **둘로 나눈다**. OpenTelemetry 의 표준 배치다. 게이트웨이(Deployment)는 OTLP 를 받아 Tempo/Prometheus/Loki 로 내보내고 — 앱이 붙는 주소가 하나로 고정되어야 한다 — 에이전트(DaemonSet)는 노드의 `/var/log/pods` 를 읽어 게이트웨이로 넘긴다(로그 파일은 노드마다 있으므로 모든 노드에 떠야 한다). 에이전트가 저장소로 직접 보내지 않는 이유는 출구를 하나로 모아야 저장소를 바꿀 때 고칠 곳이 한 군데로 남기 때문이다. 게이트웨이가 없거나 로그를 받아 줄 저장소가 없으면 에이전트를 설치하지 않는다 — 갈 곳도 없는 로그를 위해 노드마다 DaemonSet 을 띄우지 않는다. **고르지 않은 백엔드로 보내는 exporter 는 만들지 않는다**: 주소가 풀리지 않아 수집기는 뜨는데 추적만 조용히 사라지는, 원인을 찾기 어려운 상태가 된다.

  Loki 는 라벨로만 스트림을 가르므로 `resource/loki` 프로세서로 `k8s.namespace.name`·`k8s.container.name` 을 라벨로 승격한다. **파드 이름은 넣지 않는다** — 재생성마다 새 스트림이 생겨 카디널리티가 터진다(본문 속성으로는 남아 검색된다). 릴리스명은 차트 이름과 다르게 둔다(`otel-collector` / `otel-agent`): 추적 계층 단계가 같은 차트를 설치할 수 있어 이름이 겹치면 Helm 이 소유권 충돌로 거부한다. 이름 규칙은 `shared` 가 소유한다 — cicd 가 배포되는 앱에 이 주소를 넣어 줘야 하는데 모듈끼리 서로의 internal 을 참조할 수 없다. 연결정보에는 OTLP 주소를 안내한다: 수집기는 자격증명이 없고, 안내의 본체는 "어디로 보내야 하는가" 다.

  Golden Path 템플릿 `gitlab-argocd-otel-v1` 을 인메모리·마이그레이션 양쪽에 시드하고 호환성 매트릭스와 단계 카탈로그도 함께 넣는다.

- **스택이 설치한 OSS 가 자기 메트릭을 Prometheus 에 내준다** (`internal/stack/adapter/helm/service-monitors.go`): 모니터링을 설치해도 **도구 자신이 아는 것은 어디에도 남지 않았다** — 파드의 CPU·메모리는 cadvisor 로 보이지만 Argo CD 의 동기화 실패 수, Loki 의 수집 지연, MinIO 의 버킷 사용량은 수집되지 않았다. 차트가 ServiceMonitor 를 만들도록 켜고 거기에 kube-prometheus-stack 의 `release` 라벨을 붙인다 — 그 차트는 기본값에서 자기 라벨이 붙은 모니터만 고르므로, 라벨이 없으면 **리소스는 생기는데 스크랩은 안 된다**. 키는 차트마다 다르다(grafana 만 `labels`, 나머지는 `additionalLabels`, argo-cd 는 컴포넌트 5개 각각). minio 는 템플릿 조건이 `and .enabled .includeNode` 라 `enabled` 만 켜면 values 에는 실리는데 ServiceMonitor 는 만들어지지 않는다 — 켠 줄 알고 넘어가기 딱 좋은 함정이라 실제로 한 번 밟았다. Prometheus 를 고르지 않은 스택에서는 아무것도 켜지 않는다: ServiceMonitor 는 Operator 의 CRD 라 없으면 설치가 통째로 멈춘다. GitLab 은 차트에 `serviceMonitor` 값 자체가 없어 제외했다.

- **배포되는 앱에 스택 수집기 주소를 넣어 준다** (`internal/cicd/usecase/otlp_endpoint.go`, `internal/cicd/adapter/manifests/generator.go`): 수집기가 떠 있어도 앱이 주소를 모르면 아무것도 내보내지 않는다. OTel SDK 가 표준으로 읽는 `OTEL_EXPORTER_OTLP_ENDPOINT`·`OTEL_EXPORTER_OTLP_PROTOCOL`·`OTEL_SERVICE_NAME` 을 매니페스트에 넣는다. **프로토콜을 명시하는 이유**는 SDK 기본값이 `http/protobuf` 인데 수집기의 4317 은 gRPC 포트라 두면 전송이 실패하기 때문이다. 수집기가 없는 스택에는 넣지 않는다 — 닿지 않는 주소를 박으면 앱이 영원히 재시도하며 실패 로그만 쌓는다. 사용자가 같은 키를 직접 지정했으면 건드리지 않는다: 외부 수집기로 보내려는 선택을 덮어쓰면 안 되고 같은 이름을 두 번 선언하면 어느 값이 적용될지도 알 수 없다. 배포 경로가 둘이라(파이프라인 배포·직접 배포) 판단을 한 곳으로 모았다 — 각자 구현하면 한쪽만 고쳐져 "어떤 경로로 배포했느냐에 따라 추적이 갈리는" 상태가 된다(실제로 직접 배포 쪽이 빠져 있었다).

- **클러스터 상세의 가용 리소스와 조직 이름** (`internal/admin/usecase/cluster_usecase.go`, `web/src/features/admin/pages/cluster-page.tsx`): 조직 접근 칸이 UUID 만 보여 주어 사람이 어느 조직인지 알 수 없었다. 서버가 이름을 함께 내려주되 조회에 실패해도 오류를 올리지 않는다 — 이름은 부가 정보이고 그것 때문에 목록이 뜨지 않으면 더 나쁘다(못 찾으면 화면이 ID 로 되돌아간다). 가용 리소스는 데이터가 이미 있었는데 화면에서만 쓰이지 않았다: 스택을 올리기 전에 알아야 하는 것은 "노드가 몇 대인가" 가 아니라 "지금 얼마가 남아 있는가" 이므로 allocatable 에서 이미 예약된 request 를 뺀 값을 보여 준다. **limit 이 아니라 request 를 기준으로 삼는다** — 스케줄러가 자리를 잡을 때 보는 값이 request 이고, limit 합계는 오버커밋 때문에 가용량보다 큰 것이 정상이다.

- **배포된 스택의 OSS 설정을 values.yaml 수준에서 고쳐 다시 적용** (`internal/stack/port/release_values.go`, `internal/stack/adapter/helm/release-values.go`, `internal/stack/usecase/manage_release_values.go`, `web/src/features/stack/components/stack-config-tab.tsx`): 기능분해도의 `NULLUS_DSS_040_040`(스택 설정 수정 및 재배포)이 비어 있었다. Monaco 에디터는 설치 마법사에만 있었고, 거기 뜨는 YAML 도 프론트가 만든 매니페스트라 백엔드가 실제로 helm 에 넘긴 values 와 달랐다. 배포가 끝난 스택에는 설정을 고칠 진입점 자체가 없었고, DB 만 갱신하는 `POST /stacks/:id/config` 는 클러스터에 재적용하지 않는 데다 프론트에서 호출하는 곳조차 없었다. 이제 스택 상세의 **Config 탭**에서 릴리스를 골라 편집한다.

  편집 단위를 **두 가지 중에 고른다**. `live` 는 릴리스에 실제로 배포된 values 전체이고(보이는 그대로가 배포값이지만 플랫폼이 계산해 넣은 값까지 노출된다), `override` 는 사용자가 얹은 커스텀만이다(안전한 대신 지금 무엇이 적용돼 있는지는 보이지 않는다). 어느 쪽이 맞는지는 상황마다 다르므로 하나로 정하지 않았다. `override` 는 배포값 위에 **누적**된다 — 키를 지워도 이미 적용된 값은 되돌아가지 않는다(되돌리려면 `live` 에서 지운다). 대신 플랫폼이 계산해 넣은 값을 이 경로가 실수로 날려 버리는 일은 없다.

  어느 쪽으로 편집하든 결과는 **두 곳에** 남는다. 클러스터에는 `helm upgrade` 로, 스택 설정에는 `config.yaml_overrides` 로. 후자가 빠지면 다음 재배포·재시도에서 설치 경로가 값을 처음부터 다시 계산하면서 편집이 조용히 사라진다. 순서는 **helm 이 먼저**다 — 적용에 실패한 설정이 DB 에 남으면 다음 배포가 검증된 적 없는 값을 들고 나간다. 차트는 배포된 버전에 고정한다: 설정 한 줄 바꾸려다 차트 버전이 함께 올라가면 안 된다.

  **플랫폼이 소유한 values 경로는 미리 표시하고, 건드리면 경고한다**(`internal/stack/domain/release_values.go`). Harbor 의 `externalURL`, GitLab 의 `global.psql`·`registry.storage`, PostgreSQL 의 `auth.existingSecret`, OIDC 블록 따위다 — 지우거나 바꾸면 스택이 조용히 깨지는데, 원인은 언제나 멀리 떨어져서 드러난다(`externalURL` 을 되돌리면 노드의 containerd 가 레지스트리 주소를 풀지 못해 배포된 앱이 ImagePullBackOff 에서 나오지 못한다). 막지는 않는다 — 전문가용 탈출구가 이 기능의 존재 이유다. 대신 무엇을 건드렸는지 적용 전에 반드시 보여 준다. 미리보기는 `helm upgrade --dry-run` 으로 렌더까지 검증하고 실제 적용될 values 를 함께 돌려준다.

  실제 클러스터에서 값을 바꿔 가며 검증하는 과정에서 **Helm SDK 의 함정 셋**을 만났고 셋 다 고쳤다. (1) 업그레이드가 실패하면 Helm 은 **실패한 리비전을 최신으로 남긴다** — `helm get values` 는 그 리비전을 돌려주므로 적용된 적 없는 값이 "현재 값" 으로 편집기에 뜨고, `override` 모드에서는 그 위에 병합까지 된다. 마지막 `deployed` 리비전을 읽는다. (2) Helm 은 릴리스에 차트를 저장할 때 **의존 서브차트를 직렬화하지 않는다**(`chart.Chart` 의 `Raw` 는 `json:"-"`, `dependencies` 는 비공개 필드다). 저장본을 그대로 재사용하면 bitnami `common` 에 기대는 PostgreSQL·MinIO·Harbor 가 전부 `no template "common.names.fullname"` 으로 깨진다 — 의존성이 없는 Grafana 만 통과해서 처음엔 멀쩡해 보였다. 저장본이 렌더 가능하면 그대로 쓰고, 의존성이 유실됐을 때만 **같은 버전으로** 다시 받아온다. (3) 기본 드라이런은 템플릿의 `lookup` 을 빈 값으로 만드는데, bitnami 차트들은 그 `lookup` 으로 기존 비밀번호 Secret 을 확인한 뒤 렌더를 거부한다 — 실제 적용은 되는데 **미리보기만 실패하는** 오답이 된다. `DryRunOption="server"`(읽기 전용)로 돌린다.

  미리보기에서 차트가 렌더되지 않는 것은 서버 오류가 아니라 편집 결과이므로 200 + `render_error` 로 돌려준다. 에러로 던지면 함께 계산해 둔 보호 경로 경고까지 사라져, 사용자는 무엇을 잘못 건드렸는지 알 길이 없어진다.

- **설정 변경의 이력과 감사** (`internal/shared/middleware/actor.go`, `internal/stack/adapter/handler/release_values_handler.go`): 적용 직전 설정이 `stack_config_versions` 에 스냅샷되어 기존 diff·롤백 경로로 되짚을 수 있고, `update_release_values` 감사 항목이 남는다. 신원을 푸는 자리를 `middleware.ActorFromContext` 하나로 모았다 — 핸들러들이 `X-User-ID` 헤더만 보고 있어서 **OIDC 모드에서는 감사 로그의 `user_id` 가 통째로 비었다**(신원이 헤더가 아니라 인증 미들웨어가 심은 컨텍스트로 오기 때문이다). 사용자 타입을 직접 참조하지 않고 필드 이름으로 읽어 모듈 경계를 넘지 않는다 — 같은 패키지의 rate limiter·org context 가 이미 쓰는 방식이다. **실패한 적용도 남긴다**: 성공만 기록하는 감사는 "누가 무엇을 시도했나" 에 답하지 못한다. 다만 남기는 것은 **건드린 키뿐이고 값은 남기지 않는다** — values 에는 사용자가 적어 넣은 자격증명이 들어갈 수 있고 감사 로그는 그보다 넓게 읽힌다(값 자체는 설정 이력에 남으므로 되짚을 수 있다). 오류 메시지는 500자에서 자른다: Kubernetes 의 패치 실패는 요청 본문 전체를 메시지에 담아 되돌려주는데 실측 한 건이 9.8KB 였다.

- **아이콘 체계 — 크기 4단계·상태 한 벌·타일 하나** (`web/DESIGN.md`, `web/src/components/ui/icon.ts`, `web/src/components/ui/status-icon.tsx`, `web/src/components/ui/icon-tile.tsx`): 아이콘 93종이 354곳에 쓰이는데 규칙이 없었다. 전수조사(AST)로 드러난 것은 세 가지다. (1) **크기가 12가지**로 흩어져 있었다 — 10·11·12·13·14·15·16·18·20·24·28·32px, 그중 13~16px 이 213곳이다. 13px 과 14px 은 눈으로 구분되지 않으니 규칙이 아니라 그때그때 고른 흔적이다. (2) **`strokeWidth` 를 지정한 곳이 0곳**이었다. lucide 는 24 격자에 stroke 2 로 그려지므로 `size` 만 줄이면 렌더 굵기가 `2 × (size/24)` 로 함께 줄어든다 — 12px 에서 1.0px, 28px 에서 2.33px. 크기를 고르는 순간 굵기가 딸려 변해서 작은 아이콘은 흐리고 큰 아이콘은 뭉툭했다. (3) **같은 뜻에 여러 글리프**가 동시에 쓰였다: 성공 하나에 `CheckCircle`·`CheckCircle2`·`Check` 셋(29곳), 진행중에 `Loader`·`Loader2`·`RefreshCw`·`CircleDashed` 넷, 차트에 `BarChart2`·`BarChart3`·`ChartNoAxesColumn` 셋. 고르는 자리가 화면마다 있었기 때문이다.

  이제 크기는 `xs 12 / sm 16 / md 20 / lg 28` 네 단계뿐이고 **굵기가 거기 딸려 온다**(2.25 / 2 / 1.75 / 1.5). 값은 DESIGN.md 의 `icon` 블록이 단일 출처이고 `generate-theme.mjs` 가 굽는다. 화면은 `iconProps('sm')` 으로 한 쌍을 함께 받는다 — `size` 만 집어 가면 굵기가 따라오지 않기 때문이다. 렌더 굵기를 완전히 같게 맞추지는 않았다: 12px 에서 stroke 3(렌더 1.5px)까지 올리면 톱니가 촘촘한 글리프(`Settings`)의 안쪽이 메워진다. 실제로 그려 보고 고른 값이다.

  상태 아이콘은 `status-icon.tsx` 한 곳이 DESIGN.md 의 표를 그대로 돌려준다. **여섯이 같은 원 실루엣을 쓰고 경고만 삼각형이다** — 상태가 한 벌로 읽히게 하려는 것이고, 경고는 그 벌에서 튀어나와야 하므로 유일하게 모양을 깬다(`CircleCheck` · `LoaderCircle` · `CircleDashed` · `CircleX` · `CircleMinus` · `Info` · `TriangleAlert`). lucide 의 `CheckCircle` 은 이름과 달리 체크가 원을 뚫고 나오는 변형이라 옆에 서는 `CircleX`·`CircleMinus` 와 실루엣이 어긋난다 — 담긴 형태는 `CircleCheck` 다. 표에서 **`Running` 을 `Success` 에서, `Pending` 을 `Warning` 에서 뗐다**: 설치·파이프라인 화면은 "도는 중"과 "끝남"을 반드시 구별해야 하고, 대기는 시간의 문제고 경고는 주의의 문제라 같은 색·같은 모양을 줄 이유가 없다. 상태색으로 `--color-primary` 는 쓰지 않는다 — CTA 의 색이라 얹으면 "도는 중"과 "누르세요"가 같은 파랑이 된다.

  아이콘에 바탕을 까는 타일도 하나로 모았다(`IconTile`). 개편 전에는 KPI 가 `h-9 w-9 rounded-lg`, 기능 카드가 `h-9 w-9 rounded-[10px]`, 제목 옆이 `--icon-size` 로 세 벌이었다. 색은 클래스가 아니라 인라인 `style` 로 토큰을 참조한다 — Tailwind 임의값은 소스 문자열을 스캔해 만들어지므로 토큰 이름을 조립하면 그 클래스가 생성되지 않고 색이 조용히 빠진다.


- **브랜드 마크와 그 생성기** (`docs/40_UI_UX/logo/emit.mjs`, `web/src/components/brand/`, `web/public/favicon.svg`): 브랜드가 놓이는 자리가 전부 임시값이었다 — 사이드바와 홈 히어로는 lucide 의 `Box` 아이콘, 로그인 카드는 금색 타일 위의 글자 "N", 파비콘은 프로젝트와 무관한 보라색 도형, 탭 제목은 `web`. 네 자리가 서로 다른 그림이라 같은 제품으로 보이지 않았다. 세잎 매듭(trefoil) 하나로 통일하고, 세 가닥에 쿠버네티스 파랑 → 인프라 보라 → 애플리케이션 청록을 흘렸다 — 세 층이 따로 놀지 않고 한 흐름으로 묶인다는 뜻이다. **도형은 손으로 그리지 않는다**: 매듭은 세 교차점에서 어느 가닥이 위인지가 일관되지 않으면 매듭이 아니라 그냥 겹친 선이 되는데, 그 판정을 눈으로 하면 반드시 틀린다. `emit.mjs` 가 매개변수식에서 점을 뽑고 자기교차점을 수치로 찾아 **파비콘 SVG 와 컴포넌트가 읽는 경로 데이터를 함께** 굽는다. 앱은 이 스크립트를 실행하지 않는다 — 좌표가 박힌 산출물만 쓴다. 아래로 지나가는 가닥을 끊는 간격은 좌표로 따로 계산하지 않고 **위 가닥과 같은 경로를 굵게 그은 마스크**로 낸다. 따로 계산하면 굵기를 고칠 때마다 간격이 위 가닥과 어긋나지만, 같은 경로에서 파생시키면 언제나 나란하다. 마크의 3색은 `web/DESIGN.md` 토큰이 **아니다** — 테마를 따라 회색이 되는 로고는 로고가 아니라 아이콘이다. 그래서 `src/components/brand/**` 만 hex 금지 규칙에서 면제했고(외부 도구 브랜드 색을 한 파일에 모아 둔 `tool-brand-colors.ts` 와 같은 이유), 색이 정해진 바탕 위에 얹어야 할 때를 위해 `tone="current"` 로 단색 한 붓이 되는 길을 열어 뒀다. **어두운 바탕용으로는 밝기만 올린 두 번째 벌을 함께 굽는다**: HSL 의 lightness 는 사람이 느끼는 밝기가 아니라서 파랑과 보라 사이를 HSL 로 이으면 중간이 양 끝보다 어두운 남색으로 꺼지는데(휘도 .176 → .071 → .118), 밝은 바탕에서는 그 구간이 오히려 또렷하지만 어두운 바탕에서는 대비가 2.1:1 까지 떨어져 매듭의 그쪽 절반이 배경에 잠긴다 — 청록 쪽은 7.3:1 이라 한 마크 안에서 3.5배가 벌어졌다. 다크 벌은 색상·채도를 그대로 두고 목표에 못 미치는 색만 lightness 를 이분법으로 올려 `--color-surface-base` 기준 4.5:1 을 보장한다(편차 1.81배). 파랑·청록은 거의 그대로이고 보라만 `#6b3fd4` → `#8663dc` 로 올라간다. 바탕을 판별하는 신호는 두 곳이 다르다 — 앱은 `theme-store` 를 읽고(사용자가 OS 와 무관하게 테마를 고르므로 `prefers-color-scheme` 을 쓰면 강제로 라이트를 켠 사용자에게 어긋난다), React 밖의 독립 문서인 파비콘은 브라우저 크롬이 OS 를 따르므로 SVG 안에 `prefers-color-scheme` 규칙을 넣었다. 대비 약속은 테스트가 `tokens.generated.css` 의 실제 바탕 토큰을 읽어 검사한다 — 바탕이 밝아지면 마크만 조용히 과하게 밝은 채로 남기 때문이다. 홈 히어로에서는 금색 타일을 없앴다 — 마크가 스스로 3색을 가지므로 금색 바탕에 얹으면 색이 싸우고, 바로 아래 제목이 이미 이름을 말한다. 파비콘은 번들을 타지 않는 정적 파일이라 컴포넌트와 따로 노는데, 한쪽만 다시 굽고 커밋하는 사고는 테스트가 경로 대조로 막는다. 한 화면에 마크가 둘 이상 놓일 때 mask id 가 겹쳐 한쪽이 통째로 사라지는 것도 `useId` 로 막고 테스트로 고정했다.

- **배포된 애플리케이션의 실시간 자원 그래프와 컨테이너 로그** (`internal/stack/adapter/handler/workloads.go`, `internal/stack/adapter/handler/workload_logs.go`, `web/src/features/observability/components/app-runtime-panels.tsx`): CI/CD 로 배포한 앱은 "Running" 이라는 상태 문자열뿐이었다 — 그것만으로는 파드가 메모리 한계에 붙어 있는지 놀고 있는지, 무엇을 하다 죽었는지 알 수 없어 결국 `kubectl` 로 넘어가게 된다. `/workloads` 가 metrics-server 에서 파드별 사용량을 함께 읽고, 새로 만든 `GET /stacks/:id/workloads/logs` 가 스택 라벨로 찾은 파드들의 컨테이너 로그를 타임스탬프로 섞어 준다(파드별로 나누면 요청이 어느 파드로 갔는지를 사람이 맞춰 봐야 한다 — `kubectl logs -l` 이 섞는 이유와 같다). 백엔드는 "지금" 만 주므로 폴링(5초) 결과를 화면에서 쌓아 시계열을 만든다. **값을 못 읽은 시점은 0 이 아니라 선을 끊는다** — metrics-server 는 선택 설치라 없는 클러스터가 정상인데 0 으로 이으면 선이 바닥을 기어 "안 쓰는 앱" 으로 읽힌다. 모니터링 대시보드(스택 단위)와 CI/CD 목록 상세(파이프라인 단위)가 같은 컴포넌트를 쓰고 보는 범위만 좁힌다.

- **스택 상세의 Workloads 탭** (`web/src/features/stack/components/stack-workloads-tab.tsx`): "상세 설치 카드는 숨김 처리되었습니다" 라는 안내만 있던 자리에 실제 파드 목록(이름·도구·상태·재시작·CPU·메모리·노드)을 넣었다. 조회는 스택별로 동적이다.

- **배포 매니페스트에 스택·CI/CD 템플릿 라벨** (`internal/cicd/adapter/scaffold/renderer.go`): 배포된 워크로드가 어느 스택·어느 템플릿에서 나왔는지 클러스터만 보고 알 수 있어야 한다. 네임스페이스로는 판별할 수 없다 — 파이프라인이 `default` 에 깔 수도 있고 여러 스택이 한 네임스페이스를 공유할 수도 있다. `nullus.io/stack-id` 와 `nullus.io/cicd-template-id` 를 Deployment·파드 템플릿·Service 에 붙인다. 라벨 값은 항상 id 다 — 이름("Nullus Sample App — Backend")은 공백과 em dash 때문에 라벨 값으로 유효하지 않고, 바뀌면 이미 떠 있는 파드와 어긋난다.


- **디자인 단일 출처 `web/DESIGN.md` 와 토큰 파생 파이프라인** (`web/DESIGN.md`, `web/scripts/generate-theme.mjs`, `web/src/theme/`): 색·타입·간격·모양·깊이의 값을 고칠 곳이 한 곳도 아니었다 — 문서(`docs/40_UI_UX/Nullus_디자인시스템.md`)와 `index.css` 가 서로 다른 값을 갖고 있었고(문서는 라이트 보더를 `#e2e8f0`, 구현은 `#1f2937`), 정작 화면은 둘 다 무시하고 TSX 에 색을 직접 박고 있었다(hex 767곳 + rgba 750곳). 이제 [google-labs-code/design.md](https://github.com/google-labs-code/design.md) 스펙을 따르는 `web/DESIGN.md` 가 유일한 출처이고 `npm run theme:generate` 가 거기서 MUI 테마·Tailwind 토큰·AG Grid 테마를 굽는다. 런타임에 `--mui-palette-*` 를 참조하지 않고 빌드 시점에 굽는 이유는 `index.css` 가 JS 보다 먼저 로드되기 때문이다 — 의존하면 첫 페인트에서 값이 비어 색이 무너진다. CI 가 세 가지를 막는다: 생성물 신선도(`npm run theme:check`), DESIGN.md 유효성(`@google/design.md lint`), 토큰 대비 AA(`contrast-audit.test.ts` 45건). Tailwind v4 와는 `@layer theme, base, mui, components, utilities` 순서 + `StyledEngineProvider enableCssLayer` + `@theme inline` 로 붙였다 — 순서를 선언하지 않으면 MUI 의 emotion 런타임 주입이 Tailwind 유틸리티를 덮어쓴다.

- **화면 정보 인벤토리 대조와 시각 회귀 게이트** (`web/scripts/extract-ui-inventory.mjs`, `web/e2e/visual/screens.spec.ts`, `.github/workflows/ci.yml`): UI 를 대규모로 손볼 때 필드·컬럼·라벨이 조용히 사라지는 것을 막는다. 전자는 TypeScript AST 로 각 화면의 i18n 키·표시 문자열·표 컬럼·라벨을 뽑아 스냅샷과 대조한다(스타일은 의도적으로 추적하지 않는다 — 그건 바뀌어야 하는 것이다). 판정 기준은 "이 문자열이 소스 어딘가에 아직 있는가" 라서 파일과 필드 종류를 넘나들며 찾는다 — 컴포넌트 추출이나 하드코딩 라벨을 `t()` 폴백으로 옮기는 리팩터링을 막지 않는다. 후자는 화면 28개 × 두 테마 = 58장을 고정한다. 로그인이 프론트엔드 목 인증이라 백엔드 없이 돌고, `/api/v1/*` 를 빈 응답으로 스텁해 빈 상태까지 렌더한다. 스텁 경로를 정확히 맞춰야 한다 — `**/api/**` 같은 글롭은 Vite 가 서빙하는 소스 모듈(`/src/features/admin/api/*.ts`)까지 가로채 lazy 라우트를 깨뜨린다.

- **GitHub 스택에서 파이프라인 프로비저닝 지원** (`internal/cicd/adapter/github/`, `internal/cicd/adapter/provisioning/bundle_factory.go`): `github-argocd-v1` 템플릿은 예전부터 설치는 됐지만 파이프라인을 만들 수 없었다 — 번들 팩토리가 self-hosted GitLab 이 아니면 그 자리에서 거절했기 때문이다. 이제 소스 저장소 도구에 따라 GitLab/GitHub 어댑터를 골라 조립한다. GitHub 은 SaaS 라 GitLab 과 두 가지가 근본적으로 다르다. 하나, Organization 을 API 로 만들 수 없어 `EnsureGroup` 은 존재 확인만 하고 없으면 "먼저 만들라"고 끊는다(개인 계정이면 `POST /user/repos` 로 간다). 둘, 리포 범위 토큰 API 가 없어 워크플로는 내장 `GITHUB_TOKEN`(`contents: write`)으로 매니페스트를 되쓰고, Argo CD·이미지 pull 인증에는 조직 PAT 를 재사용한다. 스캐폴딩은 `.github/workflows/nullus-ci.yml` 로 나가며 dind 배관과 `[skip ci]` 마커가 없다 — 호스티드 러너에는 Docker 데몬이 이미 있고, `GITHUB_TOKEN` 으로 만든 push 는 워크플로를 재트리거하지 않는다. Actions 시크릿은 평문을 받지 않으므로 리포 공개키로 sealed box 암호화해서 올린다. PAT 와 organization·API 주소는 `token_sources`(provider=`github`, metadata 의 `owner`/`api_base_url`)에서 읽는다.

- **설치 마법사에서 GitHub 연동 정보를 입력** (`web/.../stack-install-page.tsx`, `internal/stack/usecase/token_source_inputs.go`): 소스 저장소로 GitHub 을 고르면 Organization·API 주소·PAT 입력이 나타난다. **PAT 는 스택 구성에 저장하지 않는다** — `stacks.config` 는 평문 JSONB 로 저장되고 조회 API 로 다시 내려오므로, 토큰을 넣으면 스택을 볼 수 있는 누구에게나 노출된다. 대신 배포 요청 본문(`source_control.personal_access_token`)으로만 흘려보내고, 설치가 끝나는 시점에 그 스택의 OpenBao 로 옮긴다(`kv/nullus/{env}/{org}/cicd/github/api-token`). Organization 은 비밀이 아니라서 구성에 남고 `token_sources.metadata` 로 전달된다 — 토큰만으로는 어느 org 에 리포를 만들지 알 수 없기 때문이다. 재시도·이어하기도 같은 본문을 받는다: 첫 설치가 등록 직전에 실패하면 OpenBao 에 아무것도 없어, 여기서 다시 받지 않으면 복구할 방법이 없다. 경로 문자열은 쓰는 쪽(stack)과 읽는 쪽(cicd)이 다른 모듈이라 `internal/shared/secrets/paths.go` 로 단일화했다 — 한쪽만 바뀌면 컴파일은 통과하고 파이프라인 생성에서만 "등록된 PAT 가 없다" 로 드러난다. 이 등록은 `authentication.provider` 선택과 **무관하게** 일어난다: 시크릿 평면(OpenBao)은 그 값과 상관없이 항상 설치되는데(PostgreSQL·MinIO 가 `provisioning_secrets` 가 만든 Secret 을 참조한다) 마법사 기본값은 `provider=''` 라, 회전 대상 항목과 같은 게이트에 두면 사용자가 입력한 토큰이 조용히 사라진다 — 등록 실패가 아니라 "등록할 것이 없음" 이라 설치 로그에 경고도 남지 않는다. 반대로 회전 대상 항목은 종전 조건을 유지한다. 그쪽은 회전 컨트롤러가 값을 채우는 빈 경로라 범위를 넓히면 영영 채워지지 않는 행만 늘어난다.

- **GHCR 을 컨테이너 레지스트리 선택지로 추가** (`internal/cicd/adapter/registry/resolver.go`): 다른 레지스트리와 달리 사용자가 등록할 자격증명이 없다 — GitHub Actions 잡이 `packages: write` 권한의 내장 토큰으로 자기 리포 패키지에 push 할 수 있기 때문이다. 경로는 항상 소문자로 만든다. GHCR 은 대문자가 섞인 경로를 거부하는데 그 오류가 권한 문제처럼 보여 원인을 찾기 어렵다.

- **플랫폼 도구 상태를 실측으로 채우고 모니터링 화면에 노출** (`internal/observability/adapter/toolhealth/`, `web/.../platform-tool-health.tsx`): `/observability/dashboard` 의 `tool_health` 는 지금까지 죽은 필드였다 — 프로덕션 경로인 Prometheus 리포지토리는 목록을 아예 채우지 않았고, Prometheus 미설정 시 폴백만 하드코딩된 가짜 값(Harbor 는 늘 `running`, Nexus 는 아예 없음)을 돌려줬으며, 이 값을 그리는 화면도 없었다. 이제 설치된 스택의 실제 파드에서 상태를 뽑는다. 같은 도구가 여러 스택에 있으면 한 줄로 합치고 가장 나쁜 상태를 남긴다. 실측 조회에 실패하면 시뮬레이션 값으로 되돌아가지 않고 목록을 비운다 — 죽은 도구가 `running` 으로 보이는 것이 가장 나쁜 오답이기 때문이다. 화면은 Monitoring 페이지 상단 카드로, 클러스터·스택 선택과 무관하게 항상 보인다.

- **파이프라인 삭제 시 부수 리소스를 골라서 함께 정리** (`internal/cicd/usecase/delete_pipeline.go`, `web/.../delete-pipeline-dialog.tsx`): 지금까지 파이프라인 삭제는 `DELETE FROM pipelines` 한 줄이 전부였다. Argo CD Application 이 고아로 남아 계속 동기화하므로 **목록에서는 사라졌는데 앱은 계속 돌았고**, 저장소·이미지도 그대로 남았다. 이제 확인 대화상자에서 클러스터 리소스·컨테이너 이미지·소스 저장소를 각각 고른다. 셋 다 기본은 꺼짐이다 — 종전 동작을 유지하고, 되돌릴 수 없는 일과 서비스가 멈추는 일은 명시적으로 요청받는다. 저장소를 고르면 이름을 그대로 입력해야 확인 버튼이 열린다. 클러스터 정리는 Application 에 `resources-finalizer.argocd.argoproj.io` 를 붙인 뒤 삭제해 Argo CD 가 워크로드까지 걷어내게 한다 — 생성 시점에 넣지 않는 이유는 그러면 Application 을 손으로 지울 때도 항상 배포가 함께 사라지기 때문이다. 요청한 삭제가 하나라도 실패하면 레코드를 남긴다. 레코드가 사라지면 목록에서 안 보이는데 리소스는 남아 다시 시도할 방법조차 없어진다. 이미지 삭제 수단이 없는 레지스트리(Harbor·Nexus)는 조용히 건너뛰지 않고 `IMAGE_DELETION_UNSUPPORTED` 로 끊는다 — 넘어가면 사용자는 지워진 줄 안다. 공용 `common` 저장소는 여러 앱이 공유하므로 대상이 아니다.

### Changed

- **PR 컨벤션 모듈 화이트리스트에 `cli` 를 추가한다** (`.github/workflows/lint-review.yml`, `CLAUDE.md`): CLI+MCP 트랙 착수(구현 백로그 0-5)에 따라 `cmd/nullus`·`internal/cli`·`pkg/nullusclient`·MCP 서버 작업이 쓸 모듈이 필요해졌다. 컨벤션 문서(§1.3)와 강제 장치(PR Convention Check)를 함께 맞춘다 — 문서만 바꾸고 CI 를 안 바꾸면 규칙이 둘로 갈라진다.

- **템플릿 편집 모달을 설치 마법사와 같은 구조로 바꾼다** (`web/src/features/stack/components/template-tool-editor.tsx`, `web/src/components/ui/modal.tsx`): 같은 일(스택을 이루는 OSS 고르기)을 하는 두 화면이 서로 다르게 생겨 있었다. 편집 모달은 섹션이 아코디언으로 세로로 쌓이고 그 안에 한 줄짜리 6열 그리드가 들어 있었는데, 카테고리 칸이 `0.7fr` 고정이라 "Package Registry"·"Source Repository" 가 두 줄로 접혔고, **고를 수 있는 도구는 좁은 `<select>` 안에 갇혀 열어 보기 전에는 무엇이 있는지 알 수 없었다.** 이제 섹션이 탭으로 갈리고 탭 안에서 도구가 전폭 카드로 펼쳐진다 — 설치 마법사의 `ToolSelector` 와 같은 읽는 순서다. 마법사와 다른 것은 버전뿐이다: 템플릿은 helm/app 버전을 함께 pin 해야 하므로 그 둘은 카드 아래 '상세' 줄로 내리고 적용은 명시적 버튼으로 남긴다(관리자가 버전을 타이핑하는 도중에 저장이 일어나면 안 된다). 모달에 `size="xl"`(1080) 을 더했다 — 기존 `wide`(800) 를 키우지 않은 이유는 그 값을 쓰는 자리가 열 곳이 넘고 대부분은 폼 두 칸짜리라 넓히면 오히려 휑해지기 때문이다.

  **편집을 열 때 선택이 반쪽만 살아 있었다.** 화면에는 템플릿의 도구가 골라진 채로 떴지만 그것은 "적용된 값"이 draft 를 이기게 해 둔 결과였고, 그 대가로 **이미 템플릿에 담긴 카테고리는 다른 도구를 눌러도 선택이 움직이지 않았다** — `<select>` 시절부터 있던 것이 카드로 바뀌며 드러났다. 이제 모달을 열 때 draft 에 템플릿 값을 심고 draft 를 단일 출처로 쓴다. 초기 선택은 그대로이고 클릭이 즉시 반영된다.

  도구 설명은 **id 가 한 제품만 가리킬 때만** 붙인다. 문구 키가 `stackAddTools.tools.<id>` 하나뿐인데 GitLab 은 소스 저장소이자 패키지 레지스트리라, id 로 찾으면 "GitLab Package Registry" 밑에 "GitLab source code management" 가 붙는다(실제로 그렇게 떴다). 이름이 정확히 맞아도 부족하다 — 문구는 `t()` 로 읽고 그 키가 id 기반이라 번역이 있는 한 언제나 엉뚱한 쪽이 이긴다. 설명이 빠지는 항목이 생기지만 틀린 설명보다 낫다. 제대로 고치려면 키를 (카테고리, id) 쌍으로 나눠야 하고 그때는 설치 마법사도 함께 고쳐야 한다 — **그 화면에도 같은 오표기가 남아 있다.**

- **스택 상세 Config 탭을 좌우 2단으로 바꾼다** (`web/src/features/stack/components/stack-config-tab.tsx`): 릴리스 선택이 가로로 깔려 있어 OSS 가 열댓 개인 스택에서는 그것만으로 패널 위쪽 절반을 먹었고, 정작 편집기는 바깥 스크롤 아래로 밀려났다 — 설정을 한 줄 고치려면 매번 스크롤을 내려야 했다. 릴리스를 왼쪽 레일(240px)로 세우고 오른쪽을 편집기에 준다. 레일 너비는 가장 긴 이름(`kube-prometheus-stack`)에 맞췄고 이름은 자르지 않는다 — 잘리면 어느 OSS 인지가 사라진다. 좁은 화면에서는 레일이 위로 올라오므로 여러 열로 눕히고 높이를 묶는다.

  **탭이 패널 높이를 그대로 채우고 남는 높이는 편집기가 전부 가져간다**(고정 440px 폐기). 세로를 되찾은 만큼 바깥 스크롤이 사라진다. 다만 편집기에 최소 높이를 둔다 — 화면이 아주 낮을 때 편집기를 짜부라뜨리는 것보다 바깥이 스크롤되는 편이 낫다. 목록과 미리보기는 자기 안에서만 스크롤한다: 어느 쪽이든 바깥으로 넘치면 편집기가 밀려 원래 문제로 돌아간다. `min-h-0` 이 빠지면 flex 자식이 제 콘텐츠 높이 아래로 줄지 못해 목록이 레일 밖으로 흐르는데, 실제로 한 번 밟고 브라우저에서 높이를 재서 찾았다.

- **`github-argocd-v1` 호환성 매트릭스를 verified 로 올린다** (`internal/stack/adapter/repository/memory_compatibility.go`, `db/migrations/000066_github_stack_verified.up.sql`): 출하되는 여섯 매트릭스 중 이것만 `untested` 로 남아 있었다. 실패 지점이 나머지와 다르기 때문이다 — 소스·CI·레지스트리가 전부 클러스터 밖이고, 파이프라인 프로비저닝이 GitLab 이 아니라 GitHub 어댑터(`internal/cicd/adapter/github/`)를 탄다. 그 경로를 확인해 verified 로 올린다. 설치 전 검사에서 둘이 달라진다: `MATRIX_UNTESTED` 경고가 사라져 판정이 warn(70) → pass(100) 가 되고 배포에 명시적 ack 가 필요 없어지며, 아키텍처 불일치의 처리가 warn 유지에서 fail 로 뒤집힌다(이 조합의 도구는 전부 amd64+arm64 라 실제로 걸리는 것은 그 둘이 아닌 노드가 섞였을 때뿐이고, 그때는 막는 쪽이 맞다). Tier 도 stable 로 함께 올린다 — 000041 이 세운 "verified 매트릭스는 stable" 규칙을 유지하기 위해서고, MinIO·Argo CD·Prometheus·Grafana 는 같은 차트를 같은 버전으로 설치하면서 여기서만 beta 로 남을 이유가 없다.

  **게이트의 warn 분기 테스트를 전용 행렬로 옮겼다** (`deploy_handler_compat_test.go`, `retry_handler_test.go`). 그 분기를 `github-argocd-v1` 로 시험하고 있어서, 이 조합이 verified 로 올라가는 순간 게이트 로직은 그대로인데 테스트 다섯 개가 함께 죽었다. 출하되는 Golden Path 를 빌려 쓰면 그 조합의 검증 상태가 바뀔 때마다 관계없는 테스트가 깨진다 — 시드 데이터 모양에서 떼어 놓는다. (usecase 쪽은 이미 같은 이유로 전용 행렬을 쓰고 있었다.)

- **메인 화면의 지원 OSS 목록을 실제 배선이 있는 것으로 좁힌다** (`web/src/features/home/utils/support-tools.ts`): 목록의 출처가 설치 마법사의 선택지여서 23개가 전부 떴는데, 그중 Gitea·Jenkins·Flux CD·Spinnaker·JFrog·Docker Hub·Thanos·VictoriaMetrics·OpenSearch Dashboards 는 **고를 수는 있지만 배포해도 아무것도 설치되지 않는다** — helm 단계 카탈로그에도, `resolveChartSpecForStep` 의 차트 분기에도 없다. 프론트의 `TOOL_HELM_META` 에 차트 이름만 적혀 있어 지원하는 것처럼 보였을 뿐이다(`docker-hub` 의 `dockerhub/proxy-cache` 는 실재하지 않는 이름이다). 이제 기준은 "설치되거나, 클러스터 밖이지만 연동 구현체가 있거나" 이고 15장이 남는다. 테스트의 방향도 뒤집었다 — 예전 규칙("마법사의 모든 선택지가 카드여야 한다")이 바로 이 상태를 만든 원인이었다. 이제 마법사 선택지는 **카드이거나 `NOT_INSTALLABLE` 에 이유와 함께 선언되어 있거나** 둘 중 하나여야 통과한다: 새 OSS 가 조용히 빠지는 것도, 배선 없는 도구가 조용히 "지원" 으로 붙는 것도 막는다.

- **아이콘을 기본적으로 읽는 도구에서 숨긴다** (`web/src/components/ui/icon.ts`): 아이콘 314곳 중 `aria-label` 을 가진 것이 **0곳**이었다. lucide 는 아무 것도 붙이지 않은 `<svg>` 를 내보내므로 이름 없는 그래픽 300여 개가 그대로 읽혔다 — 화면을 소리로 듣는 사람에게는 잡음이다. 거의 모든 자리에서 아이콘은 옆 글자를 거드는 장식이고 아이콘만 있는 버튼은 버튼 쪽에 이름이 붙으므로, `iconProps()` 가 `aria-hidden` 을 기본으로 준다. 아이콘이 홀로 뜻을 지는 자리만 `StatusIcon` 의 `label` 로 이름을 준다. 진짜 이름이 없던 아이콘 전용 버튼 5곳에는 `aria-label` 을 붙였다(AST 로 훑어 찾았다 — 정규식으로 보면 `{t(...)}` 를 글자로 세지 못해 오탐이 난다).

- **사이드바 메뉴 아이콘의 뜻을 바로잡고 스택/CI/CD 를 구별한다** (`web/src/components/layout/nav-model.tsx`): 크기·굵기를 통일하는 것과 **어떤 글리프가 그 메뉴를 뜻하는지**는 다른 문제다. 메뉴 22개를 다시 보니 8곳이 어긋나 있었다. 같은 그룹 안에서 겹친 것 — 스택 버전과 스택 버전 관리가 둘 다 `Shield`, 조직이 "관리" 그룹 헤더와 같은 `Settings`, 모니터링 대시보드가 "관측성" 헤더와 같은 `ChartColumn`(그룹을 접으면 구분되지 않는다). 뜻이 틀린 것 — **알림 이력이 `BellOff`** 였는데 그건 "알림 끔" 이고, 스택 이력·CI/CD 이력이 둘 다 `History` 인데 여기만 어긋났다. **알려진 이슈는 `TriangleAlert`** 라 경고 *상태* 글리프와 같은 모양이어서 상태로 오해됐다(`Bug` 로 바꾸면서 래칫 예외도 하나 사라졌다). 스택 버전의 `Shield` 는 보안으로 읽혀 `Tag` 로, 호환성 매트릭스를 다루는 스택 버전 관리만 `ShieldCheck` 로 남겼다.

  **템플릿·목록은 스택과 CI/CD 가 같은 글리프를 쓰고 있어 갈랐다**: CI/CD 템플릿은 `FileCode2`(파이프라인 템플릿은 실제로 워크플로 정의 파일이고, 이미 CI/CD 화면들이 그 뜻으로 쓰고 있다), CI/CD 목록은 `Workflow`(파이프라인은 줄이 아니라 흐름이다). 기준은 **아이콘이 그 화면의 '대상'을 그린다** 는 것이고, 스택 쪽이 기본형을 갖고 CI/CD 가 도메인 고유 글리프를 갖는다. 같은 이유로 이력 3곳은 `History` 로 남는다 — 셋 다 대상이 시간이다. `Layers` 는 후보에서 뺐다. 모니터링이 "파이프라인 수" 에 이미 쓰고 있어 뜻이 겹친다.
- **화면이 각자 들고 있던 상태→아이콘 표를 레지스트리로 걷어낸다** (`web/src/features/admin/pages/cluster-page.tsx`, `web/src/features/observability/components/monitoring-chart-widgets.tsx`): 앱을 실제로 띄워 보고 드러났다 — `StatusBadge` 를 쓰지 않는 화면들이 자기 `STATUS_CONFIG` 를 들고 있어서, 레지스트리를 세워도 거기만 옛 매핑으로 남았다. 클러스터 관리 화면은 **대기가 시계(`Clock`)**, 연결 불가와 인증 실패가 둘 다 `CircleAlert` 였고, 도구 상태 카드는 **경고가 원(`CircleAlert`)** 이었다 — 다른 화면에서는 각각 `CircleDashed` · `TriangleAlert` · `CircleX` 다. 이제 두 화면 모두 tone 만 정하고 글리프와 색은 레지스트리가 준다. 앞으로의 드리프트는 **래칫 테스트**가 막는다: 상태 전용 글리프를 새로 import 하는 파일이 생기면 실패하고, 기존 16곳은 목록에 적어 두되 그 목록이 낡으면(이미 옮겼는데 안 지웠으면) 그것도 실패한다. 목록에 남는 것 중 일부는 상태가 아니라 영영 남는다 — `nav-model` 의 `TriangleAlert` 는 "Known Issues" 메뉴 아이콘이고, `confirm-dialog` 의 것은 파괴적 동작 경고다.

- **Tailwind 기본 팔레트 직접 사용을 토큰으로 옮기고 클래스명 우회를 막는다** (`web/src/features/observability/`, `web/eslint.config.js`): `text-emerald-400` · `bg-amber-500/15` 처럼 팔레트를 직접 쓴 곳이 17곳 있었다. 그 초록은 `--color-success` 와 다른 값이라 **같은 "정상"이 화면마다 다른 초록**이었다. hex 금지 규칙이 이걸 못 잡은 이유는 클래스명이 그냥 문자열이기 때문이다. 전부 토큰으로 옮기고, 팔레트 클래스와 숫자 아이콘 크기를 각각 막는 `no-restricted-syntax` 규칙을 추가했다(둘 다 실제로 걸리는지 확인했다). 로고 `NullusMark` 는 크기 규칙에서 뺀다 — 로고는 아이콘이 아니라서 자리마다 크기가 따로 정해진다(로그인 52px, 홈 히어로 80px).

- **화면 정보 인벤토리 스냅샷 갱신** (`web/e2e/inventory/ui-inventory.json`, `docs/40_UI_UX/화면_정보_인벤토리.md`): 로그인 카드의 임시 로고였던 글자 "N" 이 마크로 바뀌면서 게이트에 걸렸다. 다시 구우면서 **이번 브랜치와 무관한 드리프트 2건이 함께 흡수됐다** — 스냅샷이 직전 개편(#134) 이후로 갱신되지 않아 이미 어긋나 있던 것이라 남겨 둘 수가 없었다. (1) `monitoring-cicd-view.tsx` 의 안내 문구와 라이브 패널 항목들은 `app-runtime-panels.tsx` 로 컴포넌트가 분리되면서 옮겨 간 것이다 — 화면에는 그대로 나온다(추출기가 지역 문자열 객체의 값은 훑지 않아 유실로 잡혔다). (2) `stack-history-page.tsx` 는 Stack Name·Cluster 컬럼과 `stackHistoryPage.table.stackName` 키를 실제로 잃었다. 페이지가 스택을 드롭다운으로 고르는 형태라 행마다 스택 이름을 반복할 이유는 없어 보이지만, **이 브랜치가 판단할 일이 아니므로 의도된 제거인지는 확인이 필요하다.**

- **호환성 매트릭스의 기준선을 외부 프로젝트에서 실제 설치 경로로 이관** (`internal/stack/domain/connection.go`, `db/migrations/000062_compat_baseline_matches_install.up.sql`): 매트릭스는 Pre-Deploy Gate 에서 "검증된 조합" 으로 화면에 뜨는데, 그 값이 실제로 깔리는 버전과 갈라져 있었다(GitLab 9.5.1 vs 8.7.2, Argo CD 6.8.0 vs 7.7.16, Prometheus 67.0.0 vs 69.3.0, Grafana 8.5.0 vs 8.9.0, MinIO 5.2.0 vs 5.4.0). 원인은 기준선을 외부 프로젝트 Narwhal(`dasomel/narwhal`)의 `VERSIONS.md` 에 둔 것이다 — Nullus 의 설치 경로가 독자적으로 올라가면서 따라갈 이유가 사라졌는데 값만 남았다. Harbor·Nexus 만 어긋나지 않았는데 그 둘만 `domain` 상수를 참조했기 때문이다. 이제 출처는 `domain` 상수 하나이고 차트 스펙과 매트릭스가 같은 상수를 본다. 드리프트 테스트를 클러스터에 설치되는 전 도구로 넓혔고(2건 → 11건), 매트릭스 테스트도 리터럴 대신 상수를 참조하게 해 세 번째 출처가 생기지 않게 했다. Prometheus 의 app 버전만 차트 `appVersion` 을 그대로 쓰지 않는다 — 그 값은 prometheus-operator 버전이라 화면에 오퍼레이터 버전이 Prometheus 인 양 뜬다. 화면 문구에서도 외부 프로젝트 이름을 뺐다.

- **셀렉트 펼침 목록을 브라우저 기본에서 테마 목록으로** (`web/src/components/ui/select.tsx`): `NativeSelect` 는 진짜 `<select>` 라 펼친 목록이 OS 위젯이었다 — 다크 테마에서 흰 목록이 떴다. MUI `Select`(포털 Menu)로 바꾸면서 `<option>`/`<optgroup>` 을 `MenuItem`/`ListSubheader` 로 변환하는 어댑터를 유지해 소비자 코드를 그대로 뒀다. react-hook-form `register()` 는 DOM `.value` 를 직접 쓰므로 `reset()` 후 표시가 조용히 어긋난다 — 6곳을 `Controller` 로 옮겼다. 이름이 더 이상 네이티브가 아니게 되어 `Select` 로 바꿨다.

- **파이프라인 토폴로지를 역할별 스테이지 레일로** (`web/src/features/stack/components/pipeline-topology.tsx`): 도구를 나열하던 그림을 스테이지 레일 + 로고 형태로 바꾸고, Artifacts 를 용도(소스·패키지·이미지·스토리지)별로 분리했다. GitLab 처럼 한 도구가 세 역할을 겸하면 `shared` 로 묶어 한 번만 그린다. 모니터링 대시보드에 있던 "플랫폼 도구 상태" 카드를 걷어내고 그 정보를 이 그림 안에 넣었다 — 배치와 동작을 같은 그림에서 읽는 편이 낫고, 그 카드는 클러스터·스택을 고르기도 전에 떠 있어 "선택해서 시작하라" 는 화면 흐름과 어긋났다.

- **화면 껍데기와 제목을 뷰포트에 고정** (`web/src/app/layout.tsx`, `web/src/components/layout/page-header.tsx`): 본문을 스크롤해도 사이드바와 화면 제목이 제자리에 있다. 사이드바는 본문 길이를 따라 늘어나 로그아웃 줄이 화면 밖으로 밀려 있었다(1938px). 제목은 `position: sticky` 로 고정하되 본문이 그 위로 스쳐 지나가지 않게 배경을 full-bleed 로 깔았고, 스크롤 컨테이너의 `padding-top` 을 걷었다 — `top: 0` 은 콘텐츠 박스를 기준으로 붙으므로 패딩이 남아 있으면 그만큼 틈이 생긴다. 상단 경로도 `상위메뉴 › 하위메뉴` 로 바꿨다.

- **공용 UI 프리미티브 6종의 내부를 MUI 로 교체** (`web/src/components/ui/`): Button·Input·NativeSelect·Skeleton·Modal·Card 를 MUI v9 로 바꿨다. **파일 경로·export 이름·prop 시그니처를 그대로 둔 어댑터 방식**이라 28개 화면 18,823 LOC 을 한 줄도 고치지 않고 Button 124곳·Input 95곳·Modal 11곳이 한 번에 통일됐다. 색은 전부 토큰을 참조해 테마 전환에 따라간다 — 이전 구현은 `#a5b4fc`·`#f87171` 같은 다크 기준 hex 를 박아서 라이트 테마에서 1.91:1 까지 무너졌다. Select 가 아니라 **NativeSelect** 를 쓴 이유는 MUI `Select` 가 진짜 `<select>` 대신 listbox 를 렌더해서 소비자가 넘기는 `<option>` children 과 테스트의 `getByRole('combobox')`·`fireEvent.change` 가 전부 깨지기 때문이다. Modal 은 손으로 만든 포커스 트랩 ~70줄을 지웠다(MUI Modal 이 첫 요소 포커스·Tab 순환·닫힐 때 복원·Esc·스크롤 락을 모두 한다). 다만 `if (!open) return null` 로 즉시 언마운트하는 동작은 유지했다 — 이전 구현에 퇴장 애니메이션이 없었고 소비자 테스트 3곳이 그 동기적 제거에 의존한다(Cancel 클릭 직후 `queryByText(...).not.toBeInTheDocument()`). MUI 전환에 맡기면 전환 시간만큼 DOM 에 남아 그 계약이 깨진다.

- **배포 이력의 행 확장을 좌우 분할 상세로 대체** (`web/src/features/cicd/pages/cicd-history-page.tsx`, `web/src/components/shared/data-table.tsx`): 행을 펼쳐 보여주던 상세 패널의 6개 필드가 **메인 테이블 컬럼과 완전히 같았다** — 같은 행을 세로로 다시 그린 것이라 새 정보가 0 이었다. 게다가 행 확장은 28개 화면 중 이 한 곳뿐인 일회성 패턴인데, 좌우 분할 상세는 `list-detail-panel` 로 컴포넌트화돼 3화면이 쓴다. 이제 행을 선택하면 표 **오른쪽**에 상세가 뜬다 — 처음에는 표 아래에 두었다가 좌우로 옮겼다. 아래로 펼치면 행을 고를 때마다 표가 밀려 내려가 방금 고른 행을 잃고, 배포가 몇 건뿐일 때는 그 아래로 화면 절반이 빈 채 남는다. 선택 행이 필터 결과에서 빠지면 상세도 함께 사라진다 — 목록에 없는 항목의 상세가 남아 있으면 안 된다. `DataTable` 에서 아무도 쓰지 않게 된 `expandedRowId`/`renderExpanded` prop 을 제거했다. 실제 하위 엔티티(배포 단계 `steps`)는 `GET /cicd/deployments/{id}` 에 이미 있지만 그걸 붙이는 것은 기능 추가라 별 티켓으로 분리했다.

- **테마 소유권을 theme-store 하나로 통일** (`web/src/theme/theme-sync.tsx`, `web/src/stores/theme-store.ts`): MUI 테마에 `cssVariables` + `colorSchemeSelector: '[data-theme=%s]'` 를 주면 MUI 가 `<html data-theme>` 를 직접 관리한다. 그런데 이 앱은 이미 zustand `theme-store` 가 같은 속성을 쓰고 있어서, **MUI 의 `defaultMode` 가 스토어 값을 덮어써 라이트 테마가 다크로 렌더됐다**(시각 회귀 스냅샷을 눈으로 보고 발견했다). 스토어를 단일 소유자로 두고 영속화 키를 MUI `modeStorageKey` 와 공유하고, `ThemeSync` 가 스토어 → MUI 로 mode 를 밀어 넣는다.

- **⚠️ `github-argocd-v1` 의 컨테이너 레지스트리를 Harbor 에서 GHCR 로 교체** (`db/migrations/000060_github_stack_uses_ghcr.up.sql`, `internal/stack/adapter/repository/memory_template.go`): 이 스택은 GitHub 호스티드 러너에서 빌드하는데, 러너는 GitHub 네트워크에 있어 클러스터 내부 Harbor(`harbor.<access_domain>`, 보통 `.internal`)에 닿을 수 없다 — 즉 `docker push` 가 반드시 실패하는 조합이었다. 이미지는 러너가 닿을 수 있는 GHCR 에 올린다. Harbor 가 빠지면서 최소 자원은 `6 vCPU / 12Gi / 80Gi` → `4 vCPU / 8Gi / 50Gi`, 예상 설치 시간은 60분 → 45분으로 줄었다. 호환성 행렬에서도 Harbor 의 amd64 전용 제약이 사라져, arm64 클러스터에서 설치할 수도 없는 도구를 이유로 게이트가 막던 문제가 함께 해소된다. **기존에 이 템플릿으로 만든 스택은 영향을 받지 않는다**(설치 시점의 선택이 스택에 저장되므로).

- **토큰 소스 등록이 스택 범위 시크릿 저장소를 쓰도록 수정** (`internal/stack/adapter/repository/postgres_token_source_registry.go`): `Upsert` 가 토큰 값을 전역 저장소에 기록했는데, OpenBao 는 스택마다 배포되므로 스택 범위로 읽는 쪽(cicd 모듈)이 값을 찾지 못한다. `StackID` 가 실린 항목은 그 스택의 저장소에 쓴다. 지금까지는 설치 경로가 값을 실어 보내지 않아(회전 컨트롤러가 나중에 채우는 구조) 드러나지 않았다. 아울러 `token_sources.metadata` 에 호출자 값을 병합할 수 있게 했다 — 고정 필드 위에 얹으므로 `secret_manager` 같은 값이 덮이지 않는다.

- **외부 SaaS 도구가 회전 대상 토큰 소스로 등록되지 않도록 제외** (`internal/stack/usecase/token_source_inputs.go`): GitHub·GitHub Actions·GHCR 은 우리가 토큰을 발급할 수 없는데도 `kv/.../artifacts/github/token` 같은 항목이 만들어지고 있었다. 값이 영영 채워지지 않는 죽은 행인 데다, GitHub PAT 항목과 provider 가 같아 소유자 정보가 없는 행이 하나 더 생겨 연동 설정 조회가 둘 중 어느 것을 집을지 알 수 없게 된다.

- **GitHub·GitHub Actions 에 걸려 있던 actions-runner-controller 차트 매핑 제거** (`web/src/features/stack/utils/install-constants.ts`): 프론트는 두 도구를 ARC 차트로 설치할 것처럼 계획을 세웠지만 백엔드는 `external` 로 표시해 설치를 건너뛰고 있었다 — 설치 계획이 실제 동작과 어긋나 있었다. 러너는 GitHub 에서 돌므로 클러스터에 설치할 것이 없다.

- **⚠️ 차트 기본 인증 모드를 `session` 에서 `oidc` 로 변경** (`deploy/helm/nullus/values.yaml`): `session` 은 클라이언트가 보낸 `X-User-ID`·`X-User-Role` 헤더를 그대로 믿는 알파 시절 방식이라 아무나 `X-User-Role: admin` 을 붙이면 관리자가 된다(코드 주석도 "simplified for alpha" 라고 인정). 그런데 그것이 차트 기본값이었다. SPA 폴백 기본값도 `session` 이라 한쪽만 바꾸면 프론트는 세션 헤더를 보내는데 API 는 JWT 를 기다려 전부 401 이 되므로 `config.auth.mode` 와 `web.auth.mode` 를 함께 옮긴다. **기본값으로 설치하려면 이제 IdP 설정이 필요하다** — `config.auth.oidcIssuerUrl`, `web.auth.{oidcProvider,oidcAuthority,oidcClientId}`. 기존에 `oidc` 를 명시하던 배포(zadara 등)는 영향이 없다.

- **레이트리밋을 IP 상한 + 사용자 한도 2단으로 분리** (`internal/shared/middleware/rate_limiter.go`): 전역은 IP 기준 폭주 상한(600/분), 인증 그룹에는 사용자 키 리미터(300/분)를 붙인다. 사용자 리미터는 `RequireRole` 앞에 둬 403 으로 튕기는 요청도 사용량에 잡힌다. development 모드는 인증 미들웨어를 아예 켜지 않으므로 익명 한도를 인증 한도와 같게 둔다 — 5초마다 폴링하는 화면 하나만 열어도 429 가 나던 문제가 사라진다.

### Fixed

- **설치 테스트가 배경 고루틴과 경합하던 것** (`internal/stack/usecase/install_stack_test.go`): `Execute` 직후 상태를 `validating` 으로 단정했는데, 그 사이 설치 고루틴이 `installing` 으로 넘어가 있으면 실패한다. 테스트 주석 자체가 그 가능성을 인정하고 있었다("goroutine may not have finished yet").

  `Execute` 가 **동기적으로** 보장하는 것은 "pending 을 벗어났다" 까지다. 그 지점을 검사한다. 되살린 CI(#224)가 처음 돌면서 드러난 실패다 — 다섯 달 동안 아무도 이 테스트를 돌리지 않았다.

- **스택을 지워도 네임스페이스가 남던 것** (`internal/stack/usecase/delete_stack.go`): PVC 는 확실히 지워지는데 네임스페이스만 남았다 — 정리는 끝까지 돌았고 **소유권 판정에서 걸렸다**.

  회수 조건이 "설치가 스택 이름에서 만든 자리(`nullus-<슬러그>`)와 **정확히 같을 때**" 였다. 그런데 스택 이름이 이미 `nullus-` 로 시작하면 파생값은 `nullus-nullus-devsecops-stack` 이 되어 실제 네임스페이스(`nullus-devsecops-stack`)와 어긋난다.

  이제 세 가지를 본다: 지켜야 할 자리(플랫폼·`default`·`nullus`·`kube-*`)는 절대 지우지 않고, 이름에서 파생된 자리는 예전대로 회수하며, `nullus-` 접두사를 가진 스택 몫의 자리는 **다른 스택이 쓰지 않을 때만** 회수한다. 접두사가 없는 자리는 손대지 않는다 — 사용자가 직접 고른 곳은 스택이 만든 것이라는 보장이 없다.

  다른 스택 조회에 실패하면 "쓰고 있다" 로 본다. 확인하지 못한 채 남의 자리를 지우는 것보다 남겨 두는 편이 낫다.

- **스택이 사라진 파이프라인이 좀비로 남던 것** (`internal/cicd/usecase/delete_pipeline.go`, `internal/cicd/port/scm_bundle.go`): 스택을 먼저 지운 뒤 파이프라인을 지우려 하면 이렇게 끝났다.

  ```
  resolve scm bundle for stack stk_c8b3f627ef34:
  stack stk_c8b3f627ef34 가 아직 준비되지 않았습니다 (state="cancelled")
  ```

  삭제가 통째로 중단되고 레코드가 남는다. 목록에는 보이는데 손댈 수 없는 좀비다.

  **스택이 사라지면 그 도구들도 함께 사라진다** — 지울 저장소도 이미지도 CI job 도 없다. 그것을 삭제의 실패로 다룰 이유가 없다. `port.ErrStackToolsUnavailable` 로 그 상황을 구분해, 할 수 있는 것(레코드 삭제)은 하고 하지 못한 것을 경고로 남긴다. 조용히 성공으로 넘기지도 않는다 — 그러면 사용자는 저장소와 이미지가 사라진 줄 안다.

- **CI 에서만 나던 프론트 테스트 타임아웃** (`web/vite.config.ts`): 페이지를 통째로 렌더하는 컴포넌트 테스트가 vitest 기본 타임아웃(5초)을 CI 에서만 넘겼다. 로컬에서는 통과하므로 실패가 회귀처럼 보인다 — 실제로는 v8 커버리지 계측과 느린 러너가 겹친 것이고, 테스트가 멈춘 것이 아니다.

  `testTimeout` 을 20초로 둔다. 멈춘 테스트는 여전히 실패한다 — 늦게 실패할 뿐이다. 되살린 CI(#224)가 이런 이유로 다시 꺼지지 않게 하는 것이 목적이다.

- **CI 가 다섯 달 동안 꺼져 있어 어떤 PR 도 빌드·테스트를 거치지 않던 것** (`.github/workflows/ci.yml`, `scripts/check-coverage.sh`): `CI` 워크플로가 `disabled_manually` 상태였고 마지막 실행은 2026-03-15, 그것도 실패였다. 그 뒤로 PR 에 붙는 검사는 전부 린트·포맷·컨벤션뿐이었다 — **`go build` 도 `go test` 도 PR 을 막지 못했다.**

  실제로 드러났다. 2026-08-21 에 충돌 마커가 그대로 든 브랜치(컴파일 불가)가 CI 초록에 MERGEABLE 로 통과했다.

  꺼져 있던 이유를 셋 찾아 고쳤다:

  - **커버리지 문턱이 통과할 수 없었다.** 60% 를 요구하는데 실제는 49.5% 였다. 통과할 수 없는 문턱은 아무것도 지키지 못한다 — 검사 하나 때문에 CI 전체가 꺼졌고, 그동안 빌드 검증까지 함께 사라졌다. 지금 수준(49)으로 낮춰 **더 내려가지 않게** 잡는다. CLAUDE.md 의 v1 GA 목표는 70% 이고, 커버리지가 오르면 이 값도 함께 올린다
  - **Go 버전이 갈라져 있었다.** 워크플로는 1.24 를 설치하는데 `go.mod` 는 1.26.1 을 요구했다. 이제 `go-version-file: go.mod` 로 읽는다
  - **`go vet` 이 실패했다.** `ResourceVector` 를 순서만으로 채운 테스트 두 곳을 필드 이름으로 바꿨다 — 필드가 하나 끼어들면 조용히 다른 값을 검사하게 되는 자리다

  e2e 잡은 `continue-on-error` 로 둔다. 다섯 달간 돌지 않아 통과가 확인되지 않았고, 검증되지 않은 잡 하나가 모든 PR 을 세우면 CI 를 되살린 의미가 없다. 안정적으로 통과하는 것을 확인한 뒤 막는 검사로 올린다.

  화면 정보 인벤토리 스냅샷도 갱신했다. 2026-08-13 이후의 의도된 UI 변경 14건(모니터링 패널을 실제 설치 목록으로 바꾼 것 13건, 실행되지 않은 단계 라벨 제거 1건)이 유실로 잡혀 있었다 — 사고로 사라진 문자열은 없었다.

- **앱 라우트가 존재하지 않는 게이트웨이를 가리키던 것** (`internal/cicd/adapter/provisioning/bundle_factory.go`, `internal/cicd/port/stack_reader.go`): 배포된 앱의 HTTPRoute 가 `default` 에 만들어졌는데 `status.parents` 가 **아예 비어 있었다.** `Accepted=False` 도 아니었다 — 어느 컨트롤러도 그 라우트를 집지 않았다는 뜻이다.

  게이트웨이 이름을 두 곳이 **각자 다른 근거로** 만들고 있었다:

  - 스택 설치: `<스택 이름>-gateway` → `nullus-devsecops-stack-gateway`
  - CI/CD 스캐폴딩: `<접근 도메인>-gateway` → `nullus-io-gateway`

  뒤엣것은 존재하지 않는다. 존재하지 않는 게이트웨이를 가리키는 라우트는 조용히 아무 데도 붙지 않는다 — 라우트도 있고 Argo CD 도 Synced 인데 주소만 열리지 않고, 어디에도 오류가 없다.

  이제 스택이 자기 이름을 알려주고(`StackSummary.Name`) CI/CD 는 그것을 따라간다. 이름을 다듬지 않고 그대로 붙인다 — 한쪽만 다듬으면 다시 갈라진다. 스택 이름을 모르면 빈 값을 돌려주고, 그러면 스캐폴딩이 HTTPRoute 자체를 만들지 않는다(없는 게이트웨이를 가리키는 라우트를 만드는 것보다 낫다).

- **Argo CD 에 SSO 로 로그인하면 화면이 비어 있던 것** (`internal/stack/adapter/helm/oidc-values.go`): Keycloak 으로 로그인은 되는데 `No applications available to you just yet` 만 떴다. 같은 순간 `kubectl` 로는 Application 이 `Synced`/`Healthy` 로 보였다.

  없는 것이 아니라 **안 보이는 것**이었다. Argo CD 는 정책이 없는 사용자에게 아무것도 보여 주지 않는데, 그 차이가 화면 문구에만 있다 — available **to you**. 그래서 "등록이 안 됐다" 로 읽힌다.

  플랫폼은 OIDC 클라이언트를 등록해 로그인을 열어 주면서 RBAC 정책은 주지 않았다. 로그인과 권한을 따로 두면 SSO 를 켠 것이 오히려 아무것도 못 보는 상태를 만든다.

  이제 `policy.default: role:readonly` 를 함께 넣는다. 읽기까지만 연다 — 동기화는 CI 가 되커밋한 매니페스트를 보고 자동으로 일어나므로 보는 데 쓰기 권한이 필요하지 않다.
- **배포된 앱이 게이트웨이에 붙지 못해 주소가 열리지 않던 것** (`web/src/features/stack/utils/install-manifest-builders.ts`): 이미지가 레지스트리에 올라가고 Argo CD 가 `Synced`/`Healthy` 인데도 `sample-frontend.nullus.io` 가 열리지 않았다.

  게이트웨이 리스너가 `allowedRoutes.namespaces.from: Same` 이었다. 게이트웨이는 스택 네임스페이스에 있고, 배포된 앱의 HTTPRoute 는 **앱이 서는 네임스페이스**(예: `default`)에 생긴다 — 라우트는 같은 네임스페이스의 Service 를 가리켜야 하므로 그 자리를 옮길 수 없다. `Same` 이면 그 라우트는 어느 게이트웨이에도 붙지 않는다.

  스택 도구(Harbor·Gitea·Jenkins)는 게이트웨이와 같은 네임스페이스라 잘 열린다. **배포된 앱만** 안 열리는데, 그 경로의 어느 단계도 오류를 내지 않아 원인이 드러나지 않는다 — Argo CD 는 매니페스트를 정상 적용했고 라우트 리소스도 클러스터에 있으며, 다만 붙지 않았을 뿐이다.

  두 리스너 모두 `All` 로 연다. 한쪽만 열면 앱이 http 로만 열리고 그 사실이 어디에도 드러나지 않는다.

- **프로비저닝 경고가 서버에 아무 흔적도 남기지 않던 것** (`internal/cicd/usecase/provision_pipeline_repository.go`): 저장소는 만들어졌는데 Argo CD Application 이 없고, 왜 없는지 알 방법이 없었다.

  Argo CD Application 생성은 여러 지점에서 실패할 수 있고(적용 어댑터 부재, 자격증명 렌더 실패, kubeconfig 조회 실패, 적용 실패) 전부 경고로 남는다. 그런데 그 경고는 **HTTP 응답으로만** 돌아갔다. 화면이 그것을 버리면(#208 이전이 그랬다) 흔적이 통째로 사라진다 — 서버 로그에도, DB 에도 아무것도 없다.

  이제 클라이언트가 읽든 말든 서버 로그에 남긴다. 문제가 없으면 조용하다 — 매번 찍으면 진짜 경고가 묻힌다.

- **Harbor 가 프록시 뒤에서 http Location 을 돌려줘 push 가 308 에서 끊기던 것** (`internal/stack/adapter/helm/values.go`): `externalURL` 을 https 로 맞췄는데도 `docker push` 가 그대로 죽었다. `Location` 을 만드는 것은 `externalURL` 이 아니라 **registry(distribution)** 이고, 그 스킴은 프록시가 넘긴 `X-Forwarded-Proto` 에서 온다.

  체인이 `클라이언트 →(https) ingress-nginx →(http) Envoy → Harbor` 다. Envoy 는 자기 리스너가 평문이므로 그 헤더를 `http` 로 다시 쓴다. 그래서 registry 는 `http://harbor.<도메인>/v2/.../blobs/uploads/...` 를 돌려주고, 게이트웨이는 그것을 https 로 308 되돌린다. 본문이 실린 PATCH 에 308 이 오면 클라이언트는 본문을 처음부터 다시 보내야 하고 docker 는 거기서 연결을 끊는다.

  프록시마다 헤더를 맞추는 대신 **스킴을 아예 내보내지 않기로 했다.** `registry.relativeurls` 를 켜면 Location 이 상대 경로로 나가고 클라이언트가 원래 요청한 주소를 기준으로 이어 붙인다 — 프록시가 몇 겹이든 어긋날 것이 없다. 헤더를 맞추는 쪽은 체인의 모든 홉을 알아야 하는데, 그 체인은 배포 환경마다 다르다(로컬 kind 는 nginx 가 없고 Zadara 는 두 겹이다).
- **이미지 push 가 308 리다이렉트에서 죽던 것 — 도구 주소 스킴이 SSO 에 묶여 있었다** (`internal/stack/adapter/helm/sso-provisioning.go`): `docker push` 가 모든 layer 를 재시도하다 `EOF` 로 끝났다. 본문 상한도(#211) 라우트 타임아웃도(#214) 아니었다.

  실제로 오간 것은 이렇다:

  ```
  location: http://harbor.nullus.io/v2/nullus/sample-frontend/blobs/uploads/...
  PATCH(20MB) → 308
  ```

  Harbor 는 `externalURL` 의 스킴으로 blob 업로드 주소(Location)를 돌려준다. 그 값이 `http://` 였고, 게이트웨이는 http 를 https 로 **308 리다이렉트**한다. 본문이 실린 PATCH 에 308 이 오면 클라이언트는 본문을 처음부터 다시 보내야 하고, docker 는 거기서 연결을 끊는다.

  스킴을 정하는 `toolURLScheme()` 이 **SSO 켜짐 여부**만 봤다. 스킴은 접속 도메인이 TLS 로 서비스되느냐에 달린 것이지 SSO 와는 별개인데 그 둘을 묶어 놓아서, SSO 없이 TLS 만 켠 스택은 http 를 받았다.

  이제 접속 도메인의 TLS 설정을 1차 근거로 본다. SSO 경로는 그대로 남는다 — 도구 주소가 Keycloak 에 등록된 redirect 와 스킴이 같아야 하기 때문이다.

  같은 함수를 Gitea `ROOT_URL`, Jenkins URL, GitLab 주소도 쓴다. 그쪽도 함께 바로잡힌다 — https 도메인에서 git push 가 같은 리다이렉트를 만나던 문제다.

  **증상이 멀리 떨어져 보이는 이유**: 로그인·조회 같은 작은 요청은 리다이렉트를 따라가도 아무 손해가 없어 전부 성공한다. 본문이 큰 요청만 죽는다.

- **레지스트리 비밀번호가 빌드 로그에 평문으로 찍히던 것** (`internal/cicd/adapter/scaffold/jenkins_renderer.go`): 스캐폴딩된 Jenkinsfile 의 Build 단계가 `echo "$HARBOR_PASSWORD" | docker login ...` 을 도는데, Jenkins 는 `sh -xe` 로 실행하므로 그 명령이 값과 함께 그대로 로그에 남았다.

  ```
  + echo <레지스트리 관리자 비밀번호가 그대로>
  ```

  빌드 로그를 볼 수 있는 사람은 누구나 레지스트리 관리자 자격증명을 얻는다. GitLab 은 CI 변수를 masked 로 등록해 가려 주지만, Jenkins 는 K8s Secret 에서 env 로 온 값을 마스킹하지 않는다 — 우리가 직접 막아야 한다.

  Deploy 단계는 이미 그렇게 하고 있었다(git 자격증명 앞에서 `set +x`). **Build 단계만 빠져 있었다.** 로그인 앞에서 트레이스를 끄고, 그 뒤 `docker build`/`push` 는 다시 켠다 — 그 줄들이 로그에 없으면 어디서 막혔는지 알 수 없다.

  **이미 노출된 자격증명은 회전해야 한다.** 이 수정은 앞으로 찍히지 않게 할 뿐, 지난 빌드 로그에 남은 값을 지우지 않는다.

- **게이트웨이가 15초에 업로드를 끊어 이미지 push 가 끝없이 재시도하던 것** (`web/src/features/stack/utils/install-manifest-builders.ts`): 스택을 새로 설치해도 `docker push` 가 모든 layer 를 재시도하다 죽었다. #211 로 앞단 ingress 의 본문 상한을 풀었는데도 그대로였다 — **관문이 하나 더 있었다.**

  도구 HTTPRoute 에 타임아웃이 없었다. 그러면 Envoy 의 기본값 **15초**가 적용된다. 이미지 layer push 와 git push 는 그보다 오래 걸리는 **단일 요청**이라 반드시 잘린다. docker 는 끊긴 연결을 재시도로 받아, 모든 layer 가 `Retrying in 5/10/15/20 seconds` 를 반복한다.

  본문 상한과 증상이 똑같아서 구분되지 않는다. 둘 다 "작은 요청은 되는데 큰 것만 안 되는" 모양이고, 어느 관문이 끊었는지는 로그에 드러나지 않는다.

  이제 라우트에 `timeouts.request` / `backendRequest` 를 600초로 둔다. 앞단 ingress 의 proxy 타임아웃과 같은 값이다 — 두 관문의 값이 갈라지면 짧은 쪽에서 끊기는데, 그 사실 역시 로그에 남지 않는다. `backendRequest` 는 `request` 보다 클 수 없다(크면 Gateway API 가 라우트를 거부해 도구가 통째로 열리지 않는다).

- **이미지 push 가 끝없이 재시도하다 실패하던 것** (`internal/stack/adapter/helm/gateway-bridge.go`): CI 빌드에서 `docker login` 과 `docker build` 는 지나가는데 `docker push` 만 모든 layer 가 `Retrying in N seconds` 를 반복하다 죽었다.

  게이트웨이 브리지 ingress 에 본문 상한이 없었다 — 그래서 **ingress-nginx 기본값 1m** 이 걸렸다. 이미지 layer 는 수십 MB 다.

  작은 요청은 통과하고 큰 본문만 막히므로 증상이 엉뚱하게 보인다. 인증도 되고 조회도 되니 "레지스트리는 살아 있는데 push 만 안 되는" 모양이 된다.

  이 브리지를 지나는 것은 웹 요청만이 아니다. 이미지 push 와 git push 가 같은 길로 간다. 고정 상한 대신 0(무제한)을 쓴다 — 값을 정해 두면 그보다 큰 layer 에서 다시 막힌다. 본문 버퍼링도 끈다(레지스트리·git 은 스트리밍이 정상 경로다). 읽기·쓰기 타임아웃도 기본 60초로는 느린 회선의 큰 layer 가 중간에 끊겨 600초로 올렸다.

- **CI 빌드가 `docker login` 줄에서 2초 만에 죽던 것** (`internal/cicd/adapter/registrycreds/` 신규, `internal/cicd/usecase/provision_pipeline_repository.go`): Jenkins 가 체크아웃까지는 성공하는데 Build 스테이지가 2초 만에 실패했다.

  스캐폴딩된 Jenkinsfile 은 `set -eu` 아래에서 `echo "$HARBOR_PASSWORD" | docker login "$REGISTRY_HOST" -u "$HARBOR_USERNAME"` 를 돈다. 그 두 변수가 없으면 `set -u` 가 그 줄에서 즉시 죽는다.

  변수는 `setRegistryVariables` 가 등록하는데, 그 값을 **사용자 입력에서만** 가져왔다. 그리고 **화면은 그 값을 묻지 않는다** — `registry_credentials` 를 프론트가 한 번도 보내지 않는다. 그래서 Harbor 를 쓰는 스택에서는 항상 비었다.

  그런데 스택이 Harbor 를 직접 설치했다면 그 관리자 자격증명은 설치 과정(`provisioning_secrets`)이 이미 OpenBao 에 만들어 두었다 — 플랫폼이 갖고 있는 값을 사용자에게 다시 받아 적게 할 이유가 없다. Gitea 가 `gitea_admin` 으로 토큰을 스스로 발급받는 것과 같은 방식으로, Harbor·Nexus 자격증명도 시크릿 저장소에서 푼다.

  사용자가 준 값이 우선이다 — 외부 레지스트리를 쓰는 구성에서는 그쪽이 유일한 출처다. 플랫폼이 소유하지 않는 레지스트리의 변수는 손대지 않는다. 조용히 빈 값을 채우면 CI 가 엉뚱한 자격증명으로 로그인을 시도해 원인이 한 겹 더 멀어진다.

- **레지스트리가 이미지 삭제를 지원하지 않으면 파이프라인을 영영 못 지우던 것** (`internal/cicd/usecase/delete_pipeline.go`, `internal/cicd/adapter/handler/pipeline_handler.go`, `web/src/features/cicd/pages/cicd-list-page.tsx`): 삭제에서 "이미지도 지우기" 를 고르면 **400 이 나고 아무것도 지워지지 않았다.** 몇 번을 눌러도 같은 자리에서 막혀 파이프라인이 목록에 남았다.

  Harbor·Nexus 처럼 이미지 저장소 삭제 수단이 없는 구성에서는 `ErrImageDeletionUnsupported` 가 나는데, 그것이 삭제 전체를 중단시켰다. 더 나쁜 것은 순서다 — 클러스터 리소스는 그 앞에서 이미 지워진 뒤였다. 리소스는 사라졌는데 레코드는 남는, 가장 회복하기 어려운 상태다.

  지원하지 않는 것은 **삭제의 실패가 아니라 이 플랫폼이 할 수 없는 일**이다. 이제 할 수 있는 것은 다 하고, 하지 못한 것을 경고로 남긴다. 조용히 넘기지도 않는다 — 성공으로 처리하면 사용자는 레지스트리에 남은 것을 영영 모른다.

  진짜 실패(인증·네트워크)는 예전대로 레코드를 남긴다. 레코드가 사라지면 목록에서 보이지 않는데 리소스는 남아, 다시 시도할 방법조차 없어지기 때문이다.

  화면도 결과를 받는다. 예전에는 삭제 응답을 아무도 읽지 않아 경고는 물론 **실패조차 브라우저 콘솔에만 남았다** — 사용자 화면은 아무 일도 없었던 것처럼 보였다.

- **파이프라인은 "정상" 인데 저장소도 이미지도 파드도 비어 있던 것** (`web/src/features/cicd/api/cicd-api.ts`, `web/src/features/cicd/pages/developer-deploy-page.tsx`, `internal/cicd/usecase/deploy_pipeline.go`): CI/CD 템플릿으로 파이프라인을 만들면 화면은 "활성" 을 보여 주는데 Gitea 저장소도, 이미지 레지스트리도, 파드도 비어 있었다.

  **하나 — 서버는 문제를 보고했고 화면이 버렸다.** 프로비저닝은 저장소·CI job·Argo CD Application 을 준비하며 실패를 `warnings`·`scaffold_skipped`·`missing_variables` 로 돌려준다. 핸들러는 그것을 응답에 실었지만, 프론트의 `createPipeline` 은 파이프라인 필드만 골라 담고 나머지를 통째로 버렸다. 그래서 스캐폴딩이 건너뛰어졌든 CI job 이 만들어지지 않았든 화면에는 "정상" 만 남았다.

  이제 그 값을 함께 실어 오고, 문제가 있으면 배포로 넘어가지 않고 무엇이 빠졌는지 보여 준다. 러너가 실행할 Jenkinsfile 이 없는 파이프라인에 배포를 눌러 봐야 아무 일도 일어나지 않는다 — 사용자가 그 사실을 알고 나서 고르게 한다.

  **둘 — 배포에 데드라인이 없었다.** `ApplyAsync` 가 `context.Background()` 를 그대로 썼다. 러너 위임 경로는 스택 번들을 조립하며 OpenBao 호출과 Gitea 파드 `kubectl exec` 까지 하는데, 스택이 온전치 않으면 그 호출이 돌아오지 않는다. 그러면 배포 기록이 영원히 `running` 으로 남아 화면은 "실행 중" 만 보여 주고, 실패조차 기록되지 않는다.

  이제 15분 상한을 둔다. 상태 기록은 그 데드라인 **밖**에서 한다 — 시간을 넘겨 실패한 배포를 "실패" 로 남기려는데 그 쓰기까지 만료된 컨텍스트를 타면 아무것도 남지 않는다.

- **잘 돌고 있는 설치가 실패로 뒤집히고, 로그는 초반에서 끊기고, 진행률은 5% 에서 굳던 것** (`internal/stack/usecase/install_stack.go`, `internal/stack/adapter/log/memory_streamer.go`): 세 증상이 함께 나타났다. 설치가 "실패" 로 표시됐는데 오류 로그가 하나도 없고, 나중에 보면 게이트웨이는 만들어져 있었다.

  **하나 — 리퍼가 느린 단계를 죽은 설치로 오인했다.** 끊긴 설치를 찾는 리퍼는 갱신 시각만 본다. 그런데 그 시각은 단계가 시작·완료될 때만 움직인다. 한 단계가 임계값(30분)보다 오래 걸리면 — Harbor·GitLab 이미지 풀은 흔히 그렇다 — 멀쩡히 도는 설치가 끊긴 것으로 표시된다. 고루틴은 계속 돌고 있으니 게이트웨이는 "실패" 표시 뒤에 만들어졌고, 진짜 오류가 없었으니 오류 로그도 없었다.

  이제 설치가 도는 동안 2분마다 갱신 시각을 찍는다. 그러면 "시각이 멈췄다" 가 "설치를 돌리던 것이 사라졌다" 를 뜻하게 된다 — 리퍼가 원래 판정하려던 그것이다. 하트비트는 `TouchUpdatedAt` 으로 시각만 찍는다. `Update` 는 메모리에 든 스택 전체를 다시 쓰므로, 오래된 사본으로 하트비트를 찍으면 그 사이 다른 경로가 바꾼 값을 되돌린다.

  **둘 — 재접속하면 로그가 64줄에서 잘렸다.** 구독 채널을 고정 크기(64)로 잡고 히스토리를 `default:` 로 흘려보내, 버퍼가 차는 순간 이후가 전부 조용히 버려졌다. 설치 로그는 그보다 훨씬 길어서 화면에는 초반(cert-manager 언저리)까지만 남았다. 이제 히스토리 전체가 들어갈 만큼 채널을 잡는다.

  **셋 — 그래서 진행률이 5% 로 굳었다.** 화면은 마지막으로 받은 로그 항목의 진행률을 쓰는데, 그 항목이 초반에서 잘린 것이었다. 서버는 `/status` 로 저장된 스텝에서 되살린 올바른 값을 함께 내려주지만, 화면은 스트림 값이 0보다 크면 그쪽을 우선한다. 둘 다 옳게 만들어야 했고, 잘림을 고치면 스트림 값이 최신이 된다.

  히스토리에 상한(5000줄)도 뒀다. 버려야 한다면 오래된 쪽을 버린다 — 화면이 필요로 하는 것은 최근이고, 진행률은 마지막 항목에서 복원되기 때문이다.

- **UI 로 만든 파이프라인에 저장소도 CI job 도 없던 것** (`internal/cicd/usecase/create_pipeline.go`): 스택에 묶인 파이프라인을 만들어도 Gitea 저장소, Jenkinsfile, Jenkins job, Argo CD Application 이 하나도 만들어지지 않았다. 배포를 누르면 넘길 job 이 없다.

  만드는 코드는 있었다 — `ProvisionAppProject` 가 저장소를 만들고 스캐폴딩을 커밋하고 job 과 webhook 과 Argo CD Application 까지 만든다. **부르는 쪽이 없었다.** 그 경로는 `provision_repository` 플래그로 열리는데 프론트는 그 필드를 한 번도 보내지 않았다.

  이제 스택에 묶인 파이프라인은 플래그 없이도 준비한다. 통합모드가 그것들이 있다는 전제 위에 서 있기 때문이다 — 러너가 실행할 Jenkinsfile 도, Argo CD 가 동기화할 매니페스트도, 배포 실행을 넘길 job 도 전부 이 단계에서 만들어진다. `EnsureProject` 는 멱등해서 이미 있는 저장소는 그대로 쓴다.

  긴급 직접 배포(`emergency_direct`)와 스택에 묶이지 않은 파이프라인은 예전 그대로다. 프로비저닝 배선이 없는 구성에서는 자동 준비만 건너뛰고 파이프라인 생성은 그대로 된다 — 요청하지 않은 부가 작업이 본래 작업을 무너뜨리면 안 된다(명시적으로 요청했는데 배선이 없으면 예전처럼 오류다).

- **스택 파이프라인의 배포가 플랫폼 안에서 빌드하려다 죽던 것** (`internal/cicd/usecase/deploy_pipeline.go`, `internal/cicd/adapter/runner/` 신규, `internal/cicd/adapter/jenkins/client.go`): 설치된 스택에서 CI/CD 템플릿을 실행하면 첫 단계 `git clone` 에서 끝났다. API 파드에는 git 도 도커 데몬도 없다 — 이 경로는 API 서버가 host 에서 `go run` 으로 돌던 시절에 만들어졌다.

  git 을 이미지에 넣으면 clone 은 지나가지만 다음 단계 `docker build` 가 같은 이유로 멈춘다. 파드 안에 도커 데몬을 들이는 것이 답이 아니다 — 통합모드 설계가 이미 다른 답을 정해 두었다: *"Nullus API 서버가 정상 실행 과정에서 직접 git clone, docker build, kind load, kubectl apply 를 수행하지 않는다."*

  그런데 실행 경로는 `ExecutionMode` 를 보지 않았다. `DockerfilePath` 만 있으면 무조건 플랫폼이 빌드했다.

  이제 **스택에 묶인 파이프라인의 배포 실행은 스택의 CI 러너에게 넘어간다.** 플랫폼은 job 을 실행시키는 것으로 끝나고, 이어지는 일 — 빌드, 이미지 push, 매니페스트 태그 되커밋, 클러스터 동기화 — 는 Jenkins 와 Argo CD 가 한다. 그 결과는 이미 있던 `SyncPipelineRuns` 가 빌드 이력으로 들여와 화면에 보여 준다.

  매니페스트도 플랫폼이 적용하지 않는다. 러너가 되커밋한 매니페스트를 Argo CD 가 동기화하는데 플랫폼이 같은 리소스를 따로 적용하면 둘이 서로를 덮어쓴다.

  긴급 직접 배포(`emergency_direct`)와 스택에 묶이지 않은 파이프라인은 예전 경로 그대로다. 위임 대상인데 CI 러너가 없으면 조용히 직접 빌드로 되돌아가지 않고 무엇이 없는지 말하고 멈춘다 — 되돌아가 봐야 성공할 수 없는 경로이고, 그러면 사용자는 왜 실패했는지 알 수 없다.
- **CI/CD 템플릿 실행이 `error:` 한 줄만 남기고 죽던 것** (`Dockerfile`, `internal/cicd/adapter/docker/builder.go`): 설치된 스택에서 파이프라인을 돌리면 첫 단계에서 끝났다.

  ```
  Git Clone [failed]
  $ git clone --depth=1 https://gitea.nullus.io/root/spring-sample.git
  error:
  ```

  `error:` 뒤가 빈 것이 곧 단서였다. `CombinedOutput()` 은 **실행 파일 자체가 없으면 출력 없이 에러만** 돌려주는데, 호출부는 출력만 찍고 `err` 를 버렸다. 그래서 화면에는 원인이 한 글자도 남지 않았다.

  없던 것은 git 이다. API 이미지에는 helm·kubectl·migrate 는 넣어 두고 git 은 없었다 — 이 빌더는 host 에서 `go run` 하던 시절에 쓰였고, 그때는 git 이 늘 있었다.

  이미지에 git 을 넣고, 실패 메시지가 스스로를 설명하게 했다: 출력이 있으면 출력을, 없으면 `err` 를, 실행 파일이 없어서 실패한 것이면 무엇이 없는지 이름을 대고 끝낸다.

  **남은 것**: 두 번째 단계(`docker build`)는 아직 이 컨테이너 안에서 도커 데몬을 찾는데, 파드에는 데몬이 없다. 인클러스터 빌드를 어떤 방식으로 할지(dind 사이드카 / buildkit / kaniko / 스택의 러너에 위임)는 따로 정해야 한다.
- **Jenkins 만 SSO 로그인이 `invalid_scope` 로 튕기던 것** (`internal/stack/adapter/helm/oidc-values.go`): 같은 realm 에서 Argo CD·Harbor·Gitea 는 들어가지는데 Jenkins 만 로그인이 끝에서 실패했다.

  ```
  /securityRealm/finishLogin?error=invalid_scope&error_description=Invalid+scopes:
  openid offline_access profile email roles phone address service_account basic acr
  organization web-origins microprofile-jwt
  → Could not extract credentials from request
  ```

  요청한 스코프 목록이 곧 원인이다. 이것은 Jenkins 가 고른 값이 아니라 **realm 이 지원하는 전부**다 — oic-auth 는 스코프를 지정받지 못하면 "request all" 로 동작해 디스커버리 문서의 `scopes_supported` 를 그대로 요청한다. 그중 `service_account`·`basic`·`acr`·`organization` 은 이 클라이언트에 할당된 적이 없고, Keycloak 은 할당되지 않은 스코프를 보면 인가 요청 자체를 거절한다.

  기본값이면 충분하다고 보고 지정하지 않았던 것인데, 그 기본값이 "적당한 셋" 이 아니라 "전부" 였다.

  이제 `openid email profile` 로 좁힌다. 속성 이름은 `scopes` 가 아니라 `scopesOverride` 다 — `scopes` 는 manual 설정용이라 `wellKnown` 아래에 두면 JCasC 가 부팅을 막아 Jenkins 가 통째로 못 뜬다.
- **스택을 지워도 PVC 와 네임스페이스가 남던 것** (`internal/stack/usecase/delete_stack.go`, `internal/stack/adapter/handler/stack_handler.go`): 삭제가 성공했는데도 볼륨과 네임스페이스가 그대로 남았다. 다음 설치는 그 볼륨을 물려받아 옛 비밀번호를 쓰는 데이터베이스로 올라오고, 그 사실은 한참 뒤 Gitea 의 28P01 이나 Harbor 의 401 로 드러난다.

  정리가 **HTTP 요청 컨텍스트에 매달려 있었다.** 릴리스 uninstall 20여 개와 PVC 재시도(최대 6 × 10초)를 합치면 몇 분인데, 게이트웨이는 그만큼 기다려 주지 않는다. 연결이 끊기는 순간 컨텍스트가 죽고 kubectl 호출이 전부 즉시 실패한다 — 그리고 볼륨·네임스페이스 회수는 그 **다음** 단계라 아예 실행되지 않는다. 둘이 함께 남은 이유가 이것이다.

  설치는 이미 `context.WithoutCancel` 로 요청에서 떼어 놓고 있었다(`install_stack.go`). 삭제만 그렇지 않았다.

  이제 `ExecuteAsync` 가 스택 레코드까지만 요청 안에서 지우고, 클러스터 정리는 떼어낸 컨텍스트로 넘긴다(상한 30분). 레코드를 요청 안에서 지우는 이유는, 목록 새로고침이 방금 지운 스택을 다시 보여주면 사용자가 삭제가 실패한 줄 알기 때문이다. 정리 진행 상황은 이벤트 스트림으로 계속 나간다.

- **도구는 SSO 로 설정되는데 그 OIDC 클라이언트를 아무도 만들지 않던 것** (`internal/stack/adapter/helm/orchestrator.go`): Argo CD 에서 로그인하면 Keycloak 이 **`Client not found`** 를 돌려줬다. 리다이렉트는 정상이었고 `client_id=nullus-devsecops-stack-argocd` 도 제대로 실려 있었는데, 그 클라이언트가 realm 에 없었다.

  두 판단이 서로 다른 근거를 봤기 때문이다:

  | 무엇 | 조건 |
  |---|---|
  | 도구에 OIDC 설정을 넣는다 | 플랫폼이 Keycloak 을 가리키는가(provisioner + issuer) |
  | Keycloak 에 클라이언트를 만든다 | 스택 설정의 `authentication.provider` 가 `openbao` 인가 |

  스택이 인증 공급자를 고르지 않으면 도구만 SSO 로 설정되고 클라이언트는 만들어지지 않는다. 설치 로그에는 `skipping disabled stack install step step=provisioning_sso` 한 줄만 남아, 초록불 뒤에 숨는다.

  그 게이트가 지키려던 의존성(클라이언트 시크릿을 OpenBao 에서 읽는다)은 **이미 항상 충족된다** — 시크릿 평면은 `authentication.provider` 와 무관하게 늘 선다. 이제 클라이언트 등록도 도구 쪽 OIDC 값과 **같은 근거**로 판단한다. 도구에 OIDC 를 넣으면서 등록을 건너뛰는 조합은 테스트로 막았다.
- **설치는 성공했는데 gitea·harbor 주소만 열리지 않던 것** (`internal/stack/domain/gateway_backends.go` 신규, `internal/stack/adapter/helm/gateway-tls.go`, `web/src/features/stack/utils/install-manifest-builders.ts`): minio·argocd 는 열리는데 gitea·harbor 는 닫혀 있었다. 설치 마법사가 게이트웨이 라우트의 백엔드를 **`<도구>-svc:80` 으로 지어냈기** 때문이다. 실제 서비스 이름과 포트는 도구마다 다르다 — `gitea-http:3000`, `jenkins:8080`, `nexus:8081`.

  서버에 이것을 바로잡는 장치가 있었지만 **`grafana-svc` 와 `prometheus-svc` 둘만** 고쳤다. 같은 문제를 도구 하나씩 땜질해 온 자리다. 게다가 이름만 고치고 포트는 그대로 두어, 포트가 다른 도구는 이름을 고쳐도 연결되지 않았다.

  이제 도구별 백엔드가 `domain.GatewayBackendForTool` 한 곳에 있다. 서버가 마법사의 매니페스트를 받아 **이름과 포트를 함께** 바로잡고, 마법사도 같은 표를 쓴다. 두 값이 갈라지면 **서버 테스트가 마법사 파일을 직접 읽어** 걸러낸다(`TestGatewayBackends_MatchInstallWizard`) — 그 검사가 없어서 이 문제가 배포까지 갔다.

- **서버가 재시작되면 설치가 흔적 없이 멈추고, 이어서 진행조차 막히던 것** (`internal/stack/usecase/reap_stale_installs.go` 신규, `internal/stack/domain/deploy_steps.go`, `cmd/api/main.go`): 설치는 API 프로세스 안의 고루틴이 돌린다. 파드가 교체되면 그 고루틴이 사라지는데 **아무도 실패를 기록하지 않는다** — 스택은 `installing` 인 채로 남고, 화면은 진행 중처럼 보인다.

  더 나쁜 것은 그 상태에서 **이어서 진행(continue)이 막힌다**는 점이다. `continue` 는 `failed`/`pending` 만 받으므로 `409 STACK_CONTINUE_INVALID_STATE` 가 난다. 사용자에게는 지우고 다시 까는 길밖에 없다 — 2026-08-20 운영에서 `installing_gateway` 에서 그렇게 갇혔고, 몇 시간 뒤에야 발견됐다.

  이제 5분마다 훑어 **30분째 진전이 없는 설치를 실패로 옮긴다.** 실패 사유에 "서버가 재시작되면 진행이 이어지지 않는다, 이어서 진행하면 그 자리부터 계속된다" 까지 적는다 — "실패" 만 적으면 설치가 잘못된 줄 안다.

  기동 시 한 번이 아니라 주기적으로 도는 이유가 있다. API 는 레플리카가 여럿이라 "내가 재시작했다" 가 "아무도 안 돌리고 있다" 를 뜻하지 않는다. 판단 근거는 시간뿐이고, 한 스텝이 오래 걸릴 수 있어(GitLab 은 helm `--wait` 만 15분) 여유를 크게 잡았다.

- **스택을 지워도 네임스페이스가 남던 것** (`internal/stack/usecase/delete_stack.go`): 삭제는 리소스를 종류별로 하나씩 지웠고 **네임스페이스는 건드리지 않았다.** 스택이 플랫폼과 같은 `nullus` 에 살던 시절의 규칙인데, 이제 스택은 자기 네임스페이스를 갖는다. 하나씩 지우는 방식은 놓치는 것이 생기고, 그것이 오늘의 사고들(Gitea `28P01`, Harbor `401`)의 뿌리였다.

  스택 몫으로 만들어진 자리(`nullus-<스택명>`)는 통째로 회수한다. 플랫폼이 사는 곳, `default`, 옛 공용 기본값 `nullus`, 사용자가 직접 고른 네임스페이스는 지우지 않는다 — 다른 것과 함께 쓰고 있을 수 있고, `nullus` 를 지우면 플랫폼이 사라진다.

- **이전 설치의 볼륨이 남은 채 다시 설치하면 스무 단계 뒤에야 알던 것** (`internal/stack/adapter/helm/preflight.go` 신규, `internal/stack/usecase/install_stack.go`): 남은 볼륨은 옛 데이터베이스를 물려주고, 그 안의 비밀번호는 이번에 새로 만든 Secret 과 다르다. 그 사실이 드러나는 자리는 원인에서 멀다 — **Gitea 의 `28P01` 과 Harbor 의 `401` 로 두 번 나왔고, 매번 20분을 태운 뒤였다.**

  이제 설치를 시작할 때 대상 네임스페이스에 볼륨이 남아 있는지 먼저 본다. 있으면 몇 초 만에 멈추고, 무엇이 남았는지·왜 문제인지·어떻게 지우는지를 함께 알린다. 이어서 진행(continue)할 때는 검사하지 않는다 — 그때 남아 있는 볼륨은 지금 하고 있는 설치가 만든 것이다.

- **스택을 지워도 볼륨이 남아 다음 설치의 자격증명이 어긋나던 것** (`internal/stack/usecase/delete_stack.go`, `internal/stack/adapter/helm/harbor-provisioning.go`): PVC 는 그것을 마운트한 파드가 살아 있는 동안 `pvc-protection` finalizer 로 남는다. 삭제는 릴리스를 먼저 걷어내므로 파드가 곧 사라지지만, **첫 삭제 시도는 그 전에 끝나 타임아웃**이 났고 거기서 포기했다.

  남은 볼륨은 조용한 실패가 아니다. 다음 설치가 옛 데이터베이스를 물려받고, 그 안의 비밀번호는 새로 만든 Secret 과 다르다. **PostgreSQL 은 Gitea 의 `28P01` 로, Harbor 는 프로비저닝 `401` 로 드러났다** — 둘 다 원인에서 여섯 단계쯤 떨어진 자리다.

  이제 파드가 빠지기를 기다렸다가 최대 여섯 번까지 다시 지운다. 그래도 남으면 무엇이 남았는지·다음 설치에 무엇을 하는지·어떻게 지우는지를 error 로 남긴다.

  Harbor 의 401 도 읽을 수 있게 고쳤다. 예전에는 `harbor project 생성 실패 (HTTP 401)` 한 줄이 전부라, Harbor 가 관리자 비밀번호를 **자기 데이터베이스에 굽는다**는 사실을 모르면 원인을 찾을 수 없었다.

- **배포 진행률이 실제로 한 일과 어긋나고, 새로고침하면 값이 튀던 것** (`internal/stack/domain/deploy_steps.go` 신규, `internal/stack/adapter/handler/deploy_handler.go`, `web/src/features/stack/utils/deploy-progress.ts`): 시크릿까지만 깔린 시점에 막대가 **50%** 를 넘겼고, 새로고침하면 퍼센트가 다른 값으로 바뀌었다.

  진행률의 출처가 셋이었다. 서버에는 손으로 적은 스텝→퍼센트 표가 있었는데 `provisioning_secrets` · `installing_postgresql` · `installing_gitea` 처럼 **실제로 밟는 스텝의 절반이 빠져 있어** 그 스텝에서는 0 이 나갔다. 화면은 0 을 받으면 상태(`installing`)를 뭉뚱그린 자기 표로 떨어졌고, 그 위에서 시간 기반 크리프가 다음 단계(90%)를 향해 기어올랐다 — 그래서 초반 스텝에서 절반을 넘겼다. 새로고침하면 스트림이 처음부터 다시 붙어 그 뭉뚱그린 표만 남으므로 값이 튀었다.

  이제 **오케스트레이터가 실제로 도는 스텝 순서(31개)가 단일 출처**다(`domain.InstallStepOrder`). 설치 스텝들이 5~90 을 균등하게 나눠 갖고, 스텝 하나가 끝나면 딱 그만큼 오른다 — 시간이 아니라 한 일에 맞춰 움직인다. 모르는 스텝은 0 이 아니라 -1 이라 "아직 시작 전" 과 구분된다.

  서버는 **그 스텝이 끝났을 때 닿을 값(상한)도 함께 보낸다.** 화면은 그 안에서만 조금씩 움직이므로 다음 스텝의 몫을 미리 채우지 않는다. 막대가 살아 있어 보이는 것은 이제 폭이 아니라 표면의 빛과 로켓이 맡는다.

  새로고침도 같은 값이다. `GET /stacks/:id/status` 가 저장된 스텝(`current_step` / `last_completed_step`)에서 같은 계산을 한 번 더 해 내려주고, 표시 값은 첫 값에 애니메이션 없이 앉는다 — 이미 40% 인 배포가 0 부터 다시 차오르지 않는다.

- **배포 진행 막대가 초반에 확 달리던 것** (`web/src/features/stack/utils/deploy-progress.ts`): 표시용 진행률이 남은 거리에 **비례해서만** 움직였다. `install` 단계는 15%에서 다음 이정표 90%까지 75 포인트가 남아 있어서, 비례식이 초당 6%p 넘는 속도를 냈다 — 막대가 시작하자마자 절반을 넘겼다.

  비율에 더해 **한 틱에 움직일 수 있는 최대 폭**을 뒀다. 거리가 멀어도 걸음 폭은 같고, 가까워지면 비율이 줄면서 자연히 느려진다. 멈춰 있을 때는 초당 약 0.36%p(1분에 21 포인트)로, 분 단위로 도는 설치에 맞춘 걸음이다. 실제 값이 뛰었을 때의 도약도 순간이동 대신 몇 초에 걸쳐 미끄러진다 — 값이 뛰었다는 것은 보여 주되 눈이 따라갈 수 있게.

- **볼륨이 남은 채 다시 설치하면 Gitea 가 DB 인증 실패로 못 뜨던 것** (`internal/stack/adapter/helm/postgres-role-sync.go` 신규, `internal/stack/usecase/delete_stack.go`): 운영에서 Gitea 의 `configure-gitea` 가 `password authentication failed for user "gitlab" (28P01)` 로 CrashLoopBackOff 에 빠졌다. DB 주소·이름·사용자는 전부 정상이었고 **비밀번호만 어긋나 있었다.**

  비밀번호의 출처와 그것이 구워지는 곳의 수명이 다르기 때문이다. 출처는 OpenBao(→ ExternalSecrets → Secret)이고, PostgreSQL 은 **데이터 디렉터리가 비어 있을 때 딱 한 번** 그 값으로 사용자를 만든다. 실제 타임스탬프가 그대로 보여 준다:

  ```
  data-nullus-postgresql-0        09:45   ← 이전 설치의 PVC 가 살아남음
  data-openbao-0                  12:41   ← 금고는 새로 초기화 → 새 비밀번호 생성
  nullus-postgresql-credentials   12:45   ← 새 비밀번호
  nullus-postgresql-0 (pod)       12:45   ← 옛 데이터로 기동 (옛 비밀번호 유지)
  ```

  설치는 여기서 멈추지 않는다. 여섯 단계쯤 더 간 뒤 Gitea 에서야 드러나므로, 원인에서 가장 먼 자리에서 증상을 보게 된다.

  이제 PostgreSQL 을 세운 직후 앱 사용자의 비밀번호를 Secret 값과 맞춘다. 비밀번호는 매니페스트에 적지 않고(적으면 helm 히스토리와 이벤트에 평문으로 남는다) Secret 참조로 주입하며, psql 의 변수 인용(`:'pw'`)을 써서 따옴표가 든 비밀번호에서도 구문이 깨지지 않는다. Job 이미지는 차트가 쓰는 것과 같은 상수를 본다 — 갈라지면 에어갭 번들에 없는 이미지를 끌어온다.

- **스택을 지웠는데 볼륨이 남은 것을 알려 주지 않던 것** (`internal/stack/usecase/delete_stack.go`): PVC 삭제가 타임아웃하면(파드가 아직 물고 있으면 그렇게 된다) 경고 한 줄만 남기고 삭제가 성공으로 끝났다. 사용자는 깨끗이 지워진 줄 알고 같은 네임스페이스에 다시 설치했고, 위 사고가 그렇게 시작됐다.

  이제 삭제 뒤 남은 볼륨을 다시 확인해서, 무엇이 남았는지·그것이 다음 설치에 무엇을 하는지·어떻게 지우는지를 error 로 남긴다.

- **스택 삭제가 플랫폼 네임스페이스를 훑던 것** (`internal/stack/usecase/delete_stack.go`): 삭제는 Envoy Gateway 릴리스(`eg`)를 찾겠다고 스택 네임스페이스뿐 아니라 **플랫폼 네임스페이스까지** 훑었다. 그 경로가 2026-08-20 에 플랫폼을 지운 스윕이 지나간 길이다. 이제 스택은 자기 자리와 `default` 만 정리한다 — 게이트웨이는 스택 것이므로 스택 네임스페이스에서 정상적으로 회수된다.

- **Jenkins 가 받을 수 없는 이미지를 가리켜 스택마다 뜨지 않던 것** (`internal/stack/adapter/helm/values.go`, `scripts/build-jenkins-image.sh`, `airgap/scripts/00-generate-images.sh`): 저장소가 `cloud-nullus/draft` → `cloud-nullus/nullus` 로 리네임됐을 때 `nullus-api` · `nullus-web` 은 새 경로로 고쳐졌지만(#78) **Jenkins 이미지만 옛 경로에 남았다.** CD 는 `ghcr.io/${{ github.repository }}/nullus-jenkins` 로 push 하므로 이미지는 새 경로에만 올라간다.

  ```
  ghcr.io/cloud-nullus/draft/nullus-jenkins:2.568.2   →  403   ← 스택이 받으려던 것
  ghcr.io/cloud-nullus/nullus/nullus-jenkins:2.568.2  →  200   ← CD 가 올리는 것
  ```

  받을 수 없는 이미지라 `jenkins-0` 이 `Init:ImagePullBackOff` 로 멈춘다 — Jenkins 차트의 init 컨테이너가 컨트롤러와 같은 이미지를 쓰므로 본 컨테이너는 시작조차 못 하고 `0/2` 로 남는다. 클러스터와 무관하게 **Jenkins 를 포함한 템플릿은 어디에 깔아도 Jenkins 가 뜨지 않았다.** 에어갭 번들도 같은 경로를 담고 있었다.

  **테스트가 틀린 값을 고정하고 있어서 아무도 못 잡았다.** `TestJenkinsImage_FollowsRegistryConvention` 은 "CI 가 push 하는 경로와 같아야 한다" 는 주석을 달고 `cloud-nullus/draft/nullus-jenkins` 를 그대로 단언했다 — 지키려던 불변식은 옳았는데 비교 대상을 CI 가 아니라 자기 자신에 맞춰 놓은 것이다.

  이제 경로를 테스트에 다시 적지 않는다. 같은 CI 가 올리는 `nullus-api` 의 경로를 차트 기본값(`deploy/helm/nullus/values.yaml`)에서 끌어와 접두사를 맞춘다 — 플랫폼이 실제로 그 이미지로 떠 있으니 옳다는 것이 증명된 값이다. 다음 리네임에서 한쪽만 고치면 여기서 걸린다.
- **스택 삭제가 플랫폼 리소스를 이름만 보고 지우던 것** (`internal/stack/usecase/delete_stack.go`, `internal/shared/config/config.go`, `deploy/helm/nullus/templates/deployment.yaml`): 삭제의 마지막 단계는 네임스페이스를 훑어 "레거시 잔재" 를 지운다. 그 판정이 이름 문자열이었다 — 리소스 이름에 스택 이름이 들어 있거나 `nullus-` 로 시작하면 지웠고, 소유자가 누구인지는 보지 않았다.

  2026-08-20, 이름이 `nullus` 이고 네임스페이스도 플랫폼과 같은 `nullus` 인 스택을 지웠다. 그 규칙에 `nullus-api` · `nullus-web` · `nullus-keycloak` · `nullus-postgresql` 이 전부 걸려 **플랫폼 자신이 지워졌다.** nullus.io 가 전면 503 이 됐고, Helm 릴리스 기록만 남아 다음 배포가 `deployments.apps "nullus-api" not found` 로 막혔다.

  **StatefulSet 과 PVC 가 살아남은 건 운이다.** 나열 순서가 `deploy,svc,cm,sa,pod,rs,sts,...` 라서, `deploy` 를 지운 순간 그 스윕을 실행하던 API 파드가 자기 자신을 죽이고 `sts` 차례 전에 멈췄다. 한 칸만 뒤였으면 데이터까지 갔다.

  이제 소유자를 읽고 판단한다. 쿠버네티스는 이미 답을 갖고 있다 — Helm 은 `meta.helm.sh/release-name` 을, 이 플랫폼은 `nullus.io/stack-name` 라벨을 붙인다. 목록을 `-o name` 대신 `-o json` 으로 읽어 소유자와 함께 가져오고, **라벨 → Helm 릴리스 → (고아일 때만) 이름 규칙** 순서로 본다. `nullus-` 접두사는 뺐다(스택이 만드는 `nullus-*` 는 이름을 알고 있으므로 domain 상수로 하나씩 적었다). 스택 이름 부분일치 규칙은 없앴다.

  마지막 안전망으로 **플랫폼이 사는 네임스페이스에서는 이름 기반 정리를 아예 하지 않는다.** 자기 자리는 차트가 Downward API 로 알려준다(`NULLUS_PLATFORM_NAMESPACE`) — 값을 차트에 적지 않으므로 릴리스를 다른 네임스페이스에 깔아도 저절로 맞는다.

  스택 이름이 들어간 와일드카드 TLS 시크릿은 더 이상 지우지 않는다. 스택이 플랫폼의 공용 인증서를 그대로 지정할 수 있기 때문이다 — 이번 스택 설정이 실제로 `secret_name=nullus-wildcard-tls` 를 가리키고 있었다. 고아가 조금 남는 편이 남의 것을 지우는 것보다 낫다.

- **스택이 플랫폼과 같은 네임스페이스에 설치되던 것** (`internal/stack/domain/stack_namespace.go` 신규, `internal/stack/usecase/create_stack.go`, `web/src/features/stack/utils/install-manifest-builders.ts`): 스택 네임스페이스 기본값이 `nullus` 였고 그것은 플랫폼 자신이 사는 곳이었다. 자기 클러스터에 스택을 까는 순간 두 가지가 동시에 깨진다.

  **설치는 실패한다.** 스택의 PostgreSQL 릴리스(`nullus-postgresql`)가 플랫폼 차트의 bitnami postgresql 서브차트와 같은 이름의 리소스를 요구하는데, Helm 은 남의 릴리스 소유물을 인수하지 않는다. `installing_postgresql` 에서 `invalid ownership metadata` 로 멈춘다. **삭제는 더 나쁘다** — 위 항목이 그 결과다.

  이제 스택마다 자기 네임스페이스를 갖는다. 비워 두면 스택 이름에서 만든다(`gitea-jenkins-v1` → `nullus-gitea-jenkins-v1`). RFC1123 라벨 규칙과 63자 제한에 맞춰 자르고, 쓸 수 없는 이름은 `nullus-stack` 으로 떨어진다. 사용자가 직접 플랫폼 네임스페이스를 골라도 막는다.

  화면도 같은 규칙을 쓴다. 설치 마법사가 네임스페이스를 비우면 `nullus` 로 떨어지고 있었으므로 서버만 고치면 UI 설치가 전부 거부당한다. 두 규칙이 갈리지 않도록 테스트로 묶었다. **기존 스택은 자기 네임스페이스를 이미 저장하고 있어 영향받지 않는다.**

- **형식이 깨진 접속 도메인을 그대로 받던 것** (`internal/stack/domain/access_domain.go` 신규, `internal/stack/usecase/create_stack.go`): 접속 도메인 하나가 스택의 모든 주소가 된다 — HTTPRoute 의 hostname, 게이트웨이 인증서의 commonName 과 dnsNames, 도구들의 redirect_uri. 그런데 생성 경로는 값이 비었는지만 보고 형식은 보지 않았다.

  2026-08-20 운영 스택은 `access_domain` 이 `.io` 로 저장돼 있었고, 만들어진 매니페스트는 hostname `jenkins..io`, 인증서 `commonName: .io` / `dnsNames: [.io, *..io]` 였다. 라우팅도 발급도 될 수 없는 값인데 설치는 그대로 시작했다. 이제 스킴·경로·와일드카드·공백을 거부하고, 점으로 나뉜 조각이 둘 이상인지, 빈 조각이나 하이픈으로 시작·끝나는 조각이 없는지 본다. 값을 고쳐 주지는 않는다 — 무엇을 의도했는지는 사람만 안다.

- **한 스택의 모니터링 탭이 다른 스택에도 뜨던 것** (`web/src/features/observability/utils/monitoring-utils.ts`, `monitoring-tab-layout.tsx`): 탭 저장 키가 뷰 단위(`nullus_tabs_stack_v1`)라 스택 A 에서 등록한 탭이 스택 B 를 골라도 그대로 떴다. cluster·cicd 뷰도 같았다. 사용자가 손으로 넣은 주소일 때는 "내가 넣은 게 남아 있네" 로 넘어갔지만, 스택 접속 도메인에서 주소를 미리 채우기 시작하면 그대로 남의 도메인을 안내하는 오작동이 된다.

  키를 스코프별(v2)로 나눴다 — stack 뷰는 stackId, cluster·cicd 뷰는 clusterId 를 쓰고 skip 플래그도 같은 단위로 저장한다. **키만 나누면 부족하다**: 컴포넌트가 마운트된 채 스택만 바뀌면 state 에 남은 이전 스택의 탭이 계속 보인다. `DashboardTabLayout` 이 `key` 로 내부를 갈아끼워 열린 탭·관리 모드·skip 여부까지 함께 초기화한다. v1 키는 지우지 않고 남겨 둔다 — 기존에 등록한 탭은 화면에서 사라지지만 데이터는 남아 있다.
- **배포가 DB 마이그레이션을 건너뛰던 것** (`deploy/helm/nullus/templates/migration-job.yaml`, `deploy/helm/nullus/values.yaml`, `Dockerfile`, `deploy/helm/migration_job_test.go` 신규): 배포된 nullus.io 에 스택 템플릿이 하나도 없었다. 템플릿은 seed 마이그레이션(`000008`/`000031`/`000059`/`000063`/`000069`)으로만 들어오는데, CD(`.github/workflows/cd.yml`)는 `helm upgrade` 와 `rollout restart` 만 돌린다 — 워크플로 전체에 `migrate` 라는 단어가 없다. 차트의 `migration-job.yaml` 은 "마이그레이션은 밖에서 처리한다"는 주석뿐인 빈 파일이었고, 밖에서 돌리는 쪽은 airgap 설치기와 vm-cluster 런북뿐이라 zadara 경로만 비어 있었다. 그래서 배포 DB 는 누군가 손으로 `migrate up` 을 돌린 시점에 멈춰 있었다. 템플릿만 없는 게 아니었다 — `users.password_hash`(`000073`)가 없어 ID/PW 로그인은 500 을 냈다.

  **아무도 실패를 못 본 이유는 실패가 없었기 때문이다.** helm 은 초록불로 끝나고 파드도 Ready 다. 새 코드가 아직 없는 컬럼을 읽을 때가 되어서야 드러난다. 그래서 배포가 스스로 실패하는 자리에 넣는다 — 차트가 `post-install,pre-upgrade` 훅 Job 으로 마이그레이션을 돌리고, 실패하면 `helm upgrade --wait` 가 그 자리에서 멈춘다. 설치 때 `pre-install` 이 아닌 것은 훅이 차트 리소스보다 먼저 돌아 아직 만들어지지도 않은 PostgreSQL 을 기다리게 되기 때문이고, 업그레이드 때 `pre-upgrade` 인 것은 새 코드가 옛 스키마 위에서 도는 창을 없애기 위해서다.

  **Job 이 `migrate` 를 부르는 것과 이미지에 `migrate` 가 있는 것은 별개다.** `deploy/csp/vm-cluster/runbook_csp.sh` 의 Job 이 이미 그 상태였다 — api 이미지 안에서 `migrate` 를 실행하는데 Dockerfile 은 helm 과 kubectl 만 싣고 있어, 돌리면 `migrate: not found` 로 끝난다. golang-migrate CLI 를 이미지에 실어 그 Job 도 같이 살아난다. SQL 과 그것을 적용할 CLI 가 같은 이미지에 있으므로 코드와 스키마의 세대가 어긋날 수 없다.

  DB 접속값은 api Deployment 와 **같은 헬퍼·같은 시크릿**에서 끌어온다(따로 적으면 한쪽만 고쳤을 때 마이그레이션은 성공했는데 API 가 보는 DB 에는 반영이 없다). 비밀번호는 URL 에 끼우기 전에 퍼센트 인코딩한다 — `@ : / ? #` 가 든 비밀번호면 접속 URL 이 갈라진다. 밖에서 돌리는 환경은 `migration.enabled=false` 로 끈다.

- **설치되는 OSS 가 자기 주소를 몰라 OIDC 로그인이 막히던 것** (`internal/stack/adapter/helm/{helm-values,oidc-values}.go`): 도구는 저마다 자기 기본 주소 설정에서 `redirect_uri` 를 만든다. 그 스킴이 Keycloak 에 등록된 redirect 와 다르면 로그인이 `Invalid parameter: redirect_uri` 로 막힌다. Harbor(`externalURL`)·Gitea(`ROOT_URL`)·Jenkins(`jenkinsUrl` — 아예 미설정)·GitLab(`global.hosts.https`) 에서 **같은 실패가 네 번 반복됐다**.

  스킴을 도구마다 하드코딩하면 도구를 추가할 때마다 이 실수가 돌아온다. `toolURLScheme()` 하나로 모으고, 네 도구가 같은 판단을 쓰는지 한 테스트로 묶는다. 갈라지면 그 도구만 로그인이 깨지고, 원인은 인증이 아니라 주소 설정에 있어 찾기 어렵다. 네 번째(GitLab)는 그 뒤라 설치 전에 코드에서 잡았다.

- **Prometheus Operator CRD 가 그것을 쓰는 리소스보다 20단계 뒤에 설치되던 것** (`internal/stack/adapter/helm/orchestrator.go`, `internal/stack/usecase/install_stack.go`): Prometheus 를 고른 스택은 각 도구의 ServiceMonitor 를 켜는데, 그 CRD 는 kube-prometheus-stack 이 가져오고 그 설치는 한참 뒤다. MinIO 에서 `no matches for kind "Probe"` 로 죽었다. ArgoCD 도 같은 상황이었고, MinIO 에서 먼저 죽어 거기까지 가지 못했을 뿐이다. **Prometheus 를 포함한 템플릿은 설치 자체가 불가능한 상태였다** — Prometheus 가 없는 템플릿에서는 ServiceMonitor 를 켜지 않아 드러나지 않았다.

- **스택을 지워도 Keycloak OIDC 클라이언트가 남던 것** (`internal/stack/port/sso_provisioner.go`, `internal/stack/usecase/delete_stack.go`): `DeprovisionSSO` 구현은 진작 있었는데 포트 인터페이스에 없어 stack 모듈이 부를 방법이 없었다. 이미 고친 PVC·Gateway 누수와 같은 모양이고, 프로비저닝 배선이 끊겨 있던 동안에는 만들어지는 것이 없어 보이지 않았다.

  client ID 슬러그도 접속 도메인 대신 네임스페이스에서 뽑는다. 로컬처럼 모든 스택이 같은 도메인을 쓰면 서로의 클라이언트 등록을 덮어쓴다.

- **cert-manager 단계가 매번 2분씩 헛기다리던 것** (`internal/stack/adapter/helm/{cert-manager,kubectl}.go`): `startupapicheck` 은 Helm 훅 Job 이라 설치가 끝나면 사라진다. 재설치 때는 영원히 없는데 `waitForKubectlGet` 이 "없음" 도 재시도 대상으로 보고 60회 × 2초를 꼬박 돈 뒤에야 건너뛴다고 판단했다(실측: 파드는 14시간째 Running, Job 은 없음). 설치 시간이 18분에서 5분 30초로 줄어든 주된 이유다.

  `waitForKubectlGet` 자체는 그대로 둔다. CRD 처럼 곧 만들어질 리소스를 기다리는 경로가 여럿이라, 거기서 "없음" 을 즉시 실패로 보면 설치가 깨진다.


- **스택을 지워도 PVC 가 남아 디스크가 쌓였다** (`internal/stack/usecase/delete_stack.go`): `helm uninstall` 은 PVC 를 지우지 않는다 — StatefulSet 의 `volumeClaimTemplate` 이 만든 것은 애초에 릴리스 소유가 아니고, 차트가 직접 만든 것도 대개 남긴다. 라벨 기반 정리 목록에 `pvc` 가 이미 들어 있었지만 **하나도 지워지지 않았다**. 그 PVC 들에 `nullus.io/stack-name` 라벨이 붙지 않기 때문이다. 실측한 라벨은 Helm 차트 것뿐이었고, 릴리스 라벨조차 없는 것이 있었다 — `data-harbor-redis-0` 는 `release=harbor`, `gitea-shared-storage` 는 `app.kubernetes.io/managed-by=Helm` 하나뿐이다. 그래서 릴리스 라벨로도 전부 잡을 수 없다.

  스택 네임스페이스를 통째로 훑는다. 범위는 스택 자신의 네임스페이스뿐이다 — `cleanupNamespacesForStack` 이 함께 도는 `default`·`nullus`·`envoy-gateway-system` 은 다른 스택이나 사용자의 볼륨이 있을 수 있고, 거기서 `--all` 을 던지면 남의 데이터를 파기한다. 네임스페이스를 모르는 스택은 건너뛴다. `--all` 이 현재 컨텍스트의 기본 네임스페이스를 향하기 때문이다.

  삭제 순서의 맨 끝에 둔다. 릴리스와 StatefulSet 이 살아 있는 동안 PVC 를 지우면 컨트롤러가 곧바로 다시 만든다 — 아래 Gateway 건과 같은 실패 방식이다.

  **되돌릴 수 없는 동작이다.** 스택을 지우면 그 스택의 볼륨 데이터도 함께 사라진다.

- **스택을 지워도 Gateway 가 남아 envoy 파드가 계속 떴다** (`internal/stack/usecase/delete_stack.go`): 삭제 경로는 Gateway 가 **소유한** 리소스(envoy Deployment·Service 등)를 지웠지만, Gateway 와 HTTPRoute 커스텀 리소스 자체를 지우는 코드가 없었다. Gateway 가 살아 있으면 Envoy Gateway 컨트롤러가 그것을 보고 데이터플레인 Deployment 를 곧바로 다시 만든다 — 그래서 지우는 단계가 있어도 파드는 계속 떠 있었다. `helm list` 는 깨끗하게 나오므로 발견도 늦었다(실측: 삭제 2시간 뒤에도 `envoy-<stack>-gateway` 파드가 2/2 Running). 설치·삭제를 반복하면 envoy 파드가 그만큼 쌓인다.

  Gateway·HTTPRoute·GRPCRoute·TCP/TLS/UDPRoute·ReferenceGrant 를 지운다. 순서가 핵심이라 **관리 리소스 삭제보다 먼저** 둔다 — 뒤에 두면 그 사이 컨트롤러가 데이터플레인을 복구해, 방금 지운 Deployment 가 되살아난 채로 삭제가 끝난다. 범위는 스택 자신의 네임스페이스뿐이다. 함께 훑는 `default`·`nullus`·`envoy-gateway-system` 은 다른 스택과 공유될 수 있어 `--all` 로 지우면 남의 게이트웨이가 날아간다.

  `stack-down` 의 잔여물 보고도 helm 릴리스만 보던 것을 고쳤다. 이 누수가 바로 "helm 은 깨끗한데 파드는 살아 있는" 유형이라, 릴리스만 보여주면 지웠다는 잘못된 확신을 준다.

- **Gitea·Jenkins·Harbor·Nexus 는 자원 계획을 아예 받지 못했다** (`internal/stack/adapter/helm/applied-resources.go`, `internal/stack/adapter/helm/resource-defaults.go`): 계획을 세워도 그 단계가 계획을 찾아보지 않으면 아무 일도 일어나지 않는다. `plannedSlotForStep` 에 슬롯 매핑이 없고 `resourceDefaultKeyForStep` 에 자원 키가 없어, 이 넷은 관리자 기본값조차 실리지 않고 차트 기본값으로 깔렸다. Lite 템플릿(Gitea + Jenkins + Harbor + Argo CD)은 도구 넷 중 **셋**이 여기 해당해, `local` 프로파일이 실제로는 Argo CD 하나에만 적용되고 있었다.

  Harbor 는 릴리스 하나가 7개 컴포넌트로 갈라지므로 계획 벡터를 비율로 나눈다 — 그대로 모든 칸에 실으면 릴리스 하나가 계획의 7배를 요청한다(GitLab 이 이미 같은 이유로 비율을 쓴다). 실측: Lite 를 다시 깔았을 때 Gitea 는 requests 없음 → 500m/512Mi, Harbor core 는 하드코딩 100m/256Mi → 계획값 기반 130m/256Mi 로 바뀌었다.

- **Lite 템플릿 설명이 자기 도구 목록과 어긋났다** (`internal/stack/adapter/repository/memory_template.go`): "레지스트리와 모니터링은 뺐습니다" 라고 적혀 있었지만 도구 목록에는 Harbor 가 들어 있다. 마이그레이션 `000072` 의 시드 문구와도 갈렸는데, 프론트의 `TEMPLATE_DESCRIPTION_LOCALE_OVERRIDES` 가 설명 원문을 키로 영문을 찾으므로 문구가 갈리면 영어 화면에서만 번역이 조용히 빠진다.

- **에어갭 API 설치 스크립트가 400 으로 죽었다** (`airgap/scripts/29-install-stacks-via-api.sh`): 스택 생성 요청의 `storage` 에 `plan_mode` 만 담고 있었다. 검증은 `integrated-create` 이면 `database`·`object_storage` 가 **둘 다** `mode=create` 여야 하고, `create` 모드는 `provider_or_engine` 과 `size`(Gi, 0 초과)를 요구한다. 그래서 이 스크립트는 스택을 만드는 첫 호출부터 `STACK_CONFIG_INVALID` 로 실패했다.

  더 큰 문제는 그 앞에 있었다 — 스크립트에 **템플릿 선택이 아예 없었다**. 검증을 통과했더라도 도구를 하나도 고르지 않은 빈 스택을 만들었을 것이다. `TEMPLATE_ID` 를 받아 템플릿 응답의 `tools[]` 를 `StackConfig` 슬롯으로 옮긴다. 버전 표를 스크립트에 복사하지 않는 이유는 그러면 마이그레이션이 차트 버전을 올릴 때마다 에어갭 경로만 낡기 때문이다.

  배포 요청에는 `acknowledge_warnings` 를 실어 보낸다. Pre-Deploy Gate 가 warn 을 내면 명시적 동의 없이 `DEPLOY_COMPAT_WARN_UNACK` 로 막히는데, 무인 설치에는 동의할 사람이 없다. block 판정은 이 값과 무관하게 그대로 막힌다.

- **모바일 폭에서 사이드바가 본문을 짓눌렀다** (`web/src/stores/sidebar-store.ts`): 사이드바(`<aside>`)는 `shrink-0` 로 항상 240px 를 차지하고 접힘은 수동 토글뿐이라 뷰포트를 몰랐다 — 390px 화면에서 본문이 ~150px 로 눌려 히어로가 한 단어씩 쪼개지고 폼·버튼이 잘렸다. 문서 폭은 넘지 않아(가로 스크롤 없음) 오버플로우 지표로는 잡히지 않는 유형이라, 인증 페이지 전역에서 조용히 깨져 있었다. 768px 미만으로 진입하면 사이드바를 기본 collapse(48px 레일)로 두어 본문 폭을 확보한다. 진입 시점 값은 localStorage 에 쓰지 않아 데스크톱의 접힘/펼침 취향을 덮지 않는다. 리사이즈 중 재판정과 오프캔버스 드로어는 후속으로 남긴다(EPIC 모바일/반응형 점검 1차).

- **도구가 없는 템플릿을 편집하면 도구 편집기가 통째로 사라졌다** (`web/src/features/stack/pages/stack-template-page.tsx`): 편집은 "템플릿이 실제로 쓰는 섹션만 편다" 는 규칙을 따르는데, `Empty Template` 은 도구가 하나도 없어 **모든** 섹션이 감춤 대상이 됐다. 그러면 탭 편집기가 `null` 을 반환해 화면에는 그 아래 점선 `+ Add Section` 버튼만 남는다 — 탭 구조로 바꾸기 전(4c2cdb6) 모달처럼 보이지만 실제로는 편집기가 없는 상태다. 도구가 없는 템플릿은 아무 섹션도 감추지 않는다(만들기 모달과 같은 화면이 된다).

  같은 뿌리의 문제가 하나 더 있었다: 감출 섹션을 편집 중의 `form.tools` 로 매 렌더 다시 고르고 있어, **섹션의 마지막 도구를 지우면 그 탭까지 사라져** 방금 지운 것을 되돌릴 수 없었다(GitLab + Argo CD 에서 CD Tool 을 지우면 CI/CD 탭이 증발한다). 감출 목록은 모달을 열 때 한 번만 정한다.

- **화면이 안내하는 도구 버전이 실제 설치되는 버전과 달랐다** (`web/src/features/stack/stores/stack-config-store.ts`): 설치되는 버전은 `internal/stack/domain/connection.go` 하나가 소유하고 백엔드는 그 값이 호환성 매트릭스와 어긋나지 않는지 이미 검사한다(`TestChartVersionsMatchCompatibilityMatrix`). 정작 화면이 보는 표는 그것을 손으로 베껴 온 것이라 지킴이가 없었고, **대조한 11개 중 9개가 갈라져 있었다** — 설치는 Argo CD 7.7.16 을 올리는데 화면은 6.8.0 을, GitLab 은 8.7.2 인데 9.5.1 을 말했다. Prometheus·Grafana·Tempo 는 차트 버전이 아예 없어 템플릿의 helm 버전 칸이 빈칸으로 채워졌다.

  표시 오류로 끝나지 않는 이유는 **템플릿 편집기가 기본값을 이 표에서 가져가기** 때문이다. 관리자가 버전 칸을 손대지 않으면 존재하지 않는 버전이 그대로 템플릿에 pin 되고, 그 템플릿으로 스택을 만들면 설치 전 검사가 매트릭스에 없는 조합이라며 막는다. 값을 맞추고, **Go 상수를 직접 읽어 대조하는 테스트**를 붙였다(`tool-version-catalog.test.ts`). 두 언어 사이에 값을 나르는 생성 단계를 만들 수도 있지만 표가 열 줄 남짓이라 그 배관이 값보다 커진다. 테스트 두 곳에 박혀 있던 리터럴 버전도 표를 참조하게 바꿨다 — 리터럴로 적어 두면 표와 테스트가 각자 출처가 되어 조용히 갈라지고, 실제로 그 숫자들이 뒤처진 상태를 "정상" 으로 굳히고 있었다.

- **역할이 다른데 같은 설명이 붙던 도구** (`web/src/features/stack/utils/tool-copy.ts`): 문구 키가 `stackAddTools.tools.<id>` 하나뿐이라 **한 도구가 역할마다 다른 것을 뜻하는 경우를 표현하지 못했다.** GitLab 은 소스 저장소이면서 패키지 레지스트리인데 둘 다 id 가 `gitlab` 이라, 설치 마법사와 템플릿 편집기 양쪽에서 "GitLab Package Registry" 밑에 "GitLab 소스 코드 관리" 가 붙어 있었다. 키를 **(슬롯, id) 쌍**으로 넓히고 없으면 종전 id 키로 떨어뜨린다 — 실제로 갈라지는 id 는 `gitlab` 하나뿐이라 나머지 27개의 번역을 옮겨 적을 이유가 없다. 직전 커밋이 템플릿 편집기에서 쓰던 "모호하면 설명을 통째로 지운다" 는 임시 방편도 걷어냈다: 그것은 맞는 설명(GitLab CE 의 소스 저장소 설명)까지 함께 지우고 있었다.

  테스트 목이 i18next 의 키 배열·`defaultValue` 를 몰라 배열을 넘기는 순간 `key.split is not a function` 으로 화면이 통째로 죽었다(43건). 목을 실제 동작에 맞췄다 — 목과 실물이 갈라지면 테스트는 화면이 아니라 목을 검사하게 된다.

- **생성한 비밀번호가 CLI 인자로 안전하지 않던 문제** (`internal/stack/adapter/helm/secret-provisioning.go`): `base64.RawURLEncoding` 알파벳(`A-Za-z0-9-_`)은 `-` 로 시작하는 값을 만들 수 있다. 이 비밀번호들은 CLI 인자로 그대로 넘어가므로(`mc`, `gitea admin user`, Nexus 프로비저닝) 그런 값이 나오면 CLI 가 플래그로 파싱해 죽는다 — MinIO post-install 잡이 이렇게 실패해 스택 설치가 phase A 에서 멈췄다. **64분의 1 확률이라 어떤 설치는 통과하고 어떤 설치는 실패해 재현이 어렵다**(같은 코드로 첫 설치는 통과하고 두 번째가 걸렸다). 영숫자만 쓰고 나머지 연산의 편향을 피하려 rejection sampling 을 쓴다. 길이 43 으로 엔트로피는 유지한다.

- **실행되지 않은 파이프라인 단계를 성공으로 그리던 문제** (`web/src/features/cicd/utils/stage-states.ts`): History 탭이 배포 상태 하나로 템플릿에 적힌 모든 단계를 초록 체크로 칠했다. 같은 화면이 바로 아래에서 `0 steps` 라고 밝히면서. 실제로 Jenkinsfile 은 Build·Deploy 2단계인데 템플릿의 4단계가 모두 완료로 보였다 — **돌지도 않은 Test 가 성공했다고 표시된다**. 실제 스텝 결과에서 단계 상태를 만들고, 스텝 정보가 없으면 초록 체크 대신 모른다고 말한다. 단계 목록의 출처도 렌더러로 옮겨(`scaffold.PipelineStageNames`) 템플릿 선언과 스캐폴딩 결과가 어긋나지 않게 계약 테스트로 묶었다.

- **Gitea 재배포가 교착되던 문제** (`internal/stack/adapter/helm/values.go`): Gitea 는 RWO 볼륨 하나에 leveldb 큐 락을 잡는데 차트 기본값이 `RollingUpdate`(maxUnavailable=0)다. 새 파드는 옛 파드가 쥔 락 때문에 뜨지 못하고, 옛 파드는 새 파드가 Ready 가 되어야 내려가므로 영원히 안 내려간다. 첫 설치는 성공하므로 드러나지 않다가 values 를 바꾸는 첫 재배포에서 걸린다.

- **되커밋 자격증명이 빌드 로그에 남던 문제** (`internal/cicd/adapter/scaffold/jenkins_renderer.go`): deploy 단계가 토큰을 URL 에 박아 push 하는데 셸 트레이스가 그 명령을 그대로 찍었다. GitLab 은 CI 변수를 masked 로 등록해 가려 주지만 Jenkins 는 K8s Secret 에서 env 로 온 값을 마스킹하지 않는다 — 빌드 로그를 볼 수 있는 사람이 저장소 쓰기 토큰을 그대로 얻는다.

- **클러스터 밖 API 서버가 스택 내부 주소를 쓰던 문제** (`internal/cicd/adapter/provisioning/bundle_factory.go`): Gitea·Jenkins 의 기본 주소는 서비스 DNS 라 API 서버가 클러스터 안에서 돌 때만 해석된다. 더 중요한 것은 **job 과 Argo CD 에 넘기는 주소가 API 서버의 주소와 다른 관심사**라는 점이다 — 그 둘은 클러스터 안에서 도는 소비자다. 같은 값을 쓰면 job 이 `Unknown server` 로 스캔을 거부하고 Argo 는 `connection refused` 로 동기화에 실패한다. bundle 에 in-cluster 주소를 따로 둔다.

- **Gitea 파드를 워크로드 종류로 찾던 문제** (`internal/cicd/adapter/gitea/token_issuer.go`): 차트 12.7.0 은 Deployment 로 배포하는데 StatefulSet 에 exec 하려 해서 파이프라인 생성만 실패했다. 차트는 버전·설정에 따라 종류가 달라지므로 레이블로 파드를 찾는다. 토큰 폐기도 Gitea CLI 에 없는 명령(`delete-access-token`)을 부르고 있어 API 로 바꿨다.

- **Jenkins CSRF crumb 세션이 유지되지 않던 문제** (`internal/cicd/adapter/jenkins/client.go`): Jenkins 는 crumb 을 세션에 묶어 검증하는데 쿠키 jar 가 없어 매번 세션이 갈렸다 — crumb 이 유효해도 403 이 나고 job 생성이 전부 실패했다. multibranch job 의 `traits` 누락(Jenkins NPE 500)과 Gitea DB 호스트가 기본 네임스페이스를 가리키던 문제도 함께 고쳤다.

- **모달 첫 줄 입력의 라벨 위쪽이 잘리던 문제** (`web/src/components/ui/modal.tsx`): 템플릿 편집 모달의 "Template ID" 가 위가 잘린 채로 떠 있었다. MUI 는 `DialogTitle` 바로 뒤에 오는 `DialogContent` 의 `padding-top` 을 0 으로 만드는데, 이 본문은 `overflow-y: auto` 라 그 경계에서 잘린다. 첫 줄이 외곽선 입력이면 떠 있는 라벨이 상자 위로 나가 있으므로 **라벨의 위쪽 절반이 사라진다**. 여백을 되돌려 준다 — 모든 모달에 적용된다.

- **탭 스트립에 세로 스크롤바가 상시로 뜨던 문제** (`web/src/components/ui/tabs.tsx`): 탭이 화면에 다 들어오는데도 스트립 오른쪽에 스크롤바가 붙어 있었다. 가로 스크롤 때문이 아니다 — `overflow-x: auto` 는 CSS 규칙상 반대 축이 `visible` 이면 그쪽을 `auto` 로 끌어올리는데, 탭 버튼이 활성 밑줄을 구분선 위에 겹치려고 `-mb-px` 로 상자를 **1px** 넘어가 있었다. 그 1px 이 세로 넘침으로 잡혀 스크롤바가 생겼다. 밑줄(`border-b`)을 스크롤 상자 바깥으로 빼고 상자 자체를 `-mb-px` 로 끌어내린다 — 겹침은 그대로 유지되고 넘칠 것은 없어진다. 시각 회귀 58장이 스냅샷 갱신 없이 통과해 픽셀이 같음을 확인했다.

- **직접 배포가 클러스터에 적용하지 않고 성공으로 기록하던 문제** (`internal/cicd/adapter/handler/deploy_app_apply.go`): `POST /cicd/deploy-app` 은 매니페스트를 만들어 응답에 담고 Deployment 레코드를 `status=success` 로 저장하면서 **클러스터에는 아무것도 적용하지 않았다**(완료 시각까지 "지금 + 3초" 로 지어냈다). 화면에는 성공한 배포로 보이는데 실체가 없어, 배포 목록과 클러스터가 어긋나고 사용자는 존재하지 않는 앱의 로그와 파드를 찾게 된다. 이제 생성한 매니페스트를 실제로 적용하고 **상태는 적용 결과를 따른다** — 시작 시점에 `running`, 끝난 뒤 `success`/`failed`. 적용기가 배선되지 않았으면 오류를 돌려준다: 조용히 건너뛰면 예전 상태로 되돌아간다.

- **파이프라인을 지워도 직접 배포한 워크로드가 남던 문제** (`internal/cicd/adapter/kube/workload_deleter.go`): 파이프라인 삭제의 `cluster_resources=true` 는 Argo CD Application 만 지웠다. 매니페스트를 직접 적용하는 경로에는 Application 이 없고 삭제기는 없는 Application 을 성공으로 보므로 **Deployment·Service·Ingress 가 그대로 남았다** — 목록에서는 사라졌는데 클러스터에는 앱이 계속 돈다. 매니페스트 생성기가 모든 리소스에 붙이는 `app` 라벨로 찾아 함께 지운다. 지울 것이 없는 경우(Argo CD 경로)는 성공으로 본다. 정리에 실패하면 파이프라인 레코드는 남긴다 — 레코드가 사라지면 남은 리소스를 찾을 방법도, 다시 시도할 방법도 없어진다.

- **얼어붙은 오버라이드가 플랫폼 계산값을 이기던 문제** (`internal/stack/adapter/helm/platform-owned-values.go`): release values 의 `live` 편집은 배포된 values 를 통째로 읽어 `YAMLOverrides` 에 저장하는데, 거기에는 사용자가 적은 값뿐 아니라 **플랫폼이 계산해 넣은 값도 함께 얼어붙는다**. 오버라이드는 병합의 맨 마지막이라 그 스냅샷이 이후의 재계산을 영원히 이긴다. 실제로 두 가지가 이 경로로 깨졌다. (1) `global.psql.host` 가 스냅샷 시점의 네임스페이스에 묶여, 설정을 다른 네임스페이스로 옮기면 GitLab 이 **삭제된 스택의 PostgreSQL** 을 가리켰다 — export/import 도 이 값을 다시 쓰지 않으므로 그대로 재현된다. (2) GitLab 번들 Prometheus 의 메모리 한도 328Mi 가 얼어붙어, OOM 을 막으려 둔 자원 하한을 이기고 CrashLoopBackOff 를 재현했다(예전에 한 번 고친 증상이 되살아난 것이다). 병합이 끝난 뒤 **배선에 해당하는 값만** 다시 못박는다 — 자원·프로브 같은 실제 사용자 의도까지 되돌리면 오버라이드 기능이 무의미해진다. 값이 실제로 달랐을 때만 이유와 함께 경고를 남긴다.

- **GitLab 번들 Prometheus 를 설치하지 않는다** (`internal/stack/adapter/helm/resource-defaults.go`): 스택은 이미 kube-prometheus-stack 을 세우고 라우트·대시보드·모니터링 화면이 모두 그쪽을 본다 — 번들 쪽은 아무도 읽지 않으면서 메모리만 먹고 스택의 자원 계획 아래에서 OOMKilled 로 죽었다. 자원 하한으로 증상만 가리던 코드를 걷어내고 아예 끈다.

- **로그 저장소로 Loki 를 골라도 OpenSearch 가 설치되던 문제** (`internal/stack/adapter/helm/helm-values.go`): 화면은 Loki 를 고를 수 있게 열어 두는데 `resolveChartSpecForStep` 에 `loki` 분기가 없어 default(OpenSearch)로 떨어졌다. 함께, 모니터링의 워크로드 접두사가 `opensearch` 로 고정돼 있어 Loki 를 고르면 **설치는 정상인데 화면에서만 "0 파드 warning"** 으로 남던 것도 고쳤다(고른 제품에 따라 접두사를 정한다). 수집과 검색이 같은 제품이면 릴리스도 하나이므로 한 번만 센다.

- **차트가 상태색을 계열색으로 쓰던 문제** (`web/DESIGN.md`, `web/src/features/observability/components/monitoring-chart-widgets.tsx`): CPU/Memory 차트가 Limit 을 `--color-warning`(갈색), Current 를 `--color-success`(초록)로 그렸다. 한도와 현재값은 **정상 설정값과 측정값인데도** 색이 "경고"·"성공" 이라고 말해, 아무 문제 없는 차트가 문제 있는 것처럼 읽혔다. 계열 팔레트(`chart-1/2/3`)를 DESIGN.md 에 두고 상태색은 상태에만 남긴다 — 값은 색각 이상 분리도와 표면 대비를 라이트·다크 양쪽에서 검증한 것이고, 라이트의 `chart-3` 은 흰 면 대비가 3:1 미만이라 범례·직접 라벨이 반드시 함께 있어야 한다는 조건까지 문서에 적었다. 함께: 점선 전면 격자를 가로선만·10% 농도로(격자가 데이터보다 먼저 보였다), 도넛의 잉크색 굵은 테두리를 면 색 2px 로(조각보다 테두리가 도드라졌다), 툴팁·범례 글자가 테두리 토큰을 입어 배경에 묻히던 것을 글자 토큰으로.

- **OpenTelemetry 아이콘이 비활성처럼 보이던 문제** (`web/public/tool-icons/opentelemetry.svg`): `fill="#FFFFFF"` 라 흰 카드 위에서 보이지 않았다. 브랜드색으로 교체했다. (같은 이유로 `github.svg` 도 흰색이지만, 검정으로 바꾸면 다크 테마에서 반대로 사라져 테마별 처리가 필요하므로 남겨 뒀다.)

- **스택 상세 STORAGE 칸의 이름이 세로로 접히던 문제** (`web/src/features/stack/components/pipeline-topology.tsx`): 버전 칸이 `shrink-0` 이라 MinIO 의 `RELEASE.2024-12-18T13-15-44Z` 가 폭을 다 가져가 이름 칸이 0 이 되고, 고정 폭 카드 안에서 "minio" 가 한 글자씩 세로로 접혔다. 이름이 읽히는 폭을 먼저 보장한다.

- **설치 리소스 값이 Helm 에 한 번도 실리지 않던 문제** (`cmd/api/main.go`, `internal/stack/adapter/helm/resource-defaults.go`): 마법사에서 고른 규모(Local/Startup/…)와 OSS별 리소스 조정이 클러스터에 반영되지 않고 있었다. 원인이 둘이었다 — `WithResourceDefaultRepository` 가 `main.go` 에서 배선되지 않았고, 사용자가 조정한 `AppliedResourceOverrides` 는 저장만 되고 읽는 곳이 없었다. 배선 누락이 다시 생기지 않도록 `OrchestratorOption` 이 전부 `main.go` 에서 쓰이는지 AST 로 검사하는 테스트를 뒀다. 아울러 소수 Gi 값이 파드 스펙에 `257698037760m`(밀리바이트)로 남던 문제도 고쳤다 — 0.24Gi 같은 값이 `246Mi` 로 나간다.

- **⚠️ metrics-server 가 스택 네임스페이스에 설치돼 클러스터의 모든 네임스페이스 삭제를 교착시키던 문제** (`internal/stack/adapter/helm/helm_step_metadata.go`): 이 차트가 만드는 `APIService v1beta1.metrics.k8s.io` 는 cluster-scoped 라, 스택을 지우면 Service 만 사라지고 APIService 는 죽은 대상을 계속 가리킨다. 그러면 API discovery 가 실패해 **무관한 네임스페이스까지 전부 Terminating 에 갇힌다** — 실제로 스택 셋이 이틀 넘게 갇혀 있었다. `kube-system` 으로 못박는다. cert-manager 가 같은 이유로 이미 자기 네임스페이스를 고정하고 있었다.

- **GitLab 번들 Prometheus 가 OOM 으로 죽던 문제** (`internal/stack/adapter/helm/resource-defaults.go`): 자원 규모를 낮춘 구성에서 메모리 한도가 328Mi 가 되어 기동 중 OOMKilled(exit 137)로 34번 재시작하며 CrashLoopBackOff 에 갇혔다 — 스택은 "실행 중" 인데 파드 하나가 영원히 안 뜨는 상태다. Prometheus 의 메모리는 스택 크기가 아니라 긁는 대상 수와 WAL 재생에 좌우되므로 비율만으로는 맞출 수 없다. webservice·sidekiq·redis 가 이미 쓰고 있던 하한/상한 방식을 적용했다(한도 1~2Gi). 한도를 1Gi 로 올린 뒤 사용량은 311Mi 로 안정됐다 — 옛 한도 바로 아래였으니 조금만 튀어도 죽던 값이다.

- **모니터링 대시보드의 CI/CD 탭이 파이프라인이 있는 클러스터에서 잠기던 문제** (`web/src/features/observability/pages/monitoring-page.tsx`): 탭을 클러스터가 선언한 타입으로 열고 있었다. 파이프라인이 사는 클러스터는 `types=['pipeline']` 이라 탭이 잠기고, 탭이 열리는 `target` 클러스터에는 파이프라인이 하나도 없어 정상 구성에서 지표가 어디서도 안 나왔다. 등록 타입은 사람이 손으로 적는 값이지만 파이프라인의 `cluster_id` 는 이 화면이 그리려는 데이터 자체다 — 그것으로 연다. 첫 화면이 `clusters[0]` 을 골라 빈 클러스터가 잡히던 것도 스택이 있는 첫 클러스터로 바꿨다.

- **id 를 이름 자리에 넣어 보여주던 곳들** (`internal/stack/adapter/handler/stack_handler.go`, `web/src/features/stack/api/stack-normalizers.ts`, `web/src/features/cicd/pages/cicd-list-page.tsx`): 스택 이력의 "클러스터" 열에 `c75747e4-…`, CI/CD 목록의 "스택" 열에 `stk_c073…` 이 떴다. 이름을 못 찾으면 id 로 대신하고 있었는데, 이름이 아닌 것을 이름 자리에 두면 사용자는 그게 이름인 줄 알고 실제 상황(스택이 지워졌다)을 놓친다. 목록 응답에 `cluster_name` 을 넣고, 못 찾으면 빈 값을 줘서 화면이 `-` 나 "삭제됨" 으로 그리게 했다.

- **스택 이력 화면의 잘못된 정보** (`web/src/features/stack/pages/stack-history-page.tsx`): "현재" 배지와 롤백 버튼이 정확히 거꾸로였다 — 현재 버전을 목록 첫 행으로 봤는데 API 가 오름차순이라, 지금 돌고 있는 버전을 롤백 대상으로 내놓고 되돌아갈 버전에는 버튼이 없었다. 설정 스냅샷은 중첩 객체를 `String()` 으로 찍어 전부 `[object Object]` 였다. 그리고 한 스택의 이력만 보는 화면인데 스택 이름·클러스터를 행마다 반복해 252px 를 먹어 "작업" 열이 칸 밖으로 밀렸다.

- **라이트 테마에서 회색 덩어리로 뜨던 패널 6곳** (`web/src/__tests__/surface-tokens.test.ts` 외): 면을 글자색으로 만들고 있었다(`color-mix(--color-text-primary 45%)`). 다크에서는 흰색 45% 라 적당한 회색이지만 라이트에서는 검정 45% 라 진회색 면이 되고 그 위의 글자가 묻힌다 — 본문 대비 1.97:1 이었다. `--color-surface-sunken` 으로 바꿔 5.44:1 이 됐다. `bg` 에 글자색을 12% 넘게 쓰면 실패하는 소스 스캔 테스트를 뒀다.

- **좁은 창에서 상세 레일이 목록을 짓누르던 문제** (`web/src/components/shared/list-detail-panel.tsx`): 상세가 `shrink-0` 고정폭이라 창이 좁아지면 상세는 폭을 지키고 목록만 줄었다 — 960px 창에서 목록 290px / 상세 380px 로 뒤집혀 7개 컬럼짜리 표가 290px 안에서 가로 스크롤됐다. `xl` 아래에서는 위아래로 쌓는다. 폭은 인라인 style 이 아니라 CSS 변수로 넘긴다 — style 로 박으면 미디어 쿼리로 되돌릴 수 없다.

- **⚠️ 라이트 테마가 와이어프레임처럼 보이던 문제** (`web/src/theme/tokens.generated.css`, `web/DESIGN.md`): 배포본을 본 두 사람이 "흰색 배경에서 스켈레톤 같은 느낌이고 가독성이 떨어진다"고 지적했다. 원인은 셋이었다. 하나, 카드 배경(`--color-surface-card: #f8fafc`)과 페이지 배경(`body #f8fafc`)이 **같은 색**이었다 — 대비 1.00:1 이라 카드가 배경에 녹아 사라졌다. 둘, 면을 나누는 유일한 수단이 된 보더가 `#1f2937`(거의 검정, 카드 대비 14.03:1)이라 본문 텍스트보다 강하게 튀었다. 흰 종이에 검은 선만 남은 상태다. 셋, 그림자·elevation 토큰이 **하나도 없어서** 라이트 테마에는 깊이를 표현할 수단이 아예 없었다(다크는 표면 밝기 차로 버티고 있었다). 이제 카드 `#ffffff` / 페이지 `#f4f6f8` 로 면을 나누고(1.08:1), 보더는 `#cbd5e1`(1.48:1)로 낮추고, elevation 3단을 신설해 라이트는 그림자로 다크는 표면 밝기 차로 깊이를 만든다. 페이지 배경을 낮추면서 AA 를 놓치게 된 `--color-text-muted` 도 함께 조정했다(`#64748b` → `#5f6f85`).

- **다크 테마 보조 텍스트가 WCAG AA 에 미달** (`web/src/theme/tokens.generated.css`): `--color-text-muted: #64748b` 가 카드에서 3.89:1, 페이지 배경에서 4.16:1 로 둘 다 4.5:1 을 넘지 못했다. `#8496a9` 로 올려 6.10 / 6.52 가 됐다.

- **정의 없이 참조되던 CSS 토큰 3개** (`web/src/theme/tokens.generated.css`): `--color-primary`(5곳)·`--color-border`(2곳)·`--color-text-tertiary`(1곳)를 코드가 쓰는데 `index.css` 에 선언이 없었다. 값이 비면 해당 선언이 통째로 무효가 된다. 특히 `--color-primary` 는 모니터링 탭의 "흰 텍스트 + primary 배경" 버튼의 배경이라, **라이트 테마에서 사실상 보이지 않는 버튼**이었다. 생성기가 별칭으로 정의해 셋 다 살렸다.

- **라이트 테마만 surface 토큰의 의미가 뒤집혀 있던 문제** (`web/src/theme/tokens.generated.css`): 다크는 `surface-base` 가 페이지 배경이고 `surface-card` 가 올라온 표면인데, 라이트만 base=`#ffffff` / card=`#f8fafc` 로 반대였다. 두 테마를 같은 의미로 통일했다(라이트 base=`#f4f6f8`, card=`#ffffff`).

- **한국어 사용자에게 영문이 노출되던 번역 키 9개** (`web/src/i18n/ko.json`): `stackTemplatePage.actions.duplicateTemplate`, `stackList.table.cluster` 등이 `en.json` 에만 있어서 `t()` 의 인라인 폴백(영문)이 그대로 화면에 나왔다. 9개를 채우고 정합 테스트(양방향 키 일치·죽은 키·보간 변수 일치)로 고정했다.

- **`Card` 의 `iconBg`/`iconColor` prop 이 동작하지 않던 문제** (`web/src/components/ui/card.tsx`): 삼항의 양쪽 분기가 같은 값이어서 무엇을 넘겨도 항상 indigo 였다. 디자인시스템의 "기능별 색상 매핑"(스택=indigo, 템플릿=emerald, CI/CD=amber …)이 문서에만 있고 코드에 반영되지 않고 있었다.

- **만들어졌지만 접근할 수 없던 화면 4개 배선** (`web/src/app/routes.tsx`, `web/.../sidebar.tsx`): 컴포넌트는 있는데 라우트에도 사이드바에도 연결돼 있지 않아 어디에서도 열 수 없었다. 특히 토큰 관리는 백엔드에 API 가 9개(조회·회전·승인·일시중지·재인증·이벤트) 있는데 화면만 끊겨 있어 **회전 실패나 승인 대기 상태를 UI 로 확인할 방법이 없었다**. `/cicd/golden-paths`, `/admin/token-management`, `/stack/deployments/:deploymentId/retry-history` 를 새로 연결하고, 재배포 기록은 스택 목록 이력 패널에서 진입할 수 있게 버튼을 붙였다. 그리고 `/cicd/create` 는 개발자 셀프서비스 화면을 렌더링하고 있었다 — 정작 파이프라인 생성 화면이 자기 안에서 이 경로로 이동하므로 템플릿을 고르면 엉뚱한 화면으로 튕겼다. 원래 페이지로 바로잡았다.

- **역할별 시작 경로가 로그인과 홈에서 달랐다** (`web/src/features/auth/role-landing.ts`): 로그인은 developer 를 `/cicd/developer-deploy` 로 보내는데 홈의 시작 버튼은 `/cicd/templates` 로 보냈다. 사이드바는 CI/CD 템플릿을 developer 에게 숨기므로 **홈에서 한 번 들어가면 메뉴로 다시 찾아갈 수 없었다**. 두 곳이 각자 목록을 들고 있던 것이 원인이라 단일 출처 모듈로 모았다.

- **라우트 등록기가 정의만 되고 배선되지 않은 것 2건** (`cmd/api/main.go`): `PipelineHandler.RegisterStackRoutes`(`GET /api/v1/stacks/:stackId/pipelines`)와 `RetryHistoryHandler.RegisterRoutes`(`GET /api/v1/stacks/:id/retry-history`)가 호출되지 않아 404 였다. 앞의 것은 프론트가 `?stack_id=` 쿼리 방식을 써서, 뒤의 것은 그 API 를 쓰는 화면 자체가 라우팅돼 있지 않아 드러나지 않았다. 이런 누락은 컴파일도 테스트도 통과하고 해당 엔드포인트만 404 가 되므로, `main.go` 를 파싱해 정의된 등록기가 전부 호출되는지 확인하는 테스트(`cmd/api/wiring_test.go`)를 함께 넣었다. 의도적으로 등록하지 않는 것은 사유와 함께 목록에 적고, 그 목록이 낡는 것도 같은 테스트가 잡는다.

- **이미 있는 저장소에 다시 프로비저닝하면 스캐폴딩이 기존 파일을 덮어쓰던 문제** (`internal/cicd/usecase/provision_app_project.go`, `internal/cicd/port/scm.go`): `CommitFiles` 는 upsert 라 재실행 때마다 `deploy/deployment.yaml` 의 이미지 태그가 초기값(`:bootstrap`)으로 되돌아갔다. 그 태그는 레지스트리에 없으므로 **돌던 배포가 ImagePullBackOff 로 떨어졌다가 CI 가 한 바퀴 더 돌아야 복구된다**(실측 약 3분). 사용자가 고친 Dockerfile·워크플로·매니페스트도 함께 사라지고, 자동화 토큰으로 만든 커밋이라 파이프라인까지 매번 다시 돈다. `EnsureProject` 가 새로 만들었는지(`SCMProject.Created`)를 돌려주고, 기존 저장소면 스캐폴딩과 공용 프로젝트 README 를 쓰지 않는다. 건너뛴 사실은 응답의 `scaffold_skipped` 와 경고로 알린다 — 조용히 넘기면 파일이 갱신된 줄 알고 배포가 예전 매니페스트로 도는 이유를 엉뚱한 데서 찾게 된다.

- **자리표시자 Dockerfile 이 고른 포트에서 듣지 않던 문제** (`internal/cicd/adapter/scaffold/renderer.go`): `FROM nginx:alpine` + `EXPOSE <포트>` 만 넣었는데 nginx 는 80 에서 듣고 `EXPOSE` 는 바인딩을 바꾸지 않는다. Service·Deployment·HTTPRoute 는 사용자가 고른 포트를 가리키므로 **첫 배포가 "파드는 Running 인데 아무도 응답하지 않는" 상태로 끝난다** — 자리표시자에 readinessProbe 가 없어 Argo CD 도 Healthy 로 보고한다. 이제 그 포트를 듣도록 nginx 설정을 함께 쓴다(80 이면 기본값 그대로 둔다).

- **외부 SaaS 도구로 만들어진 죽은 토큰 소스 정리** (`db/migrations/000061_prune_external_scm_token_sources.up.sql`): 새로 만들지 않도록 막았지만 이미 만들어진 행은 남아, 회전 컨트롤러가 주기마다 실패하고(실측 `retry_count` 19, `status=failed_manual`) 사용자 PAT 항목과 provider 가 같아 연동 조회를 모호하게 만든다. `token_type='reissue'` 인 `github`·`github-actions`·`ghcr` 행만 소프트 삭제한다 — 마법사에 넣은 PAT 는 `token_type='pat'` 이라 이 조건이 없으면 살아 있는 자격증명까지 지운다. `token_rotation_events` 외래키 때문에 하드 삭제는 이력을 끊으므로 `deleted_at` 만 채우고, `metadata.pruned_by` 표식으로 down 이 이 마이그레이션이 지운 행만 되살린다.

- **배포는 성공했는데 공개 엔드포인트 검증만 실패하던 문제** (`cd.yml` 의 `deploy-zadara`): `v0.4.1` 태그 배포에서 `helm upgrade` 와 두 deployment 의 `rollout status` 가 모두 성공한 직후 `https://nullus.io/` 가 502 를 돌려줘 잡이 실패로 끝났다. 잡이 끝난 뒤에도 서비스는 멀쩡했다 — 파드가 Ready 인 것과 ingress 가 새 엔드포인트로 수렴하고 옛 파드가 빠지는 것은 다른 일이고, 그 짧은 틈에 한 번뿐인 curl 이 걸린 것이다. 배포가 아니라 검증이 불안정했다. 12초 간격으로 최대 10회까지 기다린다. 이미 열려 있으면 첫 시도에 통과하므로 정상 배포가 느려지지는 않는다.

- **Harbor·Nexus 가 모니터링에서 통째로 빠지던 문제** (`internal/stack/domain/tool_workload.go`): 설치 도구 목록을 만드는 함수가 9개 카테고리만 열거하고 `container_registry`·`package_registry` 를 누락해, 파드가 정상이어도 두 도구가 어느 화면에도 보이지 않았다. 이 함수 하나가 OSS 목록·요약 KPI·Tool Health 표를 모두 먹이므로 해당 파드는 CPU·메모리·Ready Pods 합계에서도 빠져 있었다. 판단 규칙을 `domain.InstalledToolWorkloads` 로 끌어올려 스택 화면과 플랫폼 대시보드가 같은 기준을 쓰게 한다. Nexus 는 컨테이너 레지스트리와 패키지 저장소를 겸할 수 있어 그대로 두면 같은 파드가 두 번 잡히므로 백엔드·프론트 양쪽에서 이름 기준으로 한 번만 남긴다.

- **배포 API 5개가 인증 없이 열려 있던 문제** (`internal/stack/adapter/handler/deploy_handler.go`): `deployHandler` 가 인자로 받은 `v1` 에서 `v1.Group("/stacks")` 를 새로 만들어, 경로만 같고 `main.go` 가 구성한 `stacks` 그룹의 인증 체인을 타지 않았다. `deploy`·`retry`·`continue`·`status`·`deploy/logs` 가 운영 모드에서 미인증으로 호출 가능했다. 웹 파드가 `/api/` 를 백엔드로 프록시하므로 ingress 를 켠 배포에서는 인터넷에서 닿는다.

- **레이트리밋의 인증 한도가 적용되지 않던 문제**: `RateLimiter` 를 전역 `e.Use` 로만 붙였는데 인증 미들웨어는 그룹에만 붙어, Echo 실행 순서상 리미터가 돌 때 사용자를 알 수 없었다. `Authenticated`(300/분) 는 도달 불가능한 죽은 설정이었고 운영에서도 전원이 IP당 30/분을 나눠 썼다.

- **브라우저 WebSocket 이 인증을 통과할 수 없던 문제** (`internal/shared/middleware/ws_subprotocol.go`): 브라우저는 WebSocket 에 `Authorization` 헤더를 붙일 수 없다. `Sec-WebSocket-Protocol` 로 받은 토큰을 헤더로 옮긴 뒤 기존 검증을 그대로 태운다. 쿼리 파라미터를 쓰지 않은 것은 토큰이 액세스 로그·프록시 로그에 남기 때문이다.

- **스택 삭제가 Harbor·Nexus 릴리스와 Argo CD CRD 를 남기던 문제** (`internal/stack/usecase/delete_stack.go`, `internal/stack/domain/helm_releases.go`): 삭제 대상 릴리스 목록에 `harbor`·`nexus` 가 없어 파드와 PVC 가 그대로 남았다 — 아래 `external-secrets`·`metrics-server` 누락과 같은 원인이라 두 릴리스도 단일 출처 `InstalledHelmReleaseNames` 에 등록했다. 또 Argo CD 가 기동하며 스스로 만드는 `default` AppProject 는 `helm uninstall` 로 지워지지 않는데, CRD 정리 가드가 이를 "다른 스택이 사용 중" 으로 오인해 정리를 영구히 건너뛰었다 — 남은 CRD 가 이전 네임스페이스 소유권을 물고 있어 다음 스택 설치가 `invalid ownership metadata` 로 실패했다.

- **`auth.mode=oidc` 인데 issuer 가 비면 조용히 전부 401 이 되던 문제** (`internal/shared/config/auth_validation.go`): JWKS 를 받을 수 없어 모든 요청이 거절되는데 원인이 로그에 드러나지 않았다. 기동 시점에 명시적으로 실패시킨다. `session` 을 운영 모드로 켜면 "인증이 강제되지 않는다" 는 경고를 남긴다. development 는 인증 미들웨어를 붙이지 않으므로 두 검사에서 제외한다.

## [0.4.1] - 2026-08-10

### Added

- **v0.4.1 릴리즈 파이프라인 검증**: `-alpha` 접미사를 뗀 `v0.4.1` 패치 릴리즈 자동화 파이프라인(멀티 아키텍처 이미지 빌드·Helm 차트 게시·Release 본문 자동 렌더링·Zadara Cloud 배포) 검증.

## [0.4.0-alpha] - 2026-08-09

### Added

- **CHANGELOG 누락과 릴리즈 중복을 CI 가 차단** (`scripts/check_changelog.py`, `Lint Review` 의 `📝 CHANGELOG Check`): 릴리즈 정책 §4.2 는 CHANGELOG 갱신을 PR 작성자의 의무로 규정하고 PR 템플릿 체크박스를 두기로 했으나, 체크박스는 차단 장치가 아니라 실제로 #114 가 CHANGELOG 없이 머지됐다 — GitLab 저장소 프로비저닝과 Argo CD 연동이라는 기능 본체가 릴리즈 노트에서 통째로 빠졌고, 릴리즈를 자를 때 커밋 36건을 손으로 대조해 17건을 백필해야 했다. 이제 동작이 바뀌는 파일을 고치고 `CHANGELOG.md` 를 건드리지 않으면 CI 가 실패한다(`no-changelog` 라벨로 면제, 문서·테스트 전용은 자동 면제). 같은 검사가 릴리즈를 자른 뒤 `main` 을 되머지할 때 생기는 `[Unreleased]`↔릴리즈 섹션 중복도 잡는다 — 이 역시 실제로 발생해 8건이 양쪽에 남아 있었다. 검사기는 로컬에서도 그대로 돈다.

- **Zadara Cloud PoC 배포 산출물** (`deploy/csp/zadara/`): `values-zadara.yaml`(워커 1대·NodePort ingress·local-path 스토리지 기준)과 배포 런북 `README.md`.

- **태그 push 로 릴리즈·배포까지 자동화** (`cd.yml`): `create-release` 가 CHANGELOG 의 해당 버전 섹션을 릴리즈 본문으로 쓰고(없으면 자동 생성 노트) GA 이전 버전은 프리릴리즈로 표시한다. `deploy-zadara` 가 bastion SSH 로 Zadara 클러스터에 `helm upgrade` 를 수행하고 공개 엔드포인트 2곳이 200 인지까지 확인한다. `environment: zadara` 로 실배포 직전 승인 게이트를 걸 수 있다. 필요한 secrets: `ZADARA_SSH_KEY`·`ZADARA_HOST`·`ZADARA_USER`·`NULLUS_DB_PASSWORD`·`NULLUS_ENCRYPTION_KEY`.

- **Zadara Cloud PoC 운영 스크립트** (`deploy/csp/zadara/`): 웹 UI 터널(`tunnel.sh`), 로컬 kubectl kubeconfig(`kubeconfig.sh`), 표준 포트 노출(`expose-web.sh`), apiserver 노출(`expose-apiserver.sh`, 기본 미사용), Keycloak realm 구성(`setup-keycloak-realm.sh`), Let's Encrypt TLS(`setup-tls.sh`).

- **차트에 SPA 런타임 설정 값 추가**: `web.auth.{mode,oidcProvider,oidcAuthority,oidcClientId}`. 비우면 이미지에 빌드된 값을 그대로 쓴다.

### Changed

- **브랜치 명명 규칙을 중첩형으로 단일화** (컨벤션 v3): `CLAUDE.md` 는 `feat/<module>/<description>`, `Nullus_PR_커밋_컨벤션.md` v2 는 `feat/stack-tools-wizard` 로 서로 다르게 규정해 실제 브랜치가 34:33 으로 갈려 있었다(릴리즈 정책 §13-6 미해결 과제). 최근 브랜치가 전부 중첩형이라 **`<type>/<module>/<desc>` + `feat`/`fix`/`chore` 3종**으로 정하고 세 문서를 맞췄다. 기존 브랜치는 그대로 두고 신규 생성만 따른다.

- **릴리즈 본문에 설치법·산출물 경로·CHANGELOG 링크 추가** (`create-release`): 기존에는 CHANGELOG 섹션만 그대로 실어, `v0.4.0-alpha` 기준 항목 55개가 아무 안내 없이 먼저 나왔다. 릴리즈 페이지만 보고도 무엇을 어떻게 받는지 알 수 있도록 `helm install` 명령, 이미지·차트 경로, CHANGELOG·릴리즈 정책 링크, 직전 태그와의 compare 링크를 앞에 붙인다. 프리릴리즈면 그 사실도 맨 위에 밝힌다.

- **PR 이벤트 트리거에 `synchronize`·`edited` 추가** (`lint-review.yml`): 지적을 고쳐 push 해도 검사가 다시 돌지 않아, 통과시키려면 PR 을 close/reopen 해야 했다. CHANGELOG 검사처럼 "고치고 다시 밀면 통과" 가 전제인 검사는 이대로면 성립하지 않는다.

- **`runbook_csp.sh`의 레지스트리·이미지 태그 기본값 교정**: `REGISTRY`를 실재 경로(`ghcr.io/cloud-nullus/nullus`)로 바로잡고, 프리릴리즈에 존재하지 않는 `IMAGE_TAG=latest` 대신 비워 두어 차트 `appVersion`으로 폴백한다. 마이그레이션 Job이 이미지 레퍼런스를 문자열로 조립하므로 배포 시작 전에 태그를 한 번 확정한다.

- **스택 설치 경로의 리소스 이름 리터럴을 도메인 상수로 통일**: 스택 설치 오케스트레이터 및 어댑터 곳곳에 흩어져 있던 리소스 이름 리터럴들을 `internal/stack/domain` 및 `internal/shared/domain` 상수로 통일했다. 설치 경로의 리소스 명칭과 상수 정의가 어긋나지 않도록 `connection_contract_test.go` 통합 검증 테스트를 추가해 정합성을 고정했다.

### Fixed

- **QEMU arm64 크로스빌드 시 npm ci Illegal instruction 크래시 방지** (`web/Dockerfile`): React/Vite 정적 자산 빌드 단계는 아키텍처에 독립적이므로 `FROM --platform=$BUILDPLATFORM node:22-alpine AS builder`를 도입해 호스트 네이티브(x86_64)에서 고속 빌드되도록 수정했다. QEMU 에뮬레이션 하에서 발생하는 Node 22 V8 JIT 크래시를 방지하고 Web 이미지 빌드 시간을 ~25분에서 59초로 단축했다.

- **같은 커밋에서 CD 가 두 번 돌던 문제**: `cd.yml` 은 `main` push 와 `v*` 태그 push 양쪽에 걸려 있다. 릴리즈를 머지하고 곧바로 태그를 밀면 같은 커밋으로 두 런이 동시에 시작해 arm64 크로스빌드가 통째로 두 번 돈다 — `ec123dc` 에서 실제로 발생했다. 태그 런이 브랜치 런의 상위집합(차트·릴리즈·배포까지)이므로 커밋 SHA 기준 `concurrency` 로 묶어 앞선 런을 접는다. 태그는 언제나 그 커밋이 브랜치에 올라간 뒤에 밀리므로 남는 쪽이 태그 런이다.

- **OpenBao 운영 모드 전환 및 ESO 시크릿 평면 구축**: dev 모드로 작동하던 OpenBao를 영속 스토리지 기반 운영 모드로 전환하고, 정적 토큰 인증을 Kubernetes Auth 기반 단기 자격으로 교체했다. OpenBao에 보관된 시크릿이 External Secrets Operator(ESO)를 거쳐 최종 애플리케이션 파드까지 안전하게 전달되도록 주입 경로를 구성했다.

- **OSS OIDC 클라이언트 자동 프로비저닝 기능 추가**: 스택 설치 시 OSS 애플리케이션의 OIDC 클라이언트를 Keycloak에 자동으로 등록하는 SSO 핸드오프 경로를 구현했다. 클라이언트 시크릿을 플랫폼이 생성하여 OpenBao에 안전하게 기록하고 Keycloak에 즉시 동기화하도록 연동했다.

- **시크릿 회전 후 소비자 워크로드 반영(Rolling Restart) 구현**: 회전된 시크릿이 실제 서비스에 즉시 반영되도록 시크릿 소비 워크로드를 재시작하는 단계를 추가했다. 시크릿 소비 방식(환경변수·파일 마운트 등)에 따라 재시작 필요 여부를 판별하여 프로바이더별 정책으로 분기 처리하도록 배선했다.

- **에어갭 무인 설치의 백엔드 API 경로 통합**: Helm CLI를 직접 호출해 백엔드를 우회하던 기존 에어갭 설치 방식을 정식 백엔드 API 경로로 통합했다. 설치 과정에서 인-클러스터 자기 자신을 클러스터 목록에 자동 등록하고, 부트스트랩 자격증명의 안전한 폐기 및 멱등한 재발급 흐름을 추가했다.

- **GitLab 저장소 자동 프로비저닝 및 Argo CD 연동**: CI/CD 파이프라인 생성 시 GitLab 앱 저장소와 빌드 스캐폴딩(.gitlab-ci.yml, Dockerfile, K8s 매니페스트)을 자동으로 생성하고, GitLab Runner 빌드 이미지와 Argo CD GitOps 배포까지 이어지는 엔드투엔드 연동 경로를 구현했다.

- **스택 접속 정보 API 도입 및 리소스 이름 단일 출처화**: Helm values와 프런트엔드 안내 문구에 파편화되어 하드코딩되어 있던 Secret·서비스 이름을 `internal/stack/domain/connection.go` 상수로 단일 출처화했다. `GET /api/v1/stacks/:stackId/connection-info` 엔드포인트를 통해 서버가 확정한 정합성 있는 접속 정보를 내려주고, 프런트엔드는 응답 데이터를 직접 구동해 표시하도록 개선했다.

- **컨테이너 레지스트리로 Harbor / Nexus 선택 가능** (스택 템플릿 `gitlab-harbor-v1`·`gitlab-nexus-v1` 추가): 기존에는 GitLab 내장 레지스트리뿐이었다. 템플릿은 Harbor 를 도구로 명시하면서도 **설치 단계가 아예 없어**, 고르면 CI 가 이미지를 올릴 곳이 존재하지 않았다. `installing_harbor`·`installing_nexus`·`provisioning_nexus` 를 설치 DAG 에 추가하고, 자격증명은 다른 도구와 같이 OpenBao → ESO 로 프로비저닝한다. Nexus 는 설치만으로는 Docker 커넥터도 저장소도 없고 관리자 비밀번호를 컨테이너가 무작위로 만들기 때문에, `provisioning_nexus` 가 비밀번호를 교체하고 `DockerToken` realm 을 켜고 docker/maven/npm 저장소와 8082 Service 를 만든다(재실행 가능). CI/CD 쪽에는 Nexus resolver 를 추가해 이미지를 UI(8081)가 아닌 Docker 커넥터(8082)로 보낸다 — UI 주소로 push 하면 이미지 대신 HTML 을 받는다. 로컬 kind 에서 두 레지스트리 모두 설치·이미지 push 를 확인했고, Harbor 는 GitLab CI 빌드 → push → Argo CD 동기화 → 파드 구동까지 digest 일치로 검증했다.

- **CI/CD 리스트와 배포 확인 모달에 사용 스택 표시**: 파이프라인은 이미 `stack_id` 를 저장하고 API 로도 내려주고 있었으나 화면에 없었다. 스택마다 레지스트리가 달라 이미지가 어디로 올라가는지가 달라지므로, 배포 직전과 목록에서 어느 스택 위에서 도는지 드러낸다.

- **OIDC 로그인이 유효한 토큰에도 401 로 거부되던 문제**: `setup-keycloak.sh` 가 `nullus-app` 클라이언트에 audience 매퍼를 만들지 않아 Keycloak 이 기본값 `aud: account` 로 토큰을 발급했고, `NULLUS_AUTH_OIDC_AUDIENCE=nullus-app` 를 검증하는 JWT 미들웨어가 이를 거부했다. audience 프로토콜 매퍼를 추가한다.

- **OIDC 로그인 후 스택 생성이 FK 위반으로 실패하던 문제**: JWT 미들웨어가 `User.OrgID` 를 채우지 않고 토큰에도 `org_id` 클레임이 없어, `resolveOrgID` 가 어떤 마이그레이션에도 존재하지 않는 `00000000-0000-0000-0000-000000000001` 로 폴백해 `stacks_org_id_fkey` 위반이 났다. 미들웨어가 `org_id`(및 `organization_id`/`org` 별칭) 클레임을 principal 로 전달하고, `setup-keycloak.sh` 가 사용자 속성과 클레임 매퍼를 등록한다. 폴백 조직도 시드 마이그레이션이 실제로 만드는 조직(`internal/shared/domain.SeededDefaultOrgID`)으로 바로잡고 `NULLUS_DEFAULT_ORG_ID` 로 덮어쓸 수 있게 했다.

- **로컬 Keycloak 이 기동 15분 뒤 realm 을 통째로 잃던 문제**: `KC_DB: dev-mem`(H2 인메모리)이 마지막 커넥션과 함께 사라져 `Table "REALM" not found (this database is empty)` 로그와 함께 토큰 엔드포인트가 500 을 반환했다. `dev-file` + 볼륨으로 바꾸고, KC 26 에서 deprecated 된 `KEYCLOAK_ADMIN*` 을 `KC_BOOTSTRAP_ADMIN_*` 로 교체했다.

- **`setup-keycloak.sh` 가 수동 개입 없이는 완주하지 못하던 문제**: master realm 의 `sslRequired` 기본값 때문에 평문 HTTP 관리 API 호출이 `HTTPS required` 로 막혔다. 실패 시 컨테이너 안에서 `kcadm` 으로 한 번 완화하고 재시도하도록 자동화하고, `nullus` realm 도 `sslRequired=none` 으로 생성한다. 응답이 비었을 때 JSON 파서가 traceback 으로 죽던 문제, Keycloak 24+ User Profile 이 선언되지 않은 `org_id` 속성을 조용히 버리던 문제도 함께 정리했다.

- **`external-secrets`·`metrics-server` 릴리스가 스택 삭제 대상에서 누락되던 문제**: `DeleteStack` 의 `stackHelmReleaseNames` 에 두 릴리스가 없어 `helm uninstall` 이 아예 호출되지 않았고, ESO 의 CRD 24개·ClusterRole 5개·webhook 2개가 그대로 남아 다음 설치를 Helm ownership 충돌로 막았다. 시크릿 평면이 상시 설치로 바뀌면서 스택을 지울 때마다 재현되는 상태가 됐다. 설치/삭제가 각자 목록을 들고 있던 것이 근본 원인이므로 `internal/stack/domain` 에 단일 출처(`InstalledHelmReleaseNames`)를 두고 양쪽이 참조하게 했다. 차트를 새로 추가하고 삭제 목록에 등록하지 않으면 설치 측 테스트가 먼저 실패한다.

- **재설치 시 cluster-scoped 리소스 소유권 충돌**: CRD·ClusterRole·webhook 은 네임스페이스 리소스와 달리 스택 삭제 후에도 남기 쉬운데(Helm 이 CRD 를 의도적으로 남기고, uninstall 이 부분 실패하거나 네임스페이스가 강제 삭제되면 RBAC 도 남는다), 옛 `meta.helm.sh/release-namespace` 가 박혀 있으면 다른 네임스페이스로의 재설치가 `invalid ownership metadata` 로 거부된다. ESO 만 갖고 있던 소유권 인수 로직을 모든 차트 설치 경로로 일반화했다. **삭제가 아니라 인수인 이유**는 CRD 가 클러스터 전역이라 지우면 다른 스택의 커스텀 리소스가 함께 사라지기 때문이다. 같은 이유로 **옛 릴리스가 아직 살아 있으면 인수하지 않는다** — 살아 있는 다른 스택의 리소스를 탈취하면 그 스택 삭제 시 함께 삭제된다. ESO 전용 인수 경로에도 같은 가드를 적용했다.

- **스택 설치 DAG에서 시크릿 평면 단계 누락 — GitLab+Argo CD 배포가 MinIO에서 멈추던 문제**: 오케스트레이터의 정식 순서(`orderedStep`)에는 `installing_external_secrets`·`provisioning_secrets`가 있었으나, 실제 실행을 구동하는 `internal/stack/usecase/install_stack.go`의 `installDAG`에는 두 단계가 없었다. PostgreSQL/MinIO 차트는 비밀번호를 values 로 받지 않고 `nullus-postgresql-credentials`·`nullus-minio-credentials`를 `existingSecret`으로 참조하는데, 이 Secret 을 만드는 경로가 `provisioning_secrets` 하나뿐이라 파드가 `FailedMount`로 영원히 기동하지 못하고 Helm 릴리스가 `pending-install`에 고착됐다. 두 단계를 DAG 에 추가하고, 시크릿 평면(OpenBao → ESO → provisioning)을 스토리지 차트 **앞으로** 재배치했다. OpenBao 는 file 스토리지 백엔드를 쓰므로 PostgreSQL/MinIO 에 의존하지 않아, `installing_openbao`의 잘못된 선행 의존도 함께 제거했다. `installDAG` 와 `orderedStep` 의 순서 일치를 양쪽 패키지에서 테스트로 고정한다.

- **시크릿 평면이 `authentication.provider=openbao` 에서만 동작하던 문제**: 차트가 프로비저닝된 Secret 을 무조건 참조하므로 선택형일 수 없는데도 opt-in 으로 게이팅되어 있었다. 프런트엔드 기본값이 `provider: ''` 라 기본 구성에서 항상 설치가 실패했다. 게이팅을 제거해 항상 실행되도록 했다.

- **`provisioning_secrets` 단계가 `unknown step` 으로 실패하던 문제**: 차트가 없는 단계인데 처리 블록이 `chartSpecForStep()` 뒤에 있어 spec 조회 실패로 떨어졌다. OpenBao 를 켜더라도 실행될 수 없던 잠재 결함으로, 다른 무차트 단계와 같이 spec 조회 앞으로 옮겼다.

- **GitLab 이 존재하지 않는 DB Secret 을 참조하던 문제**: PostgreSQL 차트를 `auth.existingSecret=nullus-postgresql-credentials` 로 설치하면 bitnami 차트가 릴리스 이름(`nullus-postgresql`)으로 Secret 을 만들지 않는데, GitLab values 의 `global.psql.password.secret` 은 그 이름을 가리키고 있었다. 그 결과 migrations·webservice·toolbox·sidekiq 파드가 `MountVolume.SetUp failed ... secret "nullus-postgresql" not found` 로 기동하지 못했다. 두 참조가 같은 상수(`ProvisionedPostgresSecret`)를 쓰도록 맞추고, 어긋나면 실패하는 테스트를 추가했다.

- **`OnDelete` 전략 워크로드에서 준비 검사가 실패하던 문제**: `kubectl rollout status` 는 RollingUpdate 전략에서만 동작하는데, OpenBao 차트의 StatefulSet 은 `OnDelete` 를 쓴다. 그래서 모든 차트가 정상 설치된 뒤에도 health_check 가 `rollout status is only available for RollingUpdate strategy type` 으로 실패해 배포가 통째로 failed 로 떨어졌다. 전략을 먼저 확인해 `OnDelete` 면 `readyReplicas` 도달을 기다리는 경로로 전환한다(에러 문구 기반 폴백 포함).

- **배포 타임라인에서 `provisioning_secrets` 로그가 사라지던 문제**: UI 의 `DEPLOY_STAGES` 가 설치 단계를 `installing_` 접두사로만 매칭해, 접두사를 쓰지 않는 `provisioning_secrets` 가 어느 스테이지에도 잡히지 않았다. 이 단계가 실제로 실행되기 시작하면서 드러난 문제로, Install 스테이지에 명시적으로 추가했다.

- **OpenBao unseal 사이드카가 키를 보내지 않고도 "제출 완료" 를 찍던 문제**: Secret 이 만들어지기 전이나 kubelet 이 마운트를 동기화하기 전에는 glob 이 아무것도 잡지 못하는데, 그때도 성공 로그를 남겨 "키를 보냈는데 안 열린다" 로 오독되었다. 제출한 조각 수를 세어 0 이면 대기 중임을 그대로 로그에 남긴다.

- **사설 CA 시크릿이 필수 마운트로 걸려 있던 문제**: API 파드가 `nullus-wildcard-tls` 시크릿을 `optional` 없이 마운트해, 해당 시크릿이 없는 환경에서는 파드가 `FailedMount`로 Pending에 갇혔다. 실 클러스터 서버 사이드 dry-run 에서만 드러나고 로컬 `helm template`은 통과시킨다. 시크릿을 선택 사항으로 바꾸고, `merge-ca-certs` 초기화 컨테이너가 CA 파일이 없으면 시스템 번들만 쓰도록 수정했다. 시크릿 이름은 `caBundle.secretName` 값으로 분리했다.

- **keycloak 서브차트 벤더링 누락으로 차트가 렌더조차 되지 않던 문제**: `Chart.yaml` 에 `keycloak` 의존성이 추가되었으나 `Chart.lock` 과 `charts/keycloak-24.4.5.tgz` 가 함께 커밋되지 않아, 저장소를 클론한 상태에서 `found in Chart.yaml, but missing in charts/ directory: keycloak` 으로 실패했다. 같은 디렉토리의 `postgresql` 은 벤더링되어 있어 규칙이 어긋나 있었다. 잠금 파일과 차트를 함께 커밋한다.

- **`bitnami/*` 이미지 소멸로 차트 기본값이 pull 되지 않던 나머지 3건**: #106 이 `postgresql.image` 를 `bitnamilegacy/*` 로 옮겼으나, 같은 원인의 참조가 세 군데 남아 있었다 — 번들 PostgreSQL 의 `volumePermissions.image`(`bitnami/os-shell`), 그리고 keycloak 서브차트가 쓰는 `bitnami/keycloak:26.1.0-debian-12-r0` 와 그 서브차트 자신의 PostgreSQL `bitnami/postgresql:17.2.0-debian-12-r6`. 뒤의 두 건은 차트 기본값 렌더에 그대로 나타나 **기본 설치가 `ImagePullBackOff` 로 실패**했다. 세 건 모두 legacy 경로로 고정해, 이제 기본값이 참조하는 이미지 6종이 모두 익명 pull 된다.

- **게시된 web 이미지로는 어떤 환경에서도 SSO 로그인이 되지 않던 문제**: Vite 는 `import.meta.env.VITE_*` 를 빌드 시점에 문자열로 인라인한다. 그래서 `cd.yml` 이 주입한 OIDC issuer(`http://keycloak.nullus.internal/realms/nullus`)가 이미지에 박혀, 그 호스트가 존재하지 않는 모든 배포에서 로그인 화면이 `Failed to fetch` 로 끝났다. 차트의 `config.auth.oidcIssuerUrl` 은 API 에만 적용되어 프런트엔드에는 닿지 않는다. 컨테이너 기동 시 `/config.js` 를 생성해 `window.__NULLUS_CONFIG__` 로 주입하는 런타임 설정을 도입한다 — 우선순위는 `런타임 > 빌드타임 > 기본값` 이라 로컬 개발 동작은 그대로다. 이제 환경마다 이미지를 다시 빌드하지 않아도 된다.

- **`setup-keycloak.sh` 를 재실행하면 사용자 `email` 이 지워지던 문제**: 신규 생성 경로는 `email` 을 넣지만 기존 사용자 갱신 경로가 이를 빠뜨렸다. Keycloak 의 사용자 PUT 은 표현을 통째로 교체하므로 두 번째 실행부터 `email` 이 비었고, API 는 토큰의 `email` 클레임으로 사용자를 조회하므로 로그인 후 사용자 매칭이 깨졌다. 갱신 payload 에 `email`·`emailVerified`·`enabled` 를 함께 보낸다.

- **재배포하면 열려 있던 탭이 죽던 문제**: 빌드 산출물은 파일명에 내용 해시가 들어가므로 재배포하면 이전 청크가 사라진다. 배포 전에 열려 있던 탭이 lazy import 를 시도하면 `Failed to fetch dynamically imported module` 로 화면이 죽고, 「다시 시도」를 눌러도 같은 옛 모듈 그래프를 다시 써서 복구되지 않았다. 게다가 nginx 의 SPA 폴백이 없는 `.js` 요청에도 `index.html` 을 200 으로 돌려줘, 브라우저가 HTML 을 모듈로 파싱하다 실패하는 혼란스러운 오류가 됐다. `/assets/` 는 없으면 404 를 주고(내용 해시가 있으므로 장기 캐시), 앱은 청크 오류를 감지해 **한 번만** 자동 새로고침한다.

- **SSO 로그인 시 모든 사용자가 developer 로 보이던 문제**: Keycloak 은 `realm_access` 를 기본적으로 **액세스 토큰에만** 싣는데, 프런트엔드는 ID 토큰 클레임(`user.profile`)에서 롤을 찾았다. 항상 빈 배열이 나와 `admin`·`devops` 계정까지 전부 최저 권한인 `developer` 로 떨어졌고, 관리자 화면을 아무도 쓸 수 없었다. ID 토큰을 먼저 보고 없으면 액세스 토큰을 직접 열어 읽는다 — 액세스 토큰의 `realm_access` 는 Keycloak 이 항상 넣어 주므로 서버 매퍼 설정과 무관하게 동작한다. 프로비저닝 스크립트에는 ID 토큰에도 롤을 싣는 realm-roles 매퍼를 추가한다(보강).

- **인증 오류가 나면 빠져나올 방법이 없던 문제**: 브라우저에 남은 세션과 서버 상태가 어긋나면 로그인 흐름이 화면에 문구만 남긴 채 끝났다(`Session not active`, `No matching state found in storage`, `login_required`). 개발자 도구로 저장소를 비우지 않으면 복구가 불가능했다. 저장소를 비우고 다시 시도하면 풀리는 오류를 가려내 **원인당 한 번만** 자동 재시도하고, 실패하면 「다시 로그인」 버튼을 함께 보여 준다. 무한 리다이렉트를 피하려고 마커를 `sessionStorage` 에 두어 새로고침해도 반복되지 않게 했다.

- **클라이언트가 바뀐 뒤 로그아웃도 되지 않던 문제**: Keycloak 은 `id_token_hint` 가 오면 그 토큰의 발급 대상과 `client_id` 가 같은지 대조하고, 다르면 로그아웃을 통째로 거부한다(`Invalid parameter: id_token_hint`). 클라이언트 ID 를 바꾼 뒤 브라우저에 이전 세션이 남아 있으면 정확히 이 상태가 되어, 사용자가 **로그아웃도 못 하는** 막다른 화면에 갇힌다. 힌트로 쓸 토큰이 현재 클라이언트의 것인지(`azp`/`aud`) 확인하고, 어긋나면 힌트를 버리고 `client_id` 만으로 로그아웃한다. 클라이언트의 `post.logout.redirect.uris` 도 함께 설정한다.

- **SSO 계정과 DB 시드 사용자의 이메일이 어긋나 있던 문제**: 인증이 OIDC 로 넘어가면서 API 는 토큰의 `email` 클레임으로 `users` 행을 찾는데, `scripts/setup-keycloak.sh` 가 만드는 계정(`admin@nullus.io`·`devops@nullus.io`·`dev@nullus.io`)과 시드 마이그레이션의 사용자(`admin@nullus.io`·`kim@nullus.io`·`park@nullus.io`)가 달랐다. `admin` 을 뺀 두 계정은 로그인은 되지만 사용자 매칭이 되지 않는다. Keycloak 쪽을 정본으로 삼아 대응 사용자와 조직 소속을 시드한다(`000058_seed_sso_users`). `kim@`·`park@` 는 여러 시드에서 문자열로 참조되는 화면 샘플이라 지우지 않고 추가만 한다.

- **OIDC 클라이언트 ID 가 프런트엔드와 나머지에서 어긋나던 문제**: 프런트엔드 기본값과 `cd.yml` 은 `nullus-web`, `setup-keycloak.sh` 가 만드는 클라이언트와 API audience 기본값(`configs/config.yaml`, 차트 values)은 `nullus-app` 이었다. 실제로 존재하는 클라이언트인 `nullus-app` 으로 통일한다.

- **Keycloak 번들 PostgreSQL 리소스 이름 충돌로 스택 설치가 실패하던 문제**: Keycloak 서브차트가 자체 PostgreSQL을 띄울 때 상위 PostgreSQL 차트와 릴리스 리소스 이름(`<release>-postgresql`)이 동일하게 조립되어 StatefulSet·Service·Secret 등 7종 리소스가 충돌하며 설치가 거부되었다. `keycloak.postgresql.nameOverride`를 통해 서브차트 리소스 이름을 분리 지정하여 충돌을 해소했다.

- **Helm 차트 기본값 불일치로 인한 API 암호화 에러 및 DB 인증 실패 문제**: 차트의 `secrets.encryptionKey` 기본값이 26바이트라 AES-256 검증(32바이트)에서 500 에러가 났고, `secrets.dbPassword`와 `postgresql.auth.password`가 어긋나 API의 DB 접속이 거부되었다. 암호화 키를 32바이트 placeholder로 교체하고 DB 비밀번호 헬퍼를 도입해 단일 출처로 맞추었으며, 소멸된 Bitnami 이미지 태그를 `bitnamilegacy` 경로로 교정했다.

- **로컬 런북 기동 시 Keycloak TLS 요구 및 OpenBao 시드 실패로 무인 실행이 차단되던 문제**: Keycloak realm의 `sslRequired` 기본값 때문에 로컬 HTTP 환경에서 관리 API 토큰 발급이 거부되었고, `seed-token-sources.sh`에서 호스트 도메인 해석이 불가능한 OpenBao 쓰기 실패 시 스크립트 전체가 중단되었다. 컨테이너 내부 `kcadm`으로 SSL 요구를 비활성화하도록 자동화하고, OpenBao 시드 실패는 경고 로그 후 계속 진행되도록 완화했다.

- **GitLab CI/CD 스택 설치 후 러너 미등록·레지스트리 통신 오류로 파이프라인이 동작하지 않던 문제**: GitLab Runner 등록 토큰 조회 실패 에러가 상쇄되어 러너 설치 없이 완료 처리되었고, `privileged` 설정 누락으로 DinD 실행이 불가능했으며, Container Registry가 미노출 및 내부 S3 리다이렉트 문제로 이미지 push/pull에 실패했다. 러너 재시도 에러 보존 및 TOML 규격 적용, Registry S3 백엔드·Gateway 8181 포트 라우팅 및 `allowedRoutes` 전면 허용 정책을 적용해 CI/CD 파이프라인 정상 구동을 복구했다.

- **OpenBao 부트스트랩 재실행 시 인증 토큰 부재로 스택 재배포가 막히던 문제**: 첫 부트스트랩 성공 후 root token이 폐기되어 재실행 시 `BAO_TOKEN`이 비어 있었는데, 부트스트랩 여부를 검증하는 `bao list` 호출이 인증을 요구해 항상 에러로 중단되었다. 토큰 부재 시 마운트된 ServiceAccount 토큰으로 Kubernetes Auth 로그인을 시도해 상태를 파악하도록 복구하고, 대기 타임아웃 확장 및 파드 에러 로그를 덤프하도록 개선했다.

- **스택 시크릿 리졸버의 잘못된 DB 캐스팅으로 인한 OpenBao 시크릿 조회 실패 문제**: VARCHAR 타입인 `stacks.id`를 조회하는 SQL 쿼리에 `$1::uuid` 타입 캐스팅이 들어가 있어 SQL 오류(`SQLSTATE 42883`)가 발생하고 스택 범위 OpenBao 시크릿 조회가 항상 실패했다. 불필요한 UUID 캐스팅을 제거해 조회 쿼리를 정상화했다.

- **스택 상세 화면의 연결 정보 안내 명령어가 고정 네임스페이스 및 잘못된 Secret 이름을 참조하던 문제**: Stack List의 connection info가 실제 네임스페이스와 상관없이 `-n nullus`를 하드코딩하고 Argo CD 시크릿 이름을 잘못 안내하여 명령 실행 시 `NotFound` 오류가 발생했다. 연결 정보 헬퍼에 네임스페이스 파라미터를 연결하고 Argo CD·PostgreSQL·MinIO 시크릿 명칭을 실제 Helm 릴리스 규격에 맞게 정정했다.

- **CI/CD 목록 모바일 화면에서 파이프라인 상세 클릭 시 ReferenceError로 페이지가 크래시되던 문제**: 모바일 레이아웃의 `PipelineDetailPanel` 컴포넌트에 정의되지 않은 `activeDeploymentId` 변수를 넘기고 있어 런타임 `ReferenceError`가 발생하고 화면이 죽던 현상을 해결했다. 미정의 prop 전달 코드를 제거해 모바일 상세 패널 렌더링을 정상화했다.

- **개발자 배포 및 스택 템플릿 화면에서 번역 키 문자열이 그대로 노출되던 문제**: 다국어 파일(ko/en)에서 `developerDeployPage.actions.execute` 및 `stackTemplatePage.actions.viewDetail` 키가 누락되어 UI 버튼에 번역되지 않은 키 문자열이 그대로 노출되던 문제를 다국어 항목 정의 보충으로 해결했다.

- **게이트웨이 포트포워딩 스크립트가 컨텍스트 오류와 네임스페이스 누락 원인을 구분하지 못하던 문제**: 포트포워딩 스크립트(`port-forward-gateway.sh`)가 K8s 컨텍스트 연결 불능 상황과 특정 네임스페이스 미존재 상황을 구별하지 않고 동일한 컨텍스트 에러 문구로 안내하던 문제를 수정했다. 실패 원인을 분리해 탐지하고 등록된 컨텍스트 목록을 검색해 올바른 실행 명령을 제안하도록 보강했다.

- **같은 클러스터에 두 번째 스택을 설치하면 metrics-server 에서 항상 실패하던 문제**: metrics-server 는 클러스터당 하나인데 차트가 ClusterRole 등 클러스터 범위 리소스를 만든다. 기존 스택이 그것을 소유하고 있어 `invalid ownership metadata` 로 설치가 멈췄다. cert-manager 는 이미 재사용 경로를 갖고 있었으나 metrics-server 에는 없었다. `v1beta1.metrics.k8s.io` APIService 존재로 감지해 재사용하며, 설치를 건너뛴 경우 health check 도 릴리스 부재를 허용한다(설치는 끝났는데 검증에서만 실패하던 구멍).

- **스택을 지우고 다시 설치하면 Argo CD 설치가 막히던 문제**: helm 은 uninstall 시 CRD 를 지우지 않아 `applications.argoproj.io` 등이 삭제된 릴리스 소유로 남았다. 삭제 경로가 Argo CD CRD 를 정리하되, 다른 스택이 아직 Application 을 갖고 있으면 건너뛴다(지우면 그 스택의 배포 정의가 사라진다). `external-secrets` 릴리스도 삭제 대상에 포함한다.

- **`registry.<도메인>` 을 두 라우트가 주장하던 문제**: 기존 registry 라우트가 어떤 레지스트리를 골랐든 `gitlab-registry` 로 보내, Harbor/Nexus 를 고른 스택이 비어 있는 GitLab 레지스트리를 가리켰다. 선택한 레지스트리 하나만 이 호스트를 갖도록 정리했다(고정: `TestGatewayRoutes_RegistryHostHasSingleOwner`).

- **PostgreSQL 이 설치 시점마다 달라지던 문제**: 차트 버전이 고정돼 있지 않았고(다른 스텝은 모두 고정), 차트 기본 이미지도 `bitnami/postgresql:latest` 였다. bitnami 가 2025-08 에 버전 태그를 `bitnamilegacy/*` 로 옮기면서 `bitnami/postgresql` 에는 `latest` 만 남았기 때문이다. 차트 `16.7.27` 과 이미지 `bitnamilegacy/postgresql:17.6.0-debian-12-r4` 로 짝을 맞춰 고정한다. **주의**: `bitnamilegacy` 는 동결 저장소라 18.x 가 없어 PostgreSQL 이 17.6.0 으로 내려간다. `latest` 로 이미 18.x 데이터가 생긴 스택은 재설치나 dump/restore 가 필요하다. 동결 저장소는 보안 패치가 오지 않으므로 장기적으로는 다른 차트로 이전해야 한다.

- **Harbor 설치 시 `externalURL` 이 실제 주소로 채워지지 않던 문제**: Harbor 는 이 값을 토큰 발급 엔드포인트로 클라이언트에 돌려준다. 기본값이 그대로 남아 `docker login`/push 가 존재하지 않는 호스트로 토큰을 요청해 `no such host` 로 실패했다 — 레지스트리는 떠 있는데 push 만 안 되는 상태다. accessDomain(없으면 네임스페이스)으로 채운다.

- **스택 설정이 없을 때 선택형 설치 단계가 켜져 있던 문제**: `isStepEnabled` 가 설정을 모르면 모든 단계를 활성으로 봤다. 선택형 도구가 추가될수록 아무도 고르지 않은 것을 설치하게 되고, 순서 검증도 그 단계를 기다리다 멈춘다.

- **레지스트리 템플릿이 인메모리에만 있고 DB 시드에는 없던 문제**: 런타임은 PostgreSQL 을 읽으므로 실제 배포에서는 템플릿 목록에 뜨지 않았다. `000059` 마이그레이션으로 템플릿과 호환성 매트릭스를 함께 시드하고, 인메모리에만 있고 마이그레이션에 없는 항목을 계약 테스트가 잡는다.

- **로컬 런북이 helm 없이 API 를 기동하던 문제**: OCI 차트(envoy gateway)는 helm CLI 로 폴백하는데, PATH 에 helm 이 없으면 게이트웨이 설치만 `executable file not found` 로 실패하고 원인이 설치 로그 깊은 곳에만 남았다. 기동 전에 확인해 즉시 드러낸다.

- **배포 워크플로가 뒤처진 커밋을 체크아웃하던 문제**: `git fetch` 는 원격 추적 ref(`origin/main`)만 갱신하고 로컬 브랜치는 그대로 두는데, `git checkout --detach "$REF"` 가 그 로컬 브랜치를 잡았다. `workflow_dispatch` 배포가 `success` 로 끝나면서도 24 커밋 전 소스로 차트를 렌더했다. 태그 push 경로는 태그가 fetch 되므로 드러나지 않던 자리다. 브랜치는 `refs/remotes/origin/`, 태그는 `refs/tags/` 로 풀어서 넘기고, 배포 디렉토리에 남은 손수정과 미추적 파일이 렌더에 섞이지 않도록 `--force` 와 `reset --hard` 를 함께 건다.

## [0.3.0-alpha] - 2026-07-28

첫 GitHub Release·태그입니다. 이전 `0.1.0-alpha`·`0.2.0-alpha` 섹션은 태그가 발행되지 않은 기록상의 버전입니다 (릴리즈 정책 §0).

### Added

- **Helm 차트 OCI 게시** (#100): `v*` 태그 push 시 `cd.yml`의 `publish-chart` 잡이 차트를 `oci://ghcr.io/cloud-nullus/charts`에 게시. 이제 저장소를 clone하지 않고 `helm install nullus oci://ghcr.io/cloud-nullus/charts/nullus --version 0.3.0-alpha`로 설치할 수 있다.

- **로컬 kind 개발용 값 파일 분리** (#100): `deploy/helm/nullus/values-dev.yaml` 신규 — 로컬 빌드 이미지 태그(`dev`), `pullPolicy: Never`, 단일 레플리카, 개발 로그 설정. 차트 기본값에 로컬 환경 값을 커밋하던 문제를 구조적으로 차단한다.

- **에어갭(air-gap) 클린 설치 전 과정 자동화** (#75, #76): 오프라인 번들만으로 외부 접근·스택 설치·DB 마이그레이션까지 동작하도록 누락 단계를 자동화. 인-클러스터 오케스트레이터가 온라인 Helm 레포 대신 로컬 OCI 레지스트리(`kind-registry:5000/charts`)에서 차트를 pull 하도록 지원.

- **카카오클라우드 air-gap 배포 자산** (#79): OpenTofu IaC 3모듈(network/security/compute)과 provision→build→transfer→install→expose 5단계 스크립트, 운영 문서를 추가. kind 기반 트랙과 kubeadm 멀티노드 트랙을 분리.

- **에어갭 번들 SBOM 자동 생성** (#91): `scripts/pre/generate-sbom.sh`가 번들 이미지와 Helm 차트의 SBOM(SPDX/CycloneDX)을 `bundle/sbom/`에 생성. syft 미설치 시 경고 후 건너뛰어 번들 빌드를 막지 않음.

- **에어갭 설치 검증에 노드 아키텍처 확인 추가** (#90): `99-verify.sh`가 각 노드의 `architecture`를 `EXPECTED_ARCH`(기본 `amd64`)와 대조해, arm64 번들을 x86 호스트에 반입하는 오반입을 설치 검증 시점에 검출.

- **스택 설정 export/import** (#92): export API를 UI에 연결하고 파일명·포맷 선택 UX를 추가. import는 preview → apply 흐름으로 신규 스택 생성과 동일 이름 스택 업데이트를 모두 지원하며, OSS별 리소스 override와 round-trip 정합성을 함께 정리.

- **공유 Prometheus용 ServiceMonitor** (#71): Argo CD / Envoy Gateway / GitLab Prometheus Server 메트릭을 공유 Prometheus가 수집하도록 `deploy/monitoring/prometheus-servicemonitors.yaml` 추가.

- **Helm 차트 `imagePullSecrets` 지원** (#87): 차트에 top-level `imagePullSecrets`(기본 `[]`)를 추가하고 runbook이 생성한 `ghcr-pull-secret`을 실제로 전달하도록 배선 — private 이미지 pull에 시크릿이 적용되지 않던 문제 해소.

- **GitLab object storage 버킷 사전 생성 단계** (#70): 설치 DAG에 `installing_object_storage_buckets`를 추가하고 `installing_gitlab`의 선행 단계로 연결.

- **에어갭 차트 카탈로그 동기화** (#59): 스택 오케스트레이터가 사용하는 14개 Helm 차트 중 번들에 누락된 9개를 추가하고 버전이 어긋난 3개를 정렬 — 에어갭에서 일부 스택을 설치할 수 없던 문제 해소.

- **스택 배포 재개 흐름 보강** (#58): 실패 지점부터의 재개 경로와 배포 로그 kubeconfig·Argo CD 시크릿 배선을 정리하고, kind 규모에 맞는 로컬 리소스 프로파일을 추가.

- **로컬 개발 환경 자동화** (#55): `runbook_local.sh`가 kind 클러스터 등록과 템플릿 시드를 자동 수행.

- **Stack Continue 배포** (`POST /api/v1/stacks/:id/continue`): 실패한 스택 배포를 rollback 없이 재개. 이미 설치된 Helm 릴리즈를 보존하고 실패 지점부터 재시작. `InstallStackInput`에 `Continue`/`PreserveLogs` 필드 추가, 실패 시 UI에 Continue 버튼 노출.

- **Pod Watch WebSocket** (`GET /ws/deployments/:id/pods`): kubectl get pods -n <namespace> -w 출력을 WebSocket으로 실시간 스트리밍. 배포 로그 페이지에 Pod Watch 패널 추가 (네임스페이스, Ready, Status, Restarts, Age 표시).

- **Org Resource Profile 저장** (`/api/v1/admin/org-resource-profiles`): 조직 단위 리소스 프로파일 CRUD. Stack Install Wizard Sizing 탭에서 프로파일 저장·불러오기 드롭다운 지원. DB 마이그레이션 `000049_org_resource_profiles`, `000050_allow_local_resource_profile`.

- **`Orchestrator.IsStepEnabled` 공개 메서드**: `stepEnabledChecker` 인터페이스를 통해 usecase 레이어에서 각 설치 단계 활성화 여부를 조회 가능.

- OpenBao 선택형 배포 경로 구현: `authentication.provider=openbao` 선택 시 `installing_openbao` 단계에서 OpenBao(공식 이미지) Deployment/Service를 생성하고 Gateway 기본 번들에 `openbao.<access_domain>` 라우트를 자동 추가합니다.
- Secret Manager 추상화 계층 추가: `internal/shared/secrets`에 provider 라우터(`Router`)와 OpenBao 구현체(`OpenBaoStore`)를 도입해, 토큰 저장/조회를 provider별 어댑터로 분리했습니다.
- Token source OpenBao 실연동: stack token source 등록 시 `metadata.secret_manager`를 저장하고, Admin `POST /api/v1/admin/token-sources/:id/reveal`가 OpenBao 실조회 값을 우선 반환하도록 확장했습니다.
- 로컬 실행 기본값 보강: `runbook_local.sh`가 `OPENBAO_ADDR`/`OPENBAO_TOKEN` 기본값을 export 하여 로컬에서 OpenBao read/write 경로를 즉시 검증할 수 있도록 개선했습니다.

- Phase A (F8-Phase5 재개) — 매트릭스 CRUD UI + 백엔드: **backend** — `port.CompatibilityRepository` 에 `Create/Update/Delete` 3 메서드 + `ErrCompatibilityMatrixNotFound`/`ErrCompatibilityMatrixExists` sentinel. Memory + Postgres 리포지토리 구현 (멱등 Delete, Create-on-conflict-404, Update updated_at touch). `ManageCompatibility` usecase + `validateMatrixPayload` (id regex / status enum / semver / tools arr ≤32 / tier/arch 화이트리스트). `CompatibilityHandler` 가 `WithManageCompatibility` + `WithCompatibilityAuditSink` 옵션 + `RegisterAdminRoutes` 로 `POST/PUT/DELETE /admin/compatibility/matrices[/:id]` 노출. `mapCompatibilityError` 가 sentinel → HTTP 400/404/409 매핑. 성공 시 audit `compatibility_matrix_{create,update,delete}` 기록 + verdict 캐시 `Clear()`. **frontend** — `MatrixInput` / `matrixInputToPayload` 타입 + `useCreate/Update/DeleteMatrix` 훅. `MatrixEditModal` (identity + k8s 범위 + 동적 tools rows, arch 체크박스 + tier select) + `ConfirmDialog` 재사용 삭제 확인. `stack-versions-page` 헤더에 "New matrix" 버튼 + 상세 패널에 Edit/Delete 버튼. i18n `stackVersionsAdmin.{actions,modal,deleteConfirm}.*` ko/en. **tests** — repo CRUD 6 케이스, usecase 8 케이스 (validation + cache clear), handler 6 케이스 (201/409/400/400-id-mismatch/404/200/204).
- Phase B (F8-Phase3 follow-up) — Retry UI 버튼: 신규 `stack/utils/retry-policy.ts` `canRetry(status)` 순수 헬퍼 (failed/rolled_back만 허용). 신규 `stack/utils/deploy-error.ts` 로 `extractDeployCompatError` 추출 (Install Wizard 와 Retry UI 양쪽 재사용). 신규 `RetryStackButton` 컴포넌트 — `canRetry` 로 자기검열 렌더, `DEPLOY_COMPAT_WARN_UNACK` 응답 시 Modal 이 ack 체크박스 표시, ack 후 재시도 시 `acknowledgeWarnings=true` 전달. `stack-list-page` Info 탭 action row 에 Delete 앞에 배치. i18n `stackList.retry.{button,confirmWarn,toasts}.*` ko/en. `retry-policy.test.ts` 가 10 enum 전체 truthy 매트릭스 검증.
- F8 follow-up 일괄 (Phase 1~7, Phase 5 drop): **Phase 1** — `web/e2e/stack-workflow.spec.ts` / `stack-monitoring.spec.ts` `beforeEach` 의 `waitForURL('**/stack/templates')` 를 `'**/'` 로 보정 (login-page 가 Home 으로 리다이렉트). `@stack-critical` 3/3 그린(새 spec 1 pass + 기존 2 는 내부 data precondition skip). **Phase 2** — `internal/shared/audit/sink.go` + `memsink.go` 도입, `*AuditLogger` / `*MemorySink` 모두 `Sink` 인터페이스 만족. DeployHandler / StackHandler / ClusterHandler / MemberHandler / OrgHandler 5곳의 필드와 variadic 파라미터 타입을 `audit.Sink` 로 narrowing. `TestDeployHandler_Gate_AuditRecordsAckAndVerdict` / `NoAuditOnBlockedWarn` 2 신규 케이스로 `acknowledge_warnings` / `compatibility_verdict` / `issue_codes` 기록 검증. **Phase 3 (F8-Retry-API)** — `POST /api/v1/stacks/:id/retry` + DeployHandler 에 `runPreDeployGate` 공통 헬퍼 추출해 Deploy/Retry 공유. `rolled_back`/`failed` → pending rewind + InstallStack 재실행. `TestRetry_*` 5 케이스 (verified pass / rolled_back pass / completed 409 / warn unack 400 / warn ack 202). 프론트 `retryStack` + `useRetryStack` 훅 추가 (UI 버튼은 follow-up). **Phase 4 (orphan stack / updateStack)** — `UpdateStack` usecase + `PUT /stacks/:id` 엔드포인트. `{pending, failed}` state 에서만 허용(409 STACK_UPDATE_INVALID_STATE), 성공 시 prior config 를 history 에 스냅샷. `WithOptions(WithUpdateStack)` 로 StackHandler 에 주입. 4 단위 테스트. **Phase 5 (Matrix CRUD UI)** — **DROP**. 백엔드 3 엔드포인트 + modal 컴포넌트 스코프가 세션 budget 초과로 별도 작업 분리 (본 프롬프트 §0 "Phase 중간 큰 회귀 시 drop 허용" 규칙 적용). **Phase 6** — `stack/usecase/verdict_cache.go`: `VerdictCache` 인터페이스 + `MemoryVerdictCache` (sync.Map + TTL + prefix invalidation). `WithVerdictCache` 옵션으로 `ValidateCompatibility` 에 주입. `VerdictCacheKey` 가 StackID/ClusterID/NodeArchitectures/Tools 를 정렬된 SHA256 으로 절충 — map 순서 독립. 5 단위 테스트. `VERDICT_CACHE_TTL_SEC` env override. **Phase 7** — `admin/scheduler/refresh_discovery.go`: `RefreshDiscoveryScheduler` 가 interval 마다 모든 cluster 의 `RefreshDiscovery` 를 sweep. `atomic.Bool` in-flight guard 로 overlap 방지, context cancel 시 graceful stop. main.go 에서 signal handler 가 schedulerCancel() 호출. 4 fake-clock/goroutine 테스트 (first sweep / failure isolation / ctx cancel / overlap skip). `REFRESH_DISCOVERY_INTERVAL` env override (기본 24h).
- Warn-forced Retry/Rollback 통합 E2E 검증 (F8 Task 7): `e2e/warn_forced_retry_rollback_test.go` (`//go:build e2e`) 신규 — 독립 `httptest` 서버 + in-memory 리포지토리 + `fakeStepExecutor` (atomic.Bool 로 성공/실패 주입) + `warnClusterReader` (arm64-only 시뮬레이션) 로 6종 subtest 실행. **A** persisted-mode validate 가 `warn` + `TOOL_ARCH_UNSUPPORTED` 반환. **B** ack 없는 deploy 는 400 `DEPLOY_COMPAT_WARN_UNACK` 로 차단되고 스택 state 는 `pending` 유지. **C** `acknowledge_warnings=true` + 정상 executor → 202 + `completed` 도달. **D** ack=true + executor 실패 → 202 수락 후 handleFailure 경로를 타고 `rolled_back` 으로 종료. **E** 실패 후 `rolled_back → pending` 테스트 레벨 rewind + executor 복구 → 재배포 → `completed` (state-machine 계약 검증; 프로덕션 `POST /stacks/:id/retry` 엔드포인트는 plan §6 follow-up 으로 분리). **F** rollback 엔드포인트 (`POST /stacks/:id/rollback`) 가 prior 버전 config 를 복원하고 새 history row 를 append 함. Playwright `web/e2e/stack-warn-forced-retry.spec.ts` (`@stack-critical`) UI 스모크도 추가 — `/admin/stack-versions` 페이지가 warn-prone 매트릭스(`github-argocd-v1`, untested)를 노출하고, `/stack/install` 의 Golden Path Quick Start 카드가 동일 매트릭스를 렌더하는지 계약 검증. 실제 deploy→terminal-state UI 구동은 Kind 클러스터 의존성 때문에 F8 Task 6 / F8-F6-Cloud 에 위임.
- Golden Path 로컬 Kind 배포 검증 스캐폴딩 (F8 Task 6): `e2e/golden_path_kind_test.go` (`//go:build e2e`) 신규 추가. 단일 테스트 `TestF8Task6_GoldenPath_KindDeploy` 가 `discoverKindCluster` 로 `nullus-platform` 클러스터를 발견하면 Narwhal pin 기반 3 종 Golden Path 매트릭스 (`github-argocd-v1`, `gitlab-argocd-v1`, `gitlab-allinone-v1`) 를 순차 subtest 로 실행 — 각각 in-memory `StackRepository` / `TemplateRepository` + 실 `helm.Orchestrator` + `InstallStack.Execute` 경로로 배포 → 상태 폴링 → `completed` 도달 여부 검증. Kind 또는 helm CLI 미설치 시 graceful skip. 테스트별 namespace (`nullus-e2e-<template>-<ts>`), `toolOverrides` 로 monitoring/logging 등을 disabled 처리해 리소스 경합 감소. 실패 시 `dumpKindDiagnostics` 가 stack config / `kubectl get pods -o wide` / `kubectl get events --sort-by=.lastTimestamp` 덤프. 신규 `Makefile` 타겟 `test-golden-path` + `docs/20_아키텍처/F8_Task6_Kind_Runbook.md` 런북. 병렬 필수 조건이었던 `MemoryPipelineRepository.Delete` 누락 (F8 Task 7 precondition) 을 동시 해결 — e2e 빌드가 clean 하게 성공. **로컬 검증 결과**: `github-argocd-v1` 실제 통과 (4분 5초, cert-manager/metrics-server/PostgreSQL/MinIO/Argo CD 실 helm 설치), `gitlab-argocd-v1` 은 단일 노드 Kind + 15분 timeout 에서 미도달 (GitLab 풀스택 리소스 부족) — 런북에 "subtest 사이 Kind 재생성 필요 (cluster-scoped cert-manager CRD/ClusterRole leak)" 관측과 권장 운영 스크립트를 문서화. EKS/GKE 검증은 `F8-F6-Cloud` follow-up 으로 분리 유지.
- Deploy 단계 서버측 Pre-Deploy Gate (F8-F3): `POST /api/v1/stacks/:id/deploy` 가 `InstallStack.Execute` 호출 전에 `ValidateCompatibility` 를 persisted mode 로 재실행한다. `fail` → `DEPLOY_COMPAT_FAIL` 400 하드 블록, `warn` 은 body 의 `acknowledge_warnings=true` 가 없으면 `DEPLOY_COMPAT_WARN_UNACK` 400 으로 블록. 두 오류 모두 응답 body 에 `verdict.overall` / `verdict.issues` / `verdict.node_architectures` / `verdict.matrix` / `verdict.checkedAt` 를 포함해 프론트가 기존 Pre-Deploy Gate UI 로 그대로 렌더링할 수 있다. `ValidateCompatibilityInput.StackID` 필드 추가 + `WithStackRepository` 옵션: tools 가 비어 있고 StackID 만 주어지면 use case 가 stack 을 로드해 tools/clusterID 를 파생, 이를 통해 UI 를 우회한 직접 API 호출도 차단된다. `POST /stacks/:stackId/validate` 가 path 의 `:stackId` 를 body 가 생략했을 때 자동 보충해 persisted mode 로 동작. 프론트 Install Wizard 의 submit 플로우 재편 (`createStack → validateCompatibility → deployStack`): 서버 verdict 이 `fail` 이면 `DEPLOY_COMPAT_FAIL` UI, `warn` 이면 전용 ack 체크박스 (`server-warn-ack`) 를 띄우고 체크 후 재제출 시 `deployStack({ acknowledgeWarnings: true })` 로 진행. `useValidateCompatibility` 훅 재사용, `useDeployStack` 가 `{ stackId, acknowledgeWarnings }` 객체 입력 + legacy string 동시 지원. 신규 순수 util `shouldBlockOnServerVerdict` (`stack/utils/server-verdict.ts`) 가 verdict → `{ block, mode, acknowledgeWarnings? }` 결정을 내리며 3 단위 테스트로 정책 고정. 백엔드 테스트 `deploy_handler_compat_test.go` 5 케이스 (pass / fail / warn-unack / warn-ack / CLUSTER_ARCH_UNKNOWN ack 분기) + `validate_compatibility_test.go` persisted mode 4 케이스 (tools 로딩, stack 부재 에러, clusterID fallback 시 arch 체크, explicit tools override) 추가. `AcknowledgeWarnings` 는 opt-in 이므로 기존 클라이언트가 body 없이 호출하면 자동 `false` 로 해석되어 warn 조합이 기본 차단 — 의도된 보안 강화.
- Stack Install Wizard Auto Select + 노드 아키텍처 게이트 (F8 Task 5): `stack-install-page.tsx`의 Pre-Deploy Compatibility Gate 영역 위에 Golden Path 빠른 시작 카드 3종을 추가. 각 카드는 `compatibilityMatrixData`를 읽어 `isMatrixCompatibleWithCluster`로 현재 `draft.clusterId` 클러스터의 `nodeArchitectures`와 교차 검증한다 — incompatible 시 버튼 disabled + 툴팁으로 누락 아키텍처 명시, unknown 시 경고색 강조, 클러스터 미선택 시 안내 메시지. 클릭 시 `loadFromTemplate(matrix.id)`로 draft 주입. Gate의 기존 verified/untested/unsupported verdict 위에 `TOOL_ARCH_UNSUPPORTED` / `CLUSTER_ARCH_UNKNOWN` 이슈를 레이어링 (verified+arch miss → `fail`, untested+arch miss → `warn` 유지). 신규 순수 함수 `isMatrixCompatibleWithCluster` / `matrixArchMismatches` (+10 단위 테스트) 를 `stack/utils/compatibility-arch.ts`에 배치. i18n `stackInstall.compatibility.autoSelect.*` / `issue.*` 네임스페이스 신설 (ko/en).
- Admin Stack Version Management 페이지 (F8 Task 4): `/admin/stack-versions` (admin 전용) 신규 페이지 추가. 좌측 Golden Path 3종 목록(verified/untested/unsupported 배지), 우측 상세 — Kubernetes 범위 + tools 테이블 (arch/tier badges 포함, F8 Task 1 필드 노출) + clusters 섹션에 각 클러스터의 `node_architectures` 표시 + 매트릭스 교차 평가 (✓/✗/Unknown) + 행별 Refresh Discovery 버튼 (`useRefreshDiscovery` 호출 후 `useClusters` 캐시 invalidate). 공유 타입 확장: `CompatibilityTool.archSupport` / `minK8sVersion` / `tier`, `Cluster.nodeArchitectures`, `CompatibilityValidationResult.nodeArchitectures` / `matrix` / `message`. `stack-api.ts`의 `normalizeCompatibilityTool` 이 snake/Camel/Pascal 세 키 모두 수용. `admin-api.ts` 에 `refreshClusterDiscovery` + `useRefreshDiscovery`. `stack-api.ts validateCompatibility` 가 `{ clusterId, nodeArchitectures, tools }` 입력과 레거시 string stackId 모두 지원. 사이드바 `데브섹옵스 스택` 그룹에 `stackVersionsAdmin` 항목 추가 (role=admin).
- Compatibility Matrix 클러스터 노드 아키텍처 검증 (F8 Task 3): 마이그레이션 `000043_cluster_node_architectures`에서 `clusters.node_architectures TEXT[]` 컬럼을 추가하고, admin 모듈의 `kube.DiscoverCluster`가 `node.status.nodeInfo.architecture`를 수집해 sorted+deduped 셋으로 저장. `ClusterUseCase.RefreshDiscovery` 경로(신규 등록/업데이트/`/clusters/:id/refresh-discovery`)가 클러스터 실제 상태를 기록하며, 실패 시 `connection_status=connection_failed` + 빈 슬라이스로 축약. Stack 모듈의 Pre-Deploy Gate(`ValidateCompatibility`)는 신규 `port.ClusterReader`를 통해 `cluster_id` 또는 explicit `node_architectures` 입력을 받아 `ToolVersion.SupportsArch`를 교차 검증 — verified 매트릭스에서 아키 miss 시 `fail`(하드 블록), untested 매트릭스에서는 `warn` 유지, 아키 미상 시 `CLUSTER_ARCH_UNKNOWN` 경고. 신규 단위/통합 테스트 6종(kube fake clientset, usecase discovery 성공/실패, memory cluster round-trip, Pre-Deploy Gate 4종 시나리오, postgres node_architectures round-trip) 추가. Admin↔Stack 간 바운디드 컨텍스트 경계는 CI/CD의 `StackReader` 패턴과 동일하게 `ClusterReader` 인터페이스로 격리.
- Compatibility Matrix Narwhal baseline 재확정 (F8 Task 2): 마이그레이션 `000042_seed_narwhal_compat_refresh`에서 Golden Path 3종 조합(`gitlab-allinone-v1`, `gitlab-argocd-v1`, `github-argocd-v1`)의 `compatibility_matrices.tools` 및 `golden_path_templates.tools`를 Narwhal VERSIONS.md 기반 canonical baseline v1으로 재확정. GitLab CE/CI/Registry `9.5.1/18.5.1`, Harbor `1.15.0/2.11.0`, MinIO `5.2.0/2024-08-03`, Argo CD `6.8.0/v2.8.3`, Prometheus `67.0.0/v2.54.1`, Grafana `8.5.0/11.1.0`로 pin. `MemoryCompatibilityRepository`는 `narwhal*` 상수 블록으로 동일 값을 공유하고, `docs/20_아키텍처/Narwhal_호환성_Seed_Sources.md`에 각 버전의 출처와 업데이트 규칙을 문서화. `TestMemoryCompatibilityRepository_NarwhalBaselineVersions`가 세 계층의 drift를 차단.
- Compatibility Matrix 스키마 세분화 (F8 Task 1): `ToolVersion`에 `MinK8sVersion`, `ArchSupport`, `Tier` 필드 추가. 마이그레이션 `000041_compat_tool_fields`에서 기존 3종 시드(gitlab-allinone-v1, gitlab-argocd-v1, github-argocd-v1)의 tools JSONB에 idempotent 하게 값을 패치 (Harbor/GitLab 계열은 amd64-only, 그 외 amd64+arm64). `ToolVersion.SupportsArch()` / `EffectiveMinK8sVersion()` 헬퍼로 Pre-Deploy Gate ARM64 체크 및 per-tool K8s 버전 검증의 기반을 제공.
- Cluster 모니터링 실집계 API 추가: `GET /api/v1/admin/clusters/:id/monitoring-summary` (kubeconfig 기반 전체 Pod/Ready Pod 및 CPU/Memory request/limit 요약)
- CI/CD 파이프라인 삭제 API 및 UI 추가: `DELETE /api/v1/cicd/pipelines/:id`, CI/CD List 상세 패널 `Delete` 버튼
- Stack Template → Install 오버라이드 공통 유틸 추가 (`web/src/features/stack/utils/template-overrides.ts`)
- CI/CD History 샘플 데이터 보강 마이그레이션 추가: `000040_seed_ml_service_history` (ML Prediction Service 배포 이력 10건)
- `runbook_local.sh`에 `refresh` 커맨드 추가 — 마이그레이션 포함 백엔드 + 프론트엔드 재빌드/재시작
- Home CTA 권한 상태와 Roadmap 연동 개선 — 로그인 사용자의 역할/권한 기반 CTA 동적 표시 및 Roadmap 페이지 연동
- 풀 CI/CD 빌드 파이프라인: Git Clone → Docker Build → Kind Load → K8s Deploy 6단계 자동화
- `ImagePreparer` Port + `docker/builder.go` 어댑터: git clone, docker build, kind load docker-image 실행
- `ClusterTargetProvider` Port: 클러스터 이름 + kubeconfig 통합 조회 (Kind 클러스터명 자동 추출)
- Pipeline에 `dockerfile_path`, `docker_context` 필드 추가 — Dockerfile 경로와 빌드 컨텍스트 지정
- Pipeline에 `env_vars` 필드 추가 — 환경변수를 K8s Deployment 매니페스트 container spec에 반영
- CI/CD 템플릿에 빌드 설정 지원: `git_repo_url`, `dockerfile_path`, `docker_context`, `env_vars` 필드 추가
- Nullus Sample App 배포 템플릿 2종 추가 (`nullus-sample-backend-v1`, `nullus-sample-frontend-v1`)
- Deploy 위저드 Step 2에 "Build Configuration (Optional)" 섹션: Dockerfile Path, Docker Build Context 입력
- Deploy 위저드 상단에 "Quick Start — Select a Template" UI: 템플릿 클릭 시 폼 자동 채움 + Step 3으로 점프
- 환경변수(Step 5)가 파이프라인 생성 시 저장되어 배포 시 K8s 매니페스트에 반영
- 템플릿 선택 시 기본 환경변수 자동 상속 (예: 프론트엔드 템플릿의 `BACKEND_HOST=sample-backend:8080`)
- `scripts/register-kind-clusters.sh`: nullus-platform, nullus-develop Kind 클러스터 자동 등록 스크립트
- Stack ↔ CI/CD 교차 컨텍스트 검증: StackReader Port 인터페이스를 통해 CI/CD 모듈이 Stack 도메인을 직접 import하지 않고 Stack 존재/조직 일치/상태를 검증합니다 (Direction B)
- `POST /cicd/pipelines` 요청 시 `stack_id`를 지정하면 Stack 존재 여부, 조직 일치, 배포 상태를 자동 검증합니다
- `GET /stacks/:stackId/pipelines` 엔드포인트 추가 (Stack 기준 Pipeline 조회)
- `GET /cicd/pipelines?stack_id=xxx` Stack 필터 지원
- Stack 배포 로그 DB 영속화(`deployment_logs`) 및 `PostgresStreamer`를 추가해 API 재시작/재구독 이후에도 로그 replay가 가능해졌습니다.
- Stack History에 Cluster 컬럼/클러스터 이름 필터/Log 바로가기 버튼을 추가해 최근 배포 로그 접근성을 개선했습니다.
- Stack Version 검증 응답에 `overall`/`issues`/`checkedAt`를 포함해 pass/warn/fail 기반 호환성 피드백을 제공하도록 확장했습니다.
- v0.1 아키텍처 설계와 실제 구현 코드를 비교 분석한 v0.2 아키텍처 문서 추가 (`docs/20_아키텍처/Nullus 상세 기능 명세 및 시스템 아키텍처_v0.2_claude.md`)
  - 설계-구현 차이 분석표 (아키텍처 변경, 기능 상태, 미구현 항목)
  - Clean Architecture + DDD 기반 실제 코드 구조 문서화
  - 5개 Bounded Context별 도메인 모델, API, 상태 머신 상세
  - 3-Phase Helm DAG Orchestrator 구현 기준 명세
  - 전체 API 엔드포인트 목록 (v0.1 대비 경로 변경 추적)
  - 데이터 모델 ERD (구현 기준 15+ 테이블)
  - 보안 아키텍처 (AES-256-GCM, Dual Auth, RBAC) 상세
  - ADR 16건 (v0.1 10건 + 신규 6건)
  - 로드맵 (v0.2-alpha → v0.2-beta → v1.0 GA)
- Nullus 설계 대비 미구현 항목만 정리한 문서 추가 (`docs/20_아키텍처/Nullus_설계_대비_미구현_항목.md`)
- 현재 `draft` 구현 기준 As-Is 아키텍처 다이어그램 문서 추가 (`docs/20_아키텍처/Nullus_As-Is_아키텍처_다이어그램.md`)
- 기존 v0.1 설계 문서를 현재 구현 기준으로 재구성한 `Nullus 상세 기능 명세 및 시스템 아키텍처_v0.2.md` 추가
- Alert Rules edit modal now loads the latest rule payload directly from the database through `GET /observability/alert-rules/:id` before editing.
- Stack Install supports leaving Storage unselected for Empty Template flows by omitting the storage block from create requests when no storage plan is chosen.
- CI/CD List에 클러스터 필터 드롭다운 추가 (`useClusters` 훅 연동)
- Pipeline Logs 전용 페이지 신규 생성 (`/cicd/pipelines/:id/logs`, 터미널 콘솔 + 배포 이력 뷰)
- CI/CD 배포 진행 UI를 WebSocket 기반 실시간 스트리밍으로 전환 (Stack Deploy 페이지 스타일)
- WebSocket 핸들러 `/ws/cicd/deployments/:id/logs` 추가 (`StepTracker` pub/sub 패턴)
- `useCicdDeployLog` 프론트엔드 훅 (WebSocket 연결, 로그/진행률/상태 관리)
- Deploy 위저드 Step 6 매니페스트 편집 단계 추가 (textarea로 YAML 수정 가능, 기본값 초기화)
- Deploy 위저드 Step 2에 Stack Git 서비스 URL 자동 연동 (Stack 선택 시 base URL + repo 이름 분리 입력)
- Deploy 위저드 Step 3 네임스페이스를 K8s API에서 실제 조회 (`useClusterNamespaces` 훅)
- Deploy 위저드 Step 4 리소스 설정에 슬라이더 + Input 동시 지원 (커스텀 값 직접 입력 가능)
- RUN 버튼이 pipeline 정보(clusterId, namespace, appName)를 Deploy 위저드에 프리필
- 모든 CI/CD 페이지에 Breadcrumb 상위 네비게이션 추가 (뒤로가기 지원)
- CI/CD 파이프라인이 kind 클러스터에 실제 K8s 리소스(Deployment, Service, Namespace)를 생성
- 배포 진행 화면에 Deploy Output 터미널 박스 (kubectl 명령어 및 결과 실시간 표시, 색상 구분)
- 배포 완료 시 생성된 K8s 리소스 목록 표시 및 `kubectl get` 확인 명령어 복사 기능 (`--context` 포함)
- `DeployStep`에 `Logs` 필드 추가, `StepTracker.AppendLog`로 스텝별 kubectl 로그 축적
- `StepTracker`에 `Subscribe`/`Unsubscribe`/`publish` 메서드 추가 (WebSocket 실시간 이벤트 전파)
- 인메모리 `StepTracker`로 배포 단계별 진행 상태 추적 (30초 후 자동 정리)
- GET `/cicd/deployments/:id` 엔드포인트 (배포 상태 + 스텝 로그 병합)
- CI/CD List 상세 패널 4개 탭: Info (Pipeline + Target + Stages + Variables), Monitoring, History, Actions
- `DataTable`에 `renderExpanded` prop 추가 (행 아래 인라인 상세 패널)
- CI/CD History 페이지에서 특정 파이프라인 배포 이력만 필터링 (`?pipeline=<id>`)
- 배포 시 현재 로그인 사용자가 `deployed_by`로 자동 기록
- Helm 차트 ServiceAccount 템플릿 추가
- API Deployment에 wait-for-db initContainer 추가 (PostgreSQL 준비 대기)
- CI/CD kind 클러스터 배포 시연 가이드 (`docs/guides/cicd-pipeline-kind-deploy-guide.md`)
- 시행착오 및 해결 방법 레퍼런스 (`docs/agent-reference.md`)
- Pipeline 타입에 `dockerfilePath`, `dockerContext`, `envVars` 필드 추가 — 프론트엔드에서 백엔드 빌드 설정 데이터를 표시
- CI/CD List 상세 Info 탭에 "Build Configuration" 카드 추가 (Dockerfile, Build Context 표시)
- CI/CD List 상세 Info 탭에 실제 환경변수 표시 (하드코딩 3개 → 백엔드 `env_vars` 기반, 마스킹 토글)
- CI/CD List 상세 Monitoring/History 탭에 로딩 상태 표시 추가

### Changed

- **설치 단계 실행 방식을 DAG 의존성 기반으로 전환** (#61): 고정 phase 루프 대신 단계 간 의존성을 따라 실행하도록 변경. OpenBao는 PostgreSQL/MinIO 이후·핵심 서비스 직전으로 정렬.

- **예시 시드 데이터 제거** (#82): 예시용 `nullus-devsecops-stack` 기본값을 제거하고, kind 클러스터 등록이 실제 endpoint를 사용하도록 수정.

- **스택 툴 아이콘·분류 표시 정리** (#73): 툴 아이콘을 로컬 SVG로 교체하고 템플릿 툴을 카테고리별 색상으로 구분.

- **배포 로그 페이지 UI 개선**: 타임라인 스텝, 세그먼트 프로그레스 바, Raw Logs 콘솔, Attention 패널(warn/error 필터), Pod Watch 패널로 구성한 새 레이아웃. WS 연결 전 "Connecting..." / 연결 후 파드 없음 "No pods in namespace yet." 으로 상태 구분.

- **Status API `namespace` 필드**: `omitempty` 제거 — 스택 네임스페이스가 빈 값이어도 항상 필드 포함해 반환.

- **`podNamespace` 폴백 처리**: `??` → `||` 변경으로 빈 문자열까지 폴백 처리.

- **Stack Install 페이지**: Quick Start 카드 및 Kubernetes Preview 섹션 제거.
- Monitoring Dashboard Cluster 뷰를 선택 클러스터 기준으로 재구성: Stack 모니터링 합산 + Stack 매핑이 없을 때 클러스터 실집계 자동 fallback
- Monitoring Dashboard의 CI/CD 탭 표시 정책 변경: 탭은 항상 노출하고, 클러스터 타입이 `target`이 아닐 때 비활성화
- CI/CD List 레이아웃을 Stack List 패턴으로 통일: 하단 확장 행 제거, 좌측 목록 + 우측 상세 패널(모바일은 하단)
- CI/CD List 상세 탭 구조 단순화: `Actions` 탭 제거, 주요 액션은 상세 헤더 버튼으로 통합
- CI/CD Pipeline Setup/Developer Deploy의 클러스터 선택을 Target Cluster 타입으로 제한
- Developer Deploy 네임스페이스 UX 개선: `default` 기본 제공 + `New Namespace` 직접 입력 지원
- Pipeline Logs 화면 상태 문구 개선: 배포 종료 후 로그 없음 상태를 명확히 안내
- Kind 로컬 클러스터 구성 조정: `scripts/kind-cluster.yaml`에 worker 노드 1대 추가
- 로그인 후 기본 진입 경로를 Home으로 통일 (모든 역할에서 로그인 완료 시 Home 페이지로 리다이렉트)
- 매니페스트 생성기: `ImageRef` 필드 추가 — 설정 시 템플릿 하드코딩 이미지 대신 빌드된 이미지 사용
- `ManifestApplier.ApplyWithTracking`에 `stepOffset` variadic 파라미터 추가 (빌드 단계 이후 인덱스 보정)
- `NewDeployPipeline`에 옵셔널 DI 패턴 도입 (`WithImagePreparer`, `WithClusterTargetProvider`)
- StepTracker 클린업 타이머 30초 → 5분 (빌드 시간 고려)
- Playwright E2E 테스트: Korean 셀렉터 → English 셀렉터 전환 (기본 언어 en)
- Rollback 테스트 제거 (CI/CD History에서 Rollback 기능 제거됨)
- Stack 템플릿 카운트 3 → 4 (github-argocd-v1 추가 반영)
- `POST /cicd/pipelines` 응답 포맷을 `{"pipeline": {...}, "warning": "..."}` 구조로 변경 (warning은 Stack 미완료 시 optional 포함)
- `PipelineRepository.List` 시그니처에 `stackID ...string` variadic 파라미터 추가
- Stack History 라우팅 동작을 조정해 설치 직후 목록 캐시가 늦게 갱신되더라도 URL의 `stackId`를 우선 유지하도록 변경했습니다.
- Stack Deploy 화면의 상태 계산 로직을 개선해 WS 연결 여부만으로 `running`으로 오인하지 않고 API의 최종 상태를 우선 반영하도록 변경했습니다.
- 템플릿 생성/수정 화면의 OSS 분류를 스택 설치 분류 체계와 일치시키고 모달 폭/ID 입력 UX를 개선했습니다.
- Stack create request mapping now translates UI storage modes (`existing-all`, `existing`) to the backend storage contract (`existing-connect`) before submission.
- Deploy 위저드를 5단계에서 6단계로 재구성 (앱 이름 → Git → 클러스터 → 리소스 → 환경변수 → 매니페스트 확인)
- 앱 템플릿 그리드 제거, CI/CD Template의 `app_type`으로 앱 타입 자동 결정
- CI/CD 배포 진행 UI를 polling 방식에서 WebSocket 실시간 스트리밍으로 전환
- CI/CD List Logs 버튼이 Pipeline Logs 전용 페이지(`/cicd/pipelines/:id/logs`)로 이동
- `DeployPipeline` usecase를 `Start`(동기, DB 저장) + `ApplyAsync`(비동기, K8s 배포)로 분리, HTTP 202 즉시 반환
- `ManifestApplier.ApplyWithTracking`이 각 매니페스트 적용 결과와 로그를 `StepTracker`에 기록
- CI/CD List/History 페이지가 각 항목 아래 인라인 상세 패널로 변경 (하단 패널 → 행 아래 인라인)
- CI/CD History에서 Rollback 기능 전체 제거 (백엔드 미구현)
- CI/CD List/History 페이지가 백엔드 API 응답을 정확히 매핑 (앱 타입, 클러스터명, 상태, 배포일)
- CI/CD List 테이블에서 Deploy 버튼 제거 (상세 패널의 Run으로 통합)
- `go-web-api` 템플릿 이미지를 빌드 이미지에서 런타임 서버로 변경 (`nginx:alpine`)
- Migration Job을 pre-install Hook에서 외부 마이그레이션 패턴으로 전환
- Cluster/CI/CD 모니터링 뷰의 목업 데이터를 실제 API 데이터로 교체 (`useDashboard()` 폴링 축적, `usePipelines()`+`useDeployments()` 연동)
- `useScopedClusters()` 훅을 `admin-api.ts`로 통합하고 `stack-api.ts` 중복 정의 제거
- CI/CD List 상세 History 탭 배포 소요 시간 포맷 개선 (`42s` → `1m 42s`)

### Fixed

- **차트 기본 이미지가 존재하지 않는 경로를 가리키던 문제** (#100): 저장소 리네임 이후 `values.yaml`의 기본값이 `ghcr.io/cloud-nullus/nullus-api`(세그먼트 부족) + ghcr에 없는 태그 `0.1.0-alpha`를 가리켜, 차트만으로는 설치가 불가능했다. 실재 경로 `ghcr.io/cloud-nullus/nullus/nullus-*`로 교정하고 `tag`를 비워 `Chart.appVersion` 폴백이 동작하도록 변경 — 릴리즈 시 동기화할 지점이 `Chart.yaml` 한 곳으로 줄었다.

- **스택 설치 기본 클러스터 선택** (#97): 클러스터 이름 하드코딩(`kind-nullus-platform`) 폴백에 의존해, name/type 데이터가 어긋나면 의도와 다른 클러스터가 선택될 수 있었다. `type`/`types` 필드만으로 판단하는 `findPlatformCluster`로 통일.

- **로그인 후 로그인 화면으로 튕기던 문제** (#78): 저장소가 `cloud-nullus/draft` → `cloud-nullus/nullus`로 리네임된 뒤에도 에어갭 설정이 옛 ghcr 경로를 참조해, 리네임 직전에 고정된 구버전 `nullus-web` 이미지가 설치되고 있었다. 해당 번들에는 세션 인증 헤더 전송 수정이 빠져 있어 API가 401을 반환하고 프론트가 로그아웃 처리했다. 이미지 경로를 새 경로로 교정.

- **GitHub 선택 시 GitLab이 함께 설치되던 문제** (#56): `installing_gitlab`·`installing_runner` 실행 조건을 도구 이름 기준으로 제한.

- **GitLab CE 표기 시 GitLab 설치 단계를 건너뛰던 문제** (#85): 템플릿 상세 모달의 버전 표기도 매트릭스 스냅샷 기준으로 정정.

- **OpenBao 설치 순서·헬스 게이트 정합화** (#57, #61, #88): OpenBao 단계를 Phase A 초반으로 배치하고 미선택 시 자동 비활성화. 토큰 소스는 설치 시점과 별도 동기화 경로에서 공통 생성하도록 정리.

- **kind 클러스터 재생성 후 설치 실패** (#62): kubeconfig 조회 시 endpoint drift를 자동 동기화해 cert-manager 단계에서 실패하던 문제를 완화.

- **otel-collector 이미지 pull 실패** (#63): 실재하지 않는 image:tag 조합을 만들던 override를 제거하고 차트 기본값을 사용 (#59 회귀).

- **클러스터 모니터링 Pod 목록 모달 복구** (#67): Pod Status 카드에서 파드 런타임 상태를 바로 확인하는 흐름을 원복.

- **카카오클라우드 배포 정합성·이식성·스크립트 버그** (#86): #79에 대한 리뷰 지적 19건을 트리아지해 검증된 항목을 반영.

- **Stack List 회귀** (#60): 머지 후 이전 버전 목록이 표시되던 문제 수정.

- **Sizing Profile 드롭다운 즉시 반영**: 프로파일 저장 후 드롭다운에 즉시 반영되지 않는 버그 수정 (캐시 invalidation 누락).

- **`usePodWatch` 재연결 시 에러 초기화**: WS 재연결 성공 시 이전 연결의 stale 에러 메시지가 남는 문제 수정.
- 스택 재시도 안정화: cert-manager 네임스페이스/CRD ownership 감지, startupapicheck job optional 처리, GitLab rollout timeout 확장, rollback 잔존 리소스 정리를 반영해 rolled_back 재배포 경로를 안정화했습니다.
- 설치 단계 정합성 수정: `installing_openbao` 단계가 Orchestrator/UseCase 순서와 일치하도록 정렬해 `integration_check out-of-order` 실패를 수정했습니다.
- Stack 상세의 Gateway PF Copy 개선: 스택별 `GATEWAY_NAME`을 포함한 명령으로 잘못된 gateway service 선택을 방지하고, 접속정보 복사본에 Primary URLs + Gateway Port-Forward 섹션을 추가했습니다.
- 포트포워딩 스크립트 안전성 보강: 컨텍스트 폴백 메시지 정정 및 선택된 gateway service에 443 포트가 없을 때 HTTP-only로 자동 폴백하도록 수정했습니다.

- Stack 모니터링 OSS 상태 계산에서 one-shot 완료 Job Pod(`*-migrations*`, `*-job*`)를 제외해 GitLab migration 완료 Pod로 인한 `warning` 오탐을 방지
- Developer Deploy 진행 화면의 Created Resources 중복 노출 이슈를 리소스 dedupe 로직으로 보정
- CI/CD Deployment 상세 파싱 보강: step 로그가 없는 응답 형식도 fallback 로그로 표시
- Use Base Template 진입 시 선택하지 않은 리소스가 자동 선택되던 문제를 수정해 실제 템플릿 선택 상태가 그대로 반영되도록 했습니다.
- Stack List 상태/클러스터 표시 정합성을 수정해 `connected + completed` 케이스가 `Running`으로 노출되고 모니터링 탭 조건이 일관되게 동작하도록 보정했습니다.
- Stack Compatibility 검증 시 스택이 실제 배포된 클러스터의 Kubernetes 버전을 기준으로 평가되도록 수정했습니다.
- Alert Rules edits now reflect immediately after Save by awaiting the update mutation, refetching the DB-backed list, and reopening the modal with fresh server data.
- Empty Template에서 Observability만 선택해도 `storage.plan_mode` 검증 오류가 나지 않도록 storage payload 생성 조건을 수정했습니다.
- Organization 화면의 `Add User` 버튼이 존재하지 않는 `/admin/user-management` 대신 실제 라우트인 `/admin/users`로 이동하도록 수정했습니다.
- Stack gateway deploy now skips `BackendTLSPolicy` manifests when the cluster does not provide the `BackendTLSPolicy` CRD, so Gateway and HTTPRoute resources can still be applied.
- Breadcrumb에서 동일한 key `/cicd/list`가 2회 사용되어 React 경고 발생하던 문제
- Dockerfile Go 버전이 `go.mod`와 불일치 (`1.24` → `1.26`)
- `web/Dockerfile` 빌드 컨텍스트 경로 오류 (`web/nginx.conf` → `nginx.conf`)
- `web/Dockerfile` npm ci peer dependency 충돌 (`--legacy-peer-deps` 추가)
- API Deployment에 ConfigMap 볼륨 마운트 누락으로 config 파일을 찾지 못하던 문제
- `getPipelineStatusLabel`의 커스텀 `Translate` 타입을 i18next `TFunction`으로 변경하여 CI/CD 3개 페이지 9건의 TypeScript 에러 해소
- Stack 페이지에서 클러스터 `connection_status` 필드 접근 오류 (`Cluster` 타입 통합 후 `status`로 수정)
- 클러스터 API 매핑과 스택 템플릿/설치 동작 정합성 수정 (클러스터 필드 매핑, 스택 템플릿 카운트, 설치 페이지 선택 동작 보정)
- 관리 화면 유효성 검증 흐름과 다국어 표시 개선 (Cluster/CI-CD/Stack/OSS 리소스 페이지 ko/en 번역 보완)
- 스택 템플릿 설명 로케일 오버라이드 보강 — 템플릿별 언어 설명 오버라이드 로직 추가
- CI/CD 템플릿 설명 다국어 처리 및 우선순위 정렬 개선
- 클러스터 등록/수정 검증 흐름 통합 — 백엔드 핸들러와 프론트엔드 클러스터 페이지의 검증 로직 단일화
- Register Cluster 다이얼로그의 클러스터 타입 옵션 순서 조정
- Stack List 삭제 후 목록 즉시 반영 및 상세 패널 중복 표시 수정

### Security

- **OSS SSO 자동로그인** (#98): Keycloak을 IdP로 포털(nullus-web)과 OSS 스택 앱(Argo CD·Grafana·Harbor·MinIO·GitLab·Prometheus·OpenSearch)을 단일 SSO로 묶었다. 포털 OIDC 로그인·로그아웃(end-session), OSS 앱 confidential client 자동 프로비저닝, OIDC 미지원 앱(Prometheus·OpenSearch)의 oauth2-proxy 우회를 포함. 브라우저 `crypto.subtle`이 secure context를 요구해 PKCE의 전제가 되므로 게이트웨이 HTTP 80 → HTTPS 443 강제 리다이렉트를 함께 배선했다. #93·#95의 provider 추상화와는 층위가 다르다 — 그쪽은 IdP 기동·주입, 이쪽은 기동된 IdP에 앱을 물리는 부분이다.

- **OIDC를 설치 옵션으로 분리** (#93): IdP를 플랫폼 상시 기능이 아니라 runbook 선택 옵션(`--auth=<keycloak|authentik|none>`, 기본 `keycloak`)으로 정리하고, provider별 OIDC 환경변수를 API·웹에 주입하도록 배선. 기본값이 `keycloak`이므로 기존 동작은 보존된다. provider 선정 근거는 `docs/20_개발가이드/OIDC_Provider_선정기준.md` 참조.

### Known Issues

alpha 단계이므로 아래 결함을 안고 릴리즈합니다 (릴리즈 정책 §9.0-3). `ci.yml`이 `disabled_manually` 상태라 자동 게이트가 없고, 2026-07-28 릴리즈 담당 로컬 검증에서 확인한 값입니다.

- **Go e2e 테스트 2건 실패**: `TestScenario4_CICDPipelineFlow`, `TestUAT2_Jieun_Developer`. 나머지 32개 패키지와 `make build`는 통과.

- **프론트엔드 단위 테스트 38건 실패** (9파일 / 490건 중). 타입체크(`tsc --noEmit`)는 통과.
- 위 실패는 이번 릴리즈에서 새로 생긴 것이 아니라 기존 결함이며, `ci.yml` 재활성화와 함께 수정합니다 (정책 §13-2).
- **`0.1.0-alpha`·`0.2.0-alpha`에는 태그·Release가 없습니다.** 해당 섹션은 기록상의 버전이므로 compare 링크도 걸리지 않습니다 (정책 §3).

## [0.2.0-alpha] - 2026-03-28

### Added

- Stack Install 5단계 Wizard 완성 (Resource Planning, Storage Plan, YAML View, Deploy Script, Dry Run)
- Stack List 상세 패널 (커넥션 정보, 상태, 인라인 디테일)
- Helm Orchestrator 다중 Phase DAG 실행 및 실제 Helm install/upgrade/rollback
- Helm Values Generator (Stack config → values.yaml 자동 생성)
- Stack Monitoring API 엔드포인트
- OSS Resource Defaults 도메인 전체 구현 (Entity, Port, Repository, UseCase)
- Stack Create/Delete UseCase 분리 및 확장
- OSS Resource Default 관리 페이지 (Admin 전용)
- Go 테스트 커버리지 검증 스크립트 (`scripts/check-coverage.sh`)
- DB 마이그레이션 000022-000028 (리소스 기본값, 템플릿 버전 정렬, 상태 enum 확장, 목업 스택)

### Changed

- Stack Install 최종 배포 검토 흐름을 YAML View → Deploy Script → Dry Run 단계로 확장
- Stack Name 하단에 Access Domain 입력란 추가 (`{StackName}.internal`)
- OSS 버전 메타데이터가 템플릿 편집 시에도 보존되도록 API 정규화
- GitLab 계열 OSS를 단일 Helm 번들로 통합
- Mock 데이터 fallback을 전 페이지에서 제거 (API 실패 시 빈 배열 반환)
- Stack Template 카드의 접근성 개선 (중첩 button → `div[role="button"]`)
- 마이그레이션 파일 번호 정리 및 중복 방지

### Fixed

- Organization 생성 시 DB 미저장 (API 경로 `/admin/organizations` → `/admin/orgs`)
- Mock auth ORG_ID/User ID가 DB 시드와 불일치하여 org 기반 API 실패
- CORS `AllowHeaders`에 `X-Org-ID` 누락
- 스택 시드 config JSON이 `StackConfig` 구조체와 불일치하여 unmarshal 실패
- 스택 히스토리 diff 초기값 하드코딩 → 최신 2개 버전 자동 선택
- 스택 히스토리 스냅샷 null 크래시 → null-safe 처리
- 클러스터 `unreachable`/`auth_failed` 상태 매핑 누락
- 개발 모드에서 rate limiter가 프론트엔드 요청 차단 → 프로덕션 전용으로 변경

## [0.1.0-alpha] - 2026-03-15

### Added

- Organization 설정 등록 — PostgreSQL Repository, CRUD API
- K8s Cluster 등록/검증 — client-go 검증 어댑터, Kubeconfig AES-256-GCM 암호화
- DevSecOps Stack 설정 5단계 Wizard — React Hook Form + Zod 검증
- Golden Path 템플릿 3종 — PostgreSQL Repository, Seed 데이터
- Stack 자동 설치/배포/이력 — Helm SDK 3-Phase DAG, WebSocket 로그 스트리밍, Rollback
- CI/CD Pipeline 템플릿 — Pipeline 템플릿, K8s Manifest Generator
- CI/CD Pipeline 배포/이력 — client-go Dynamic Applier, 배포 추적
- 모니터링/알림 — Prometheus HTTP Client, Dashboard, Alert CRUD
- 버전 호환성 관리 — 호환성 매트릭스, 검증 API, JSONB Diff
- UI 권한 체계 — Keycloak OIDC JWT, dual-mode 인증, 라우트별 RBAC
- 리소스 예상량 계산 — 리소스 계산기, 비용 추정
- React 19 + TypeScript + Vite + Tailwind CSS 4 + shadcn/ui 프론트엔드 (15개 페이지)
- Go 1.26 + Echo v4 + PostgreSQL 백엔드 (Clean Architecture + DDD, 5 Bounded Context)
- GitHub Actions CI (Go test + Vite build + Vitest + Playwright E2E)
- Docker 멀티스테이지 빌드 + Helm 차트
- testcontainers-go 통합 테스트 인프라
- 로컬 개발 환경 스크립트 (`runbook_local.sh`)

### Fixed

- 프론트엔드-백엔드 호환성: 템플릿 tools 매핑, cluster status 필드 통일
- PostgresOrgRepository NULL default_admin_id 스캔 오류
- estimated_install_time 나노초→분 변환 오버플로우

<!--
compare 링크는 실제로 발행된 태그만 가리킨다 (릴리즈 정책 §3).
0.1.0-alpha / 0.2.0-alpha 는 CHANGELOG 기록만 존재하고 git 태그·GitHub Release 가 발행된 적이 없어
링크를 두지 않는다. v0.3.0-alpha 태그 push 이후 아래 링크가 유효해진다.
-->
[unreleased]: https://github.com/cloud-nullus/nullus/compare/v0.6.0...HEAD
[0.6.0]: https://github.com/cloud-nullus/nullus/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/cloud-nullus/nullus/compare/v0.4.1...v0.5.0
[0.4.1]: https://github.com/cloud-nullus/nullus/compare/v0.4.0-alpha...v0.4.1
[0.4.0-alpha]: https://github.com/cloud-nullus/nullus/compare/v0.3.0-alpha...v0.4.0-alpha
[0.3.0-alpha]: https://github.com/cloud-nullus/nullus/releases/tag/v0.3.0-alpha
