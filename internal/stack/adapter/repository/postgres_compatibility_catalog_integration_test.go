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

// 카탈로그의 첫 판은 마이그레이션이 남긴 시드와 같은 값이다 — 기동 때 동기화가 돌아도
// 매트릭스가 바뀌지 않는다(nullus-plan#118 1단계: 동작 변화 없음).
//
// 다르면 어느 매트릭스의 어느 값인지 보인다. 그때는 카탈로그를 시드 값으로 맞춘다 —
// 운영 DB 가 지금 들고 있는 값이 시드이기 때문이다.
func TestCatalogMatchesMigratedSeed(t *testing.T) {
	pool, cleanup := setupPostgres(t)
	defer cleanup()
	ctx := context.Background()
	repo := NewPostgresCompatibilityRepository(pool)

	before, err := repo.GetAll(ctx)
	require.NoError(t, err)
	for _, m := range before {
		assert.Equalf(t, domain.MatrixSourceCatalog, m.Source, "000110 이 시드 %s 를 catalog 로 표시하지 않았다", m.ID)
	}

	catalog, err := stackcatalog.Default().Matrices()
	require.NoError(t, err)
	require.Len(t, before, len(catalog), "시드와 카탈로그의 매트릭스 수가 다르다")
	for i := range catalog {
		assert.Equalf(t, *catalog[i], *before[i], "시드 %s 와 카탈로그가 다르다", before[i].ID)
	}

	res, err := repo.SyncCatalog(ctx, catalog)
	require.NoError(t, err)
	t.Logf("첫 동기화 결과: %+v", res)
	assert.Empty(t, res.Removed)
	assert.Empty(t, res.SkippedLocal)

	after, err := repo.GetAll(ctx)
	require.NoError(t, err)
	assert.Equal(t, before, after, "동기화가 시드 매트릭스를 바꿨다")
}

// 동기화 규칙: 카탈로그에 있는 것은 넣거나 고치고, 빠진 catalog 행은 지우고, local 행은
// 건드리지 않는다. 같은 입력으로 다시 돌리면 아무것도 바꾸지 않는다.
func TestPostgresCompatibility_SyncCatalog(t *testing.T) {
	pool, cleanup := setupPostgres(t)
	defer cleanup()
	ctx := context.Background()
	repo := NewPostgresCompatibilityRepository(pool)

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
