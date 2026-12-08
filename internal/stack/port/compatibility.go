package port

import (
	"context"
	"errors"

	"github.com/cloud-nullus/draft/internal/stack/domain"
)

// Sentinel errors exposed so handlers can map to HTTP status without
// string matching. F8-Phase5 (재개) introduces CRUD on compatibility
// matrices; admin endpoints distinguish 404 (not found) vs 409 (already
// exists) based on these values.
var (
	ErrCompatibilityMatrixNotFound = errors.New("compatibility matrix not found")
	ErrCompatibilityMatrixExists   = errors.New("compatibility matrix already exists")
	// ErrCompatibilityMatrixReadOnly 는 카탈로그 매트릭스를 관리 API 로 고치거나 지우려 할 때다.
	ErrCompatibilityMatrixReadOnly = errors.New("compatibility matrix comes from the catalog and is read-only")
)

// CompatibilityCatalog 는 카탈로그(저장소의 catalog/compatibility/*.yaml)가 선언한 매트릭스다.
// 돌려주는 매트릭스의 Source 는 domain.MatrixSourceCatalog 다.
type CompatibilityCatalog interface {
	Matrices() ([]*domain.CompatibilityMatrix, error)
}

// CompatibilityCatalogStore 는 저장소의 카탈로그 매트릭스를 카탈로그와 같게 맞춘다.
//
// 카탈로그에 있는 매트릭스는 넣거나 고치고, 카탈로그에서 빠진 catalog 행은 지운다.
// local 행은 건드리지 않는다 — 같은 id 의 local 행이 있으면 그 매트릭스를 건너뛴다.
// 한 트랜잭션으로 한다: 도중에 실패하면 아무것도 바뀌지 않는다.
type CompatibilityCatalogStore interface {
	SyncCatalog(ctx context.Context, matrices []*domain.CompatibilityMatrix) (CatalogSyncResult, error)
}

// CatalogSyncResult 는 동기화가 한 일이다. 모두 매트릭스 id 이고 정렬돼 있다.
type CatalogSyncResult struct {
	// Changed 는 새로 넣었거나 내용이 바뀐 catalog 행이다. 같으면 손대지 않는다.
	Changed []string
	// Removed 는 카탈로그에서 빠져 지운 catalog 행이다.
	Removed []string
	// SkippedLocal 은 같은 id 의 local 행이 있어 넣지 못한 카탈로그 매트릭스다.
	SkippedLocal []string
}

// CompatibilityRepository defines the interface for compatibility matrix persistence.
type CompatibilityRepository interface {
	GetAll(ctx context.Context) ([]*domain.CompatibilityMatrix, error)
	GetByID(ctx context.Context, id string) (*domain.CompatibilityMatrix, error)
	Validate(ctx context.Context, tools map[string]string) (*domain.CompatibilityMatrix, error)

	// Create persists a new matrix. Returns ErrCompatibilityMatrixExists
	// when the id collides with an existing row.
	Create(ctx context.Context, m *domain.CompatibilityMatrix) error
	// Update replaces every mutable field on the matrix identified by
	// m.ID. Returns ErrCompatibilityMatrixNotFound when the row is
	// missing; no-op partial-update semantics — callers send the full
	// desired state.
	Update(ctx context.Context, m *domain.CompatibilityMatrix) error
	// Delete removes the matrix. Idempotent — missing row returns nil so
	// the admin UI can re-issue delete on an already-deleted id without
	// error. Handlers map post-facto 404s via GetByID when strict
	// semantics are desired.
	Delete(ctx context.Context, id string) error
}
