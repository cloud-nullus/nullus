-- 호환성 매트릭스의 출처(nullus-plan#118).
--
-- 매트릭스의 원본은 이제 저장소의 catalog/compatibility/*.yaml 이다. API 가 기동할 때 카탈로그를
-- 이 테이블에 맞추고(source = 'catalog'), 관리자가 만든 행(source = 'local')은 건드리지 않는다.
-- 매트릭스의 버전 값을 옮기는 마이그레이션은 더 쓰지 않는다 — 카탈로그를 고친다.
--
-- 지금까지 시드한 매트릭스 10개(000009 · 000059 · 000063 · 000069 · 000072 · 000084 · 000087)를
-- catalog 로 표시한다. 카탈로그의 첫 판은 메모리 저장소의 값이라, 시드 8개에 빠져 있던 수정(이미지
-- 스캐너 · GitLab 아키텍처 · GHCR 최소 Kubernetes)을 첫 기동의 동기화가 채운다
-- (TestCatalogSync_CorrectsSeedDrift).
-- 그 밖의 행은 관리자가 만든 것으로 보고 local 로 둔다 — 관리 API 가 서버에 배선돼 있던 때는
-- 2026-04-20 ~ 05-18 뿐이다.
--
-- 값은 여기서 고치지 않는다. 다음 기동의 동기화가 카탈로그와 다른 catalog 행만 고친다.
ALTER TABLE compatibility_matrices
    ADD COLUMN IF NOT EXISTS source TEXT NOT NULL DEFAULT 'local';

ALTER TABLE compatibility_matrices
    DROP CONSTRAINT IF EXISTS chk_compatibility_matrices_source;
ALTER TABLE compatibility_matrices
    ADD CONSTRAINT chk_compatibility_matrices_source CHECK (source IN ('catalog', 'local'));

UPDATE compatibility_matrices
   SET source = 'catalog'
 WHERE id IN (
    'gitea-jenkins-argocd-lite-v1',
    'gitea-jenkins-argocd-v1',
    'github-argocd-v1',
    'gitlab-allinone-v1',
    'gitlab-argocd-otel-v1',
    'gitlab-argocd-sonarqube-v1',
    'gitlab-argocd-v1',
    'gitlab-harbor-trivy-v1',
    'gitlab-harbor-v1',
    'gitlab-nexus-v1'
 );
