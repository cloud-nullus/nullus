package repository

import (
	"context"
	"fmt"
	"sort"
	"strings"
	"sync"

	stackcatalog "github.com/cloud-nullus/draft/internal/stack/adapter/catalog"
	"github.com/cloud-nullus/draft/internal/stack/domain"
	"github.com/cloud-nullus/draft/internal/stack/port"
)

// MemoryCompatibilityRepository is an in-memory implementation of port.CompatibilityRepository
// pre-loaded with the embedded catalog (catalog/compatibility/*.yaml).
type MemoryCompatibilityRepository struct {
	mu       sync.RWMutex
	matrices map[string]*domain.CompatibilityMatrix
}

// NewMemoryCompatibilityRepository constructs a MemoryCompatibilityRepository with the
// catalog matrices pre-loaded.
func NewMemoryCompatibilityRepository() *MemoryCompatibilityRepository {
	r := &MemoryCompatibilityRepository{
		matrices: make(map[string]*domain.CompatibilityMatrix),
	}
	for _, m := range defaultCompatibilityMatrices() {
		r.matrices[m.ID] = m
	}
	return r
}

// GetAll returns all compatibility matrices in id order, like the Postgres repository.
func (r *MemoryCompatibilityRepository) GetAll(_ context.Context) ([]*domain.CompatibilityMatrix, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()
	sorted := r.sortedMatricesLocked()
	result := make([]*domain.CompatibilityMatrix, 0, len(sorted))
	for _, m := range sorted {
		cp := *m
		result = append(result, &cp)
	}
	return result, nil
}

// sortedMatricesLocked 는 매트릭스를 id 순서로 돌려준다. 호출자가 읽기 잠금을 쥐고 있어야 한다.
//
// Postgres 저장소(ORDER BY id)와 같은 순서여야 한다. 맵 순서로 돌면 같은 요청이
// 실행마다 다른 매트릭스로 판정된다 — 겹치는 매트릭스의 아키텍처 정보가 다르면
// 배포 게이트의 통과·차단이 그때그때 갈린다.
func (r *MemoryCompatibilityRepository) sortedMatricesLocked() []*domain.CompatibilityMatrix {
	ids := make([]string, 0, len(r.matrices))
	for id := range r.matrices {
		ids = append(ids, id)
	}
	sort.Strings(ids)
	out := make([]*domain.CompatibilityMatrix, 0, len(ids))
	for _, id := range ids {
		out = append(out, r.matrices[id])
	}
	return out
}

// GetByID returns the compatibility matrix with the given ID.
func (r *MemoryCompatibilityRepository) GetByID(_ context.Context, id string) (*domain.CompatibilityMatrix, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()
	m, ok := r.matrices[id]
	if !ok {
		return nil, fmt.Errorf("compatibility matrix %q not found", id)
	}
	cp := *m
	return &cp, nil
}

// Validate finds the best matching matrix for the given tool map (tool category -> tool name).
// Returns the first matrix in id order whose tools all match — the same choice the
// Postgres repository makes. Returns an error if no match is found.
func (r *MemoryCompatibilityRepository) Validate(_ context.Context, tools map[string]string) (*domain.CompatibilityMatrix, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()

	for _, m := range r.sortedMatricesLocked() {
		if matchesMatrix(m, tools) {
			cp := *m
			return &cp, nil
		}
	}
	return nil, fmt.Errorf("no compatible matrix found for the given tool combination")
}

// Create persists a new matrix. Returns ErrCompatibilityMatrixExists when the
// id collides with an existing row. F8-Phase5 admin CRUD endpoint backing.
func (r *MemoryCompatibilityRepository) Create(_ context.Context, m *domain.CompatibilityMatrix) error {
	if m == nil || strings.TrimSpace(m.ID) == "" {
		return fmt.Errorf("compatibility matrix: id is required")
	}
	r.mu.Lock()
	defer r.mu.Unlock()
	if _, ok := r.matrices[m.ID]; ok {
		return port.ErrCompatibilityMatrixExists
	}
	cp := *m
	if cp.Source == "" {
		cp.Source = domain.MatrixSourceLocal
	}
	r.matrices[m.ID] = &cp
	return nil
}

// Update replaces every mutable field on the matrix identified by m.ID.
func (r *MemoryCompatibilityRepository) Update(_ context.Context, m *domain.CompatibilityMatrix) error {
	if m == nil || strings.TrimSpace(m.ID) == "" {
		return fmt.Errorf("compatibility matrix: id is required")
	}
	r.mu.Lock()
	defer r.mu.Unlock()
	existing, ok := r.matrices[m.ID]
	if !ok {
		return port.ErrCompatibilityMatrixNotFound
	}
	if existing.ReadOnly() {
		return port.ErrCompatibilityMatrixReadOnly
	}
	cp := *m
	cp.Source = existing.Source
	r.matrices[m.ID] = &cp
	return nil
}

// Delete is idempotent — missing row returns nil. Handlers that want strict
// 404 semantics should GetByID beforehand. 카탈로그 매트릭스는 지우지 않는다.
func (r *MemoryCompatibilityRepository) Delete(_ context.Context, id string) error {
	if strings.TrimSpace(id) == "" {
		return fmt.Errorf("compatibility matrix: id is required")
	}
	r.mu.Lock()
	defer r.mu.Unlock()
	if existing, ok := r.matrices[id]; ok && existing.ReadOnly() {
		return port.ErrCompatibilityMatrixReadOnly
	}
	delete(r.matrices, id)
	return nil
}

// matchesMatrix returns true when every tool in the request is present in the matrix.
func matchesMatrix(m *domain.CompatibilityMatrix, tools map[string]string) bool {
	for category, name := range tools {
		tv, ok := m.Tools[category]
		if !ok {
			return false
		}
		if !strings.EqualFold(tv.Name, name) {
			return false
		}
	}
	return true
}

// defaultCompatibilityMatrices 는 바이너리에 내장한 카탈로그(catalog/compatibility/*.yaml)의
// 매트릭스다. 운영(Postgres)은 API 기동 때 같은 카탈로그로 맞춘다 — 개발 · 테스트 경로가
// 코드에 따로 적어 둔 매트릭스를 쓰면 카탈로그와 조용히 갈라진다.
//
// 카탈로그가 깨졌다면 빌드에 들어간 파일이 잘못된 것이다. 카탈로그 패키지의 테스트가
// 먼저 막으므로 여기서는 멈춘다.
func defaultCompatibilityMatrices() []*domain.CompatibilityMatrix {
	matrices, err := stackcatalog.Default().Matrices()
	if err != nil {
		panic(fmt.Sprintf("내장 카탈로그를 읽지 못했다: %v", err))
	}
	return matrices
}
