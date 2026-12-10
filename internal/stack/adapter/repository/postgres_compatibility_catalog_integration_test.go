//go:build integration

package repository

import (
	"context"
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"

	stackcatalog "github.com/cloud-nullus/draft/internal/stack/adapter/catalog"
	"github.com/cloud-nullus/draft/internal/stack/domain"
	"github.com/cloud-nullus/draft/internal/stack/port"
)

// 카탈로그의 첫 판은 메모리 저장소가 들고 있던 값이다. 운영 DB 의 시드는 그 값과 몇 군데
// 갈라져 있었다 — 메모리 저장소만 고치고 마이그레이션은 따라 고치지 않은 수정들이다. 첫
// 기동의 동기화가 정확히 그 차이만 고치는지 고정한다. 여기 적지 않은 차이가 생기면(시드나
// 카탈로그가 뜻하지 않게 바뀌면) 깨진다.
//
//   - 이미지 스캐너(Trivy)를 모든 매트릭스에 — 7aedb361 은 메모리 저장소에만 넣었다
//   - gitlab-argocd-v1 · gitlab-allinone-v1 의 GitLab 은 amd64 전용 — 다른 GitLab 매트릭스와 같게
//   - github-argocd-v1 의 GHCR 최소 Kubernetes 1.27
func TestCatalogSync_CorrectsSeedDrift(t *testing.T) {
	pool, cleanup := setupPostgres(t)
	defer cleanup()
	ctx := context.Background()
	repo := NewPostgresCompatibilityRepository(pool)

	trivy := domain.ToolVersion{
		Name: "Trivy", HelmVersion: domain.TrivyChartVersion, AppVersion: domain.TrivyAppVersion,
		MinK8sVersion: "1.26", ArchSupport: []string{domain.ArchAMD64, domain.ArchARM64}, Tier: domain.ToolTierBeta,
	}
	addTrivy := func(m *domain.CompatibilityMatrix) {
		_, had := m.Tools["image_scanner"]
		assert.Falsef(t, had, "시드 %s 에 이미 이미지 스캐너가 있다 — 보정 목록이 낡았다", m.ID)
		m.Tools["image_scanner"] = trivy
	}
	gitlabAMD64Only := func(m *domain.CompatibilityMatrix) {
		for _, category := range []string{"source_repository", "ci_platform", "container_registry"} {
			tool, ok := m.Tools[category]
			require.Truef(t, ok, "%s 에 %s 가 없다", m.ID, category)
			tool.ArchSupport = []string{domain.ArchAMD64}
			m.Tools[category] = tool
		}
	}
	ghcrMinK8s := func(m *domain.CompatibilityMatrix) {
		tool := m.Tools["container_registry"]
		tool.MinK8sVersion = "1.27"
		m.Tools["container_registry"] = tool
	}
	corrections := map[string][]func(*domain.CompatibilityMatrix){
		"gitea-jenkins-argocd-lite-v1": {addTrivy},
		"gitea-jenkins-argocd-v1":      {addTrivy},
		"github-argocd-v1":             {addTrivy, ghcrMinK8s},
		"gitlab-allinone-v1":           {addTrivy, gitlabAMD64Only},
		"gitlab-argocd-otel-v1":        {addTrivy},
		"gitlab-argocd-v1":             {addTrivy, gitlabAMD64Only},
		"gitlab-harbor-v1":             {addTrivy},
		"gitlab-nexus-v1":              {addTrivy},
	}

	seed, err := repo.GetAll(ctx)
	require.NoError(t, err)
	for _, m := range seed {
		assert.Equalf(t, domain.MatrixSourceCatalog, m.Source, "000110 이 시드 %s 를 catalog 로 표시하지 않았다", m.ID)
	}

	catalog, err := stackcatalog.Default().Matrices()
	require.NoError(t, err)
	require.Len(t, seed, len(catalog), "시드와 카탈로그의 매트릭스 수가 다르다")

	var drifted []string
	for i := range catalog {
		corrected := *seed[i]
		require.Equal(t, catalog[i].ID, corrected.ID)
		if fixes, ok := corrections[corrected.ID]; ok {
			for _, fix := range fixes {
				fix(&corrected)
			}
			drifted = append(drifted, corrected.ID)
		}
		assert.Equalf(t, *catalog[i], corrected, "시드 %s 에 알려진 보정을 더해도 카탈로그와 다르다", corrected.ID)
	}

	res, err := repo.SyncCatalog(ctx, catalog)
	require.NoError(t, err)
	assert.Equal(t, drifted, res.Changed, "첫 동기화는 갈라진 시드만 고친다")
	assert.Empty(t, res.Removed)
	assert.Empty(t, res.SkippedLocal)

	after, err := repo.GetAll(ctx)
	require.NoError(t, err)
	require.Len(t, after, len(catalog))
	for i := range catalog {
		assert.Equalf(t, *catalog[i], *after[i], "동기화 뒤 %s 가 카탈로그와 다르다", catalog[i].ID)
	}

	again, err := repo.SyncCatalog(ctx, catalog)
	require.NoError(t, err)
	assert.Empty(t, again.Changed, "두 번째 기동은 아무것도 고치지 않는다")
}

