package usecase

import (
	"context"
	"errors"
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"

	stackcatalog "github.com/cloud-nullus/draft/internal/stack/adapter/catalog"
	"github.com/cloud-nullus/draft/internal/stack/domain"
	"github.com/cloud-nullus/draft/internal/stack/port"
)

type fakeCompatCatalog struct {
	matrices []*domain.CompatibilityMatrix
	err      error
}

func (f fakeCompatCatalog) Matrices() ([]*domain.CompatibilityMatrix, error) {
	return f.matrices, f.err
}

type fakeCatalogStore struct {
	calls  int
	got    []*domain.CompatibilityMatrix
	result port.CatalogSyncResult
	err    error
}

func (f *fakeCatalogStore) SyncCatalog(_ context.Context, matrices []*domain.CompatibilityMatrix) (port.CatalogSyncResult, error) {
	f.calls++
	f.got = matrices
	return f.result, f.err
}

func catalogMatrix(id string) *domain.CompatibilityMatrix {
	m := validPayload(id)
	m.Source = domain.MatrixSourceCatalog
	return m
}

// 카탈로그는 관리 API 와 같은 검사를 거쳐 저장소에 간다 — 같은 정규화(아키텍처 정렬 ·
// 빈 등급은 stable)를 받아야 두 경로로 들어온 매트릭스가 같은 모양이 된다.
func TestSyncCompatibilityCatalog_WritesValidatedCatalog(t *testing.T) {
	m := catalogMatrix("sample-v1")
	tool := m.Tools["db"]
	tool.ArchSupport = []string{"arm64", "amd64"}
	tool.Tier = ""
	m.Tools["db"] = tool
	store := &fakeCatalogStore{result: port.CatalogSyncResult{Changed: []string{"sample-v1"}}}

	res, err := NewSyncCompatibilityCatalog(fakeCompatCatalog{matrices: []*domain.CompatibilityMatrix{m}}, store).Execute(context.Background())
	require.NoError(t, err)
	assert.Equal(t, []string{"sample-v1"}, res.Changed)

	require.Len(t, store.got, 1)
	got := store.got[0]
	assert.Equal(t, domain.MatrixSourceCatalog, got.Source)
	assert.Equal(t, []string{"amd64", "arm64"}, got.Tools["db"].ArchSupport)
	assert.Equal(t, domain.ToolTierStable, got.Tools["db"].Tier)
}

// 매트릭스 하나라도 규칙을 어기면 아무것도 쓰지 않는다 — 반쯤 맞춘 카탈로그는 어느 쪽과도 다르다.
func TestSyncCompatibilityCatalog_InvalidMatrix_WritesNothing(t *testing.T) {
	bad := catalogMatrix("bad-v1")
	bad.Status = "great"
	store := &fakeCatalogStore{}

	_, err := NewSyncCompatibilityCatalog(fakeCompatCatalog{matrices: []*domain.CompatibilityMatrix{catalogMatrix("good-v1"), bad}}, store).Execute(context.Background())
	require.Error(t, err)
	assert.Contains(t, err.Error(), "bad-v1")
	assert.Zero(t, store.calls)
}

func TestSyncCompatibilityCatalog_CatalogUnreadable_WritesNothing(t *testing.T) {
	store := &fakeCatalogStore{}
	_, err := NewSyncCompatibilityCatalog(fakeCompatCatalog{err: errors.New("boom")}, store).Execute(context.Background())
	require.Error(t, err)
	assert.Zero(t, store.calls)
}

// 빈 카탈로그를 그대로 맞추면 모든 카탈로그 행이 지워진다. 카탈로그가 비는 일은 내장이
// 깨졌을 때뿐이므로 멈춘다.
func TestSyncCompatibilityCatalog_EmptyCatalog_WritesNothing(t *testing.T) {
	store := &fakeCatalogStore{}
	_, err := NewSyncCompatibilityCatalog(fakeCompatCatalog{}, store).Execute(context.Background())
	require.Error(t, err)
	assert.Zero(t, store.calls)
}

func TestSyncCompatibilityCatalog_DuplicateID_WritesNothing(t *testing.T) {
	store := &fakeCatalogStore{}
	_, err := NewSyncCompatibilityCatalog(fakeCompatCatalog{matrices: []*domain.CompatibilityMatrix{catalogMatrix("same-v1"), catalogMatrix("same-v1")}}, store).Execute(context.Background())
	require.Error(t, err)
	assert.Contains(t, err.Error(), "same-v1")
	assert.Zero(t, store.calls)
}

func TestSyncCompatibilityCatalog_StoreError_Returned(t *testing.T) {
	store := &fakeCatalogStore{err: errors.New("db down")}
	_, err := NewSyncCompatibilityCatalog(fakeCompatCatalog{matrices: []*domain.CompatibilityMatrix{catalogMatrix("a-v1")}}, store).Execute(context.Background())
	require.Error(t, err)
	assert.Contains(t, err.Error(), "db down")
}

// 판정 캐시는 매트릭스가 실제로 바뀌었을 때만 비운다.
func TestSyncCompatibilityCatalog_ClearsCacheOnlyWhenChanged(t *testing.T) {
	cases := []struct {
		name   string
		result port.CatalogSyncResult
		want   int32
	}{
		{"unchanged", port.CatalogSyncResult{}, 0},
		{"skipped local only", port.CatalogSyncResult{SkippedLocal: []string{"a-v1"}}, 0},
		{"changed", port.CatalogSyncResult{Changed: []string{"a-v1"}}, 1},
		{"removed", port.CatalogSyncResult{Removed: []string{"old-v1"}}, 1},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			cache := &fakeCacheClearer{}
			store := &fakeCatalogStore{result: tc.result}
			uc := NewSyncCompatibilityCatalog(fakeCompatCatalog{matrices: []*domain.CompatibilityMatrix{catalogMatrix("a-v1")}}, store, WithSyncVerdictCacheClearer(cache))
			_, err := uc.Execute(context.Background())
			require.NoError(t, err)
			assert.Equal(t, tc.want, cache.cleared.Load())
		})
	}
}

// 내장 카탈로그 전체가 관리 API 의 검사를 통과한다 — 통과하지 못하면 기동 때 동기화가 멈춘다.
func TestSyncCompatibilityCatalog_EmbeddedCatalogPassesValidation(t *testing.T) {
	store := &fakeCatalogStore{}
	_, err := NewSyncCompatibilityCatalog(stackcatalog.Default(), store).Execute(context.Background())
	require.NoError(t, err)
	assert.NotEmpty(t, store.got)
}
