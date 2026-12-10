package usecase

import (
	"context"
	"errors"
	"sync/atomic"
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"

	"github.com/cloud-nullus/draft/internal/stack/adapter/repository"
	"github.com/cloud-nullus/draft/internal/stack/domain"
	"github.com/cloud-nullus/draft/internal/stack/port"
)

type fakeCacheClearer struct {
	cleared atomic.Int32
}

func (f *fakeCacheClearer) Clear() { f.cleared.Add(1) }

func validPayload(id string) *domain.CompatibilityMatrix {
	return &domain.CompatibilityMatrix{
		ID:     id,
		Name:   "Valid Matrix " + id,
		Status: "untested",
		Kubernetes: domain.KubernetesCompat{
			Min: "1.27", Max: "1.35", Recommended: "1.35",
		},
		Tools: map[string]domain.ToolVersion{
			"db": {
				Name: "Postgres", HelmVersion: "12.0.0", AppVersion: "16.0",
				Tier: "stable", ArchSupport: []string{"amd64", "arm64"},
			},
		},
	}
}

func TestManageCompatibility_Create_Valid_ClearsCache(t *testing.T) {
	repo := repository.NewMemoryCompatibilityRepository()
	cache := &fakeCacheClearer{}
	uc := NewManageCompatibility(repo, WithVerdictCacheClearer(cache))

	require.NoError(t, uc.Create(context.Background(), validPayload("mc-v1")))
	assert.EqualValues(t, 1, cache.cleared.Load())
}

func TestManageCompatibility_Create_InvalidStatus_Rejected(t *testing.T) {
	repo := repository.NewMemoryCompatibilityRepository()
	uc := NewManageCompatibility(repo)

	m := validPayload("mc-bad-status")
	m.Status = "bogus"
	err := uc.Create(context.Background(), m)
	require.Error(t, err)
	assert.True(t, IsValidationError(err))
}

func TestManageCompatibility_Create_InvalidArch_Rejected(t *testing.T) {
	repo := repository.NewMemoryCompatibilityRepository()
	uc := NewManageCompatibility(repo)

	m := validPayload("mc-bad-arch")
	m.Tools["db"] = domain.ToolVersion{
		Name: "Postgres", HelmVersion: "12.0.0", AppVersion: "16.0",
		Tier: "stable", ArchSupport: []string{"s390x"},
	}
	err := uc.Create(context.Background(), m)
	require.Error(t, err)
	assert.True(t, IsValidationError(err))
}

func TestManageCompatibility_Create_EmptyTools_Rejected(t *testing.T) {
	repo := repository.NewMemoryCompatibilityRepository()
	uc := NewManageCompatibility(repo)

	m := validPayload("mc-empty-tools")
	m.Tools = map[string]domain.ToolVersion{}
	err := uc.Create(context.Background(), m)
	require.Error(t, err)
	assert.True(t, IsValidationError(err))
}

func TestManageCompatibility_Update_NotFound_Forwards(t *testing.T) {
	repo := repository.NewMemoryCompatibilityRepository()
	uc := NewManageCompatibility(repo)

	err := uc.Update(context.Background(), validPayload("not-there"))
	require.Error(t, err)
	assert.True(t, errors.Is(err, port.ErrCompatibilityMatrixNotFound))
}

func TestManageCompatibility_Delete_CacheCleared(t *testing.T) {
	repo := repository.NewMemoryCompatibilityRepository()
	cache := &fakeCacheClearer{}
	uc := NewManageCompatibility(repo, WithVerdictCacheClearer(cache))

	require.NoError(t, uc.Create(context.Background(), validPayload("del-v1")))
	cache.cleared.Store(0) // reset after Create
	require.NoError(t, uc.Delete(context.Background(), "del-v1"))
	assert.EqualValues(t, 1, cache.cleared.Load())
}

func TestManageCompatibility_Delete_MissingID_Rejected(t *testing.T) {
	uc := NewManageCompatibility(repository.NewMemoryCompatibilityRepository())
	err := uc.Delete(context.Background(), "")
	require.Error(t, err)
	assert.True(t, IsValidationError(err))
}

func TestManageCompatibility_NilCacheClearer_NoPanic(t *testing.T) {
	uc := NewManageCompatibility(repository.NewMemoryCompatibilityRepository())
	require.NoError(t, uc.Create(context.Background(), validPayload("no-cache")))
}

// unguardedCompatRepo 는 저장소 쪽 가드가 없는 저장소다 — 읽기 전용 규칙을 유스케이스가
// 스스로 지키는지 본다. 쓰기는 기록만 한다.
type unguardedCompatRepo struct {
	*repository.MemoryCompatibilityRepository
	writes int
}

func (r *unguardedCompatRepo) Update(context.Context, *domain.CompatibilityMatrix) error {
	r.writes++
	return nil
}

func (r *unguardedCompatRepo) Delete(context.Context, string) error {
	r.writes++
	return nil
}

// 카탈로그 매트릭스는 관리 API 로 고치지도 지우지도 않는다. 고쳐도 다음 기동에 카탈로그로
// 되돌아가고, 그 지식은 업스트림에 남지 않는다 — 바꾸려면 카탈로그를 고치는 PR 을 낸다.
func TestManageCompatibility_CatalogMatrix_ReadOnly(t *testing.T) {
	repo := &unguardedCompatRepo{MemoryCompatibilityRepository: repository.NewMemoryCompatibilityRepository()}
	cache := &fakeCacheClearer{}
	uc := NewManageCompatibility(repo, WithVerdictCacheClearer(cache))
	ctx := context.Background()

	assert.ErrorIs(t, uc.Update(ctx, validPayload("gitlab-allinone-v1")), port.ErrCompatibilityMatrixReadOnly)
	assert.ErrorIs(t, uc.Delete(ctx, "gitlab-allinone-v1"), port.ErrCompatibilityMatrixReadOnly)
	assert.Zero(t, repo.writes, "읽기 전용 매트릭스에 쓰기가 닿았다")
	assert.Zero(t, cache.cleared.Load())
}

// 관리자가 만든 매트릭스는 local 이다 — 본문이 출처를 적어 보내도 카탈로그 행을 만들 수 없다.
func TestManageCompatibility_Create_AlwaysLocal(t *testing.T) {
	repo := repository.NewMemoryCompatibilityRepository()
	uc := NewManageCompatibility(repo)
	m := validPayload("mine-v1")
	m.Source = domain.MatrixSourceCatalog

	require.NoError(t, uc.Create(context.Background(), m))
	got, err := repo.GetByID(context.Background(), "mine-v1")
	require.NoError(t, err)
	assert.Equal(t, domain.MatrixSourceLocal, got.Source)
}

// local 매트릭스는 지금처럼 고치고 지운다.
func TestManageCompatibility_LocalMatrix_StaysEditable(t *testing.T) {
	repo := repository.NewMemoryCompatibilityRepository()
	uc := NewManageCompatibility(repo)
	ctx := context.Background()
	require.NoError(t, uc.Create(ctx, validPayload("mine-v1")))

	edited := validPayload("mine-v1")
	edited.Name = "Edited"
	require.NoError(t, uc.Update(ctx, edited))
	got, err := repo.GetByID(ctx, "mine-v1")
	require.NoError(t, err)
	assert.Equal(t, "Edited", got.Name)
	assert.Equal(t, domain.MatrixSourceLocal, got.Source)

	require.NoError(t, uc.Delete(ctx, "mine-v1"))
	_, err = repo.GetByID(ctx, "mine-v1")
	assert.Error(t, err)
}