// 동기화 규칙: 카탈로그에 있는 것은 넣거나 고치고, 빠진 catalog 행은 지우고, local 행은
// 건드리지 않는다. 같은 입력으로 다시 돌리면 아무것도 바꾸지 않는다.
func TestPostgresCompatibility_SyncCatalog(t *testing.T) {
	pool, cleanup := setupPostgres(t)
	defer cleanup()
	ctx := context.Background()
	repo := NewPostgresCompatibilityRepository(pool)

	// 시드와 카탈로그의 차이(TestCatalogSync_CorrectsSeedDrift)를 먼저 맞춰 둔다 — 아래에서는
	// 이 테스트가 만든 변화만 본다.
	first, err := stackcatalog.Default().Matrices()
	require.NoError(t, err)
	_, err = repo.SyncCatalog(ctx, first)
	require.NoError(t, err)

	require.NoError(t, repo.Create(ctx, localMatrix("mine-v1", "Mine")))
	require.NoError(t, repo.Create(ctx, localMatrix("clash-v1", "Admin made this")))

	catalog, err := stackcatalog.Default().Matrices()
	require.NoError(t, err)
	var next []*domain.CompatibilityMatrix
	for _, m := range catalog {
		switch m.ID {
		case "github-argocd-v1":
			continue // 카탈로그에서 빠진다
		case "gitlab-allinone-v1":
			m.Name = "GitLab All-in-One (renamed)"
		}
		next = append(next, m)
	}
	added := localMatrix("new-v1", "New")
	added.Source = domain.MatrixSourceCatalog
	clash := localMatrix("clash-v1", "Catalog wants this id")
	clash.Source = domain.MatrixSourceCatalog
	next = append(next, added, clash)

	res, err := repo.SyncCatalog(ctx, next)
	require.NoError(t, err)
	assert.Equal(t, []string{"gitlab-allinone-v1", "new-v1"}, res.Changed)
	assert.Equal(t, []string{"github-argocd-v1"}, res.Removed)
	assert.Equal(t, []string{"clash-v1"}, res.SkippedLocal)

	renamed, err := repo.GetByID(ctx, "gitlab-allinone-v1")
	require.NoError(t, err)
	assert.Equal(t, "GitLab All-in-One (renamed)", renamed.Name)

	_, err = repo.GetByID(ctx, "github-argocd-v1")
	assert.Error(t, err, "카탈로그에서 빠진 catalog 행이 남았다")

	got, err := repo.GetByID(ctx, "new-v1")
	require.NoError(t, err)
	assert.Equal(t, domain.MatrixSourceCatalog, got.Source)

	for id, name := range map[string]string{"mine-v1": "Mine", "clash-v1": "Admin made this"} {
		m, err := repo.GetByID(ctx, id)
		require.NoError(t, err)
		assert.Equal(t, domain.MatrixSourceLocal, m.Source, id)
		assert.Equal(t, name, m.Name, id)
	}

	again, err := repo.SyncCatalog(ctx, next)
	require.NoError(t, err)
	assert.Empty(t, again.Changed, "같은 카탈로그로 다시 돌렸는데 행을 고쳤다")
	assert.Empty(t, again.Removed)
	assert.Equal(t, []string{"clash-v1"}, again.SkippedLocal)
}

// 카탈로그 행은 저장소 수준에서도 고치거나 지울 수 없다. local 행은 지금처럼 된다.
func TestPostgresCompatibility_CatalogRowsAreReadOnly(t *testing.T) {
	pool, cleanup := setupPostgres(t)
	defer cleanup()
	ctx := context.Background()
	repo := NewPostgresCompatibilityRepository(pool)

	m, err := repo.GetByID(ctx, "gitlab-allinone-v1")
	require.NoError(t, err)
	m.Name = "changed"
	assert.ErrorIs(t, repo.Update(ctx, m), port.ErrCompatibilityMatrixReadOnly)
	assert.ErrorIs(t, repo.Delete(ctx, "gitlab-allinone-v1"), port.ErrCompatibilityMatrixReadOnly)

	still, err := repo.GetByID(ctx, "gitlab-allinone-v1")
	require.NoError(t, err)
	assert.Equal(t, "GitLab All-in-One", still.Name)

	assert.ErrorIs(t, repo.Update(ctx, localMatrix("nope-v1", "x")), port.ErrCompatibilityMatrixNotFound)
	assert.NoError(t, repo.Delete(ctx, "nope-v1"), "없는 id 삭제는 멱등이다")

	require.NoError(t, repo.Create(ctx, localMatrix("mine-v1", "Mine")))
	edited := localMatrix("mine-v1", "Edited")
	require.NoError(t, repo.Update(ctx, edited))
	got, err := repo.GetByID(ctx, "mine-v1")
	require.NoError(t, err)
	assert.Equal(t, "Edited", got.Name)
	assert.Equal(t, domain.MatrixSourceLocal, got.Source)
	require.NoError(t, repo.Delete(ctx, "mine-v1"))
}

func localMatrix(id, name string) *domain.CompatibilityMatrix {
	return &domain.CompatibilityMatrix{
		ID:     id,
		Name:   name,
		Status: "untested",
		Kubernetes: domain.KubernetesCompat{
			Min: "1.27", Max: "1.35", Recommended: "1.35",
		},
		Tools: map[string]domain.ToolVersion{
			"cd_tool": {Name: "Argo CD", HelmVersion: "7.7.16", AppVersion: "v2.13.3", MinK8sVersion: "1.26", ArchSupport: []string{"amd64", "arm64"}, Tier: "stable"},
		},
		Source: domain.MatrixSourceLocal,
	}
}
