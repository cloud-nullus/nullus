package usecase

import (
	"context"
	"errors"
	"fmt"

	"github.com/cloud-nullus/draft/internal/stack/domain"
	"github.com/cloud-nullus/draft/internal/stack/port"
)

// SyncCompatibilityCatalog 는 저장소의 카탈로그 매트릭스를 내장 카탈로그와 같게 맞춘다
// (nullus-plan#118). API 가 기동할 때 한 번 돈다.
//
// 카탈로그는 관리 API 와 같은 검사(validateMatrixPayload)를 거친다 — 두 경로로 들어온
// 매트릭스가 같은 모양이어야 배포 게이트가 같은 판정을 낸다. 하나라도 어기면 아무것도
// 쓰지 않는다. local 매트릭스는 저장소가 건드리지 않는다.
type SyncCompatibilityCatalog struct {
	catalog port.CompatibilityCatalog
	store   port.CompatibilityCatalogStore
	cache   VerdictCacheClearer
}

// SyncCompatibilityCatalogOption configures optional dependencies.
type SyncCompatibilityCatalogOption func(*SyncCompatibilityCatalog)

// WithSyncVerdictCacheClearer 는 매트릭스가 바뀌었을 때 판정 캐시를 비운다.
func WithSyncVerdictCacheClearer(c VerdictCacheClearer) SyncCompatibilityCatalogOption {
	return func(u *SyncCompatibilityCatalog) { u.cache = c }
}

func NewSyncCompatibilityCatalog(catalog port.CompatibilityCatalog, store port.CompatibilityCatalogStore, opts ...SyncCompatibilityCatalogOption) *SyncCompatibilityCatalog {
	u := &SyncCompatibilityCatalog{catalog: catalog, store: store}
	for _, opt := range opts {
		opt(u)
	}
	return u
}

// Execute 는 카탈로그를 검사해 저장소에 맞춘다. 검사에서 막히면 저장소는 그대로다.
func (u *SyncCompatibilityCatalog) Execute(ctx context.Context) (port.CatalogSyncResult, error) {
	matrices, err := u.catalog.Matrices()
	if err != nil {
		return port.CatalogSyncResult{}, fmt.Errorf("카탈로그 읽기: %w", err)
	}
	// 빈 카탈로그를 맞추면 모든 카탈로그 행이 지워진다. 카탈로그가 비는 일은 내장이
	// 깨졌을 때뿐이다.
	if len(matrices) == 0 {
		return port.CatalogSyncResult{}, errors.New("카탈로그에 매트릭스가 없다 — 동기화하지 않는다")
	}

	seen := make(map[string]struct{}, len(matrices))
	checked := make([]*domain.CompatibilityMatrix, 0, len(matrices))
	for _, m := range matrices {
		cp := copyMatrix(m)
		if err := validateMatrixPayload(cp); err != nil {
			return port.CatalogSyncResult{}, fmt.Errorf("카탈로그 매트릭스 %s: %w", m.ID, err)
		}
		if _, dup := seen[cp.ID]; dup {
			return port.CatalogSyncResult{}, fmt.Errorf("카탈로그에 매트릭스 %s 가 두 번 있다", cp.ID)
		}
		seen[cp.ID] = struct{}{}
		cp.Source = domain.MatrixSourceCatalog
		checked = append(checked, cp)
	}

	res, err := u.store.SyncCatalog(ctx, checked)
	if err != nil {
		return port.CatalogSyncResult{}, fmt.Errorf("카탈로그 동기화: %w", err)
	}
	if u.cache != nil && (len(res.Changed) > 0 || len(res.Removed) > 0) {
		u.cache.Clear()
	}
	return res, nil
}

// copyMatrix 는 검사가 정규화하며 고치는 값이 카탈로그 쪽 객체에 번지지 않게 깊게 복사한다.
func copyMatrix(m *domain.CompatibilityMatrix) *domain.CompatibilityMatrix {
	cp := *m
	cp.Tools = make(map[string]domain.ToolVersion, len(m.Tools))
	for category, t := range m.Tools {
		t.ArchSupport = append([]string(nil), t.ArchSupport...)
		cp.Tools[category] = t
	}
	return &cp
}
