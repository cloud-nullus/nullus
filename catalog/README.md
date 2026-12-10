# 버전 카탈로그

Nullus 가 설치하는 OSS 버전과, 어떤 도구 버전 조합이 함께 검증됐는지(호환성 매트릭스)의
**원본**이다. 버전 정보를 고치는 일은 이 디렉터리를 고치는 PR 이다 — 리뷰 · CI · 이력이
그대로 검증 기록이 된다(nullus-plan#118).

```
catalog/
  versions.yaml                 # 설치 기준선 — Nullus 가 설치하는 차트 · 앱 버전
  compatibility/<id>.yaml       # 호환성 매트릭스 하나에 파일 하나. 파일 이름이 곧 id
  schema/*.schema.json          # 두 파일의 JSON 스키마(편집기 자동 완성 · CI 검사)
  catalog.go                    # 바이너리에 내장한다(go:embed)
```

각 YAML 의 첫 줄 `# yaml-language-server: $schema=...` 덕분에 VS Code 의 YAML 확장이
필드 이름과 허용 값을 바로 알려 준다.

## 카탈로그가 어떻게 쓰이나

API 는 카탈로그를 바이너리에 내장하고, **기동할 때 DB 의 매트릭스를 카탈로그와 같게
맞춘다.**

- 카탈로그에 있는 매트릭스는 넣거나 고친다. 내용이 같으면 손대지 않는다.
- 카탈로그에서 빠진 매트릭스는 지운다.
- 그 설치본의 관리자가 만든 매트릭스(`local`)는 건드리지 않는다. 같은 id 의 `local`
  매트릭스가 있으면 그 카탈로그 매트릭스는 들어가지 않고 경고 로그를 남긴다.
- 동기화가 실패하면 DB 를 그대로 두고 경고 로그만 남긴다 — 배포 게이트는 직전 값으로
  계속 판정한다.

카탈로그에서 온 매트릭스는 관리 API 로 고치거나 지울 수 없다(`409
COMPATIBILITY_MATRIX_READ_ONLY`). 고쳐도 다음 기동에 되돌아가고 업스트림에도 남지 않기
때문이다. 관리 화면(`/admin/stack-versions`)에는 `카탈로그`(`Catalog`) 배지가 붙는다.

## 매트릭스를 더하거나 고칠 때

1. `compatibility/<id>.yaml` 을 만들거나 고친다. `id` 는 파일 이름과 같아야 한다.
   새 템플릿의 매트릭스라면 `id` 를 템플릿 id 와 같게 둔다.
2. 버전 값은 모두 따옴표로 감싼다(`"1.35"`). 따옴표가 없으면 YAML 은 숫자로 읽어
   도구에 따라 `1.30` 이 `1.3` 이 된다 — 스키마가 막는다.
3. 매트릭스 항목 중 `versions.yaml` 의 `matrix_names` 에 있는 이름(예: `Argo CD`)은
   설치 기준선과 같은 차트 · 앱 버전을 적는다. 화면이 보여 주는 버전과 실제로 설치되는
   버전이 갈라지지 않게 하는 규칙이다.
4. 왜 그 조합 · 상태인지 근거를 주석으로 남긴다(검증한 날짜, 실측 환경, 이슈 링크).

**마이그레이션으로 매트릭스를 넣지 않는다.** `000110` 뒤의 마이그레이션이
`compatibility_matrices` 에 쓰면 테스트가 막는다 — 마이그레이션이 넣은 행은 `local` 이 되어
같은 id 의 카탈로그 매트릭스를 가로막는다.

## 설치 버전을 올릴 때

지금(1단계)은 `internal/stack/domain/connection.go` 의 상수가 실제 설치 버전을 정하고,
`versions.yaml` 은 그 상수와 같아야 한다. 버전을 올릴 때는 **상수 · `versions.yaml` ·
그 도구가 들어간 매트릭스**를 같은 PR 에서 함께 고친다. 2단계에서 상수를 `versions.yaml`
로부터 만들어 이 이중 관리를 없앤다.

## 검사

```bash
go test ./internal/stack/adapter/catalog/ ./internal/stack/adapter/repository/
go test ./internal/stack/usecase/ -run SyncCompatibilityCatalog
```

| 검사 | 보는 것 |
|------|---------|
| `TestCatalogFiles_MatchSchema` | 모든 파일이 JSON 스키마를 지킨다 |
| `TestMatrices_Rejects*` | 모르는 필드 · 중복 키 · 파일 이름과 다른 id · 문서 둘 |
| `TestSyncCompatibilityCatalog_EmbeddedCatalogPassesValidation` | 관리 API 와 같은 값 검사(상태 · 등급 · 아키텍처 · 버전 형식) |
| `TestVersions_MatchDomainConstants` | `versions.yaml` 이 `connection.go` 상수와 같다 |
| `TestMatrices_DeclareInstallBaseline` | 매트릭스의 기준선 도구가 `versions.yaml` 과 같은 버전이다 |
| `TestChartVersionsMatchCompatibilityMatrix` | 설치 단계가 쓰는 차트 버전이 매트릭스와 같다 |
| `TestMigrationsAfterCatalog_DoNotWriteMatrices` | 새 마이그레이션이 매트릭스를 쓰지 않는다 |
