package repository

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"sort"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/cloud-nullus/draft/internal/stack/domain"
	"github.com/cloud-nullus/draft/internal/stack/port"
)

type PostgresCompatibilityRepository struct {
	pool *pgxpool.Pool
}

var (
	_ port.CompatibilityRepository   = (*PostgresCompatibilityRepository)(nil)
	_ port.CompatibilityCatalogStore = (*PostgresCompatibilityRepository)(nil)
)

func NewPostgresCompatibilityRepository(pool *pgxpool.Pool) *PostgresCompatibilityRepository {
	return &PostgresCompatibilityRepository{pool: pool}
}

func (r *PostgresCompatibilityRepository) GetAll(ctx context.Context) ([]*domain.CompatibilityMatrix, error) {
	const q = `
		SELECT id, name, status, k8s_min, k8s_max, k8s_recommended, tools, source
		FROM compatibility_matrices
		ORDER BY id ASC`

	rows, err := r.pool.Query(ctx, q)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var matrices []*domain.CompatibilityMatrix
	for rows.Next() {
		m, err := scanCompatibilityMatrix(rows)
		if err != nil {
			return nil, err
		}
		matrices = append(matrices, m)
	}

	return matrices, rows.Err()
}

func (r *PostgresCompatibilityRepository) GetByID(ctx context.Context, id string) (*domain.CompatibilityMatrix, error) {
	const q = `
		SELECT id, name, status, k8s_min, k8s_max, k8s_recommended, tools, source
		FROM compatibility_matrices
		WHERE id = $1`

	m, err := scanCompatibilityMatrix(r.pool.QueryRow(ctx, q, id))
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, fmt.Errorf("compatibility matrix %q not found", id)
		}
		return nil, err
	}

	return m, nil
}

func (r *PostgresCompatibilityRepository) Validate(ctx context.Context, tools map[string]string) (*domain.CompatibilityMatrix, error) {
	matrices, err := r.GetAll(ctx)
	if err != nil {
		return nil, err
	}

	for _, m := range matrices {
		if matchesMatrix(m, tools) {
			return m, nil
		}
	}

	return nil, fmt.Errorf("no compatible matrix found for the given tool combination")
}

// Create inserts a new matrix. Returns port.ErrCompatibilityMatrixExists
// when the id is already present (ON CONFLICT DO NOTHING + rows-affected check).
// 출처가 비면 local 이다 — 카탈로그 행은 SyncCatalog 만 만든다.
func (r *PostgresCompatibilityRepository) Create(ctx context.Context, m *domain.CompatibilityMatrix) error {
	toolsJSON, err := json.Marshal(m.Tools)
	if err != nil {
		return fmt.Errorf("marshal tools: %w", err)
	}
	source := m.Source
	if source == "" {
		source = domain.MatrixSourceLocal
	}
	const q = `
		INSERT INTO compatibility_matrices
			(id, name, status, k8s_min, k8s_max, k8s_recommended, tools, source)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
		ON CONFLICT (id) DO NOTHING`
	tag, err := r.pool.Exec(ctx, q,
		m.ID, m.Name, m.Status,
		m.Kubernetes.Min, m.Kubernetes.Max, m.Kubernetes.Recommended,
		toolsJSON, source,
	)
	if err != nil {
		return err
	}
	if tag.RowsAffected() == 0 {
		return port.ErrCompatibilityMatrixExists
	}
	return nil
}

// Update replaces every mutable column. Returns
// port.ErrCompatibilityMatrixNotFound when no row matched, and
// port.ErrCompatibilityMatrixReadOnly for a catalog row.
func (r *PostgresCompatibilityRepository) Update(ctx context.Context, m *domain.CompatibilityMatrix) error {
	toolsJSON, err := json.Marshal(m.Tools)
	if err != nil {
		return fmt.Errorf("marshal tools: %w", err)
	}
	const q = `
		UPDATE compatibility_matrices
		SET name = $2, status = $3, k8s_min = $4, k8s_max = $5,
		    k8s_recommended = $6, tools = $7, updated_at = NOW()
		WHERE id = $1 AND source <> 'catalog'`
	tag, err := r.pool.Exec(ctx, q,
		m.ID, m.Name, m.Status,
		m.Kubernetes.Min, m.Kubernetes.Max, m.Kubernetes.Recommended,
		toolsJSON,
	)
	if err != nil {
		return err
	}
	if tag.RowsAffected() == 0 {
		if r.isCatalogRow(ctx, m.ID) {
			return port.ErrCompatibilityMatrixReadOnly
		}
		return port.ErrCompatibilityMatrixNotFound
	}
	return nil
}

// Delete removes a matrix. Idempotent — missing id is not an error.
// 카탈로그 행은 지우지 않는다(port.ErrCompatibilityMatrixReadOnly).
func (r *PostgresCompatibilityRepository) Delete(ctx context.Context, id string) error {
	tag, err := r.pool.Exec(ctx, `DELETE FROM compatibility_matrices WHERE id = $1 AND source <> 'catalog'`, id)
	if err != nil {
		return err
	}
	if tag.RowsAffected() == 0 && r.isCatalogRow(ctx, id) {
		return port.ErrCompatibilityMatrixReadOnly
	}
	return nil
}

// isCatalogRow 는 id 의 행이 카탈로그 행인지다. 읽지 못하면 아니라고 본다 — 쓰기는 이미
// WHERE source <> 'catalog' 로 막혔고, 여기서는 오류 종류만 고른다.
func (r *PostgresCompatibilityRepository) isCatalogRow(ctx context.Context, id string) bool {
	var source string
	if err := r.pool.QueryRow(ctx, `SELECT source FROM compatibility_matrices WHERE id = $1`, id).Scan(&source); err != nil {
		return false
	}
	return source == domain.MatrixSourceCatalog
}

// catalogSyncLockKey 는 동기화를 한 번에 하나씩 돌게 하는 advisory lock 이다 — 레플리카
// 둘이 같이 기동해도 한쪽이 끝난 뒤 다른 쪽이 같은 결과를 확인만 한다.
const catalogSyncLockKey = "nullus.compatibility_catalog_sync"

// SyncCatalog 는 카탈로그 매트릭스를 이 테이블에 맞춘다(port.CompatibilityCatalogStore).
//
// 카탈로그에 있는 매트릭스는 넣거나 고치고 — 값이 같으면 손대지 않는다 — 카탈로그에서
// 빠진 catalog 행은 지운다. 같은 id 의 local 행이 있으면 건너뛴다. 한 트랜잭션이다.
func (r *PostgresCompatibilityRepository) SyncCatalog(ctx context.Context, matrices []*domain.CompatibilityMatrix) (port.CatalogSyncResult, error) {
	res := port.CatalogSyncResult{Changed: []string{}, Removed: []string{}, SkippedLocal: []string{}}

	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return res, fmt.Errorf("begin: %w", err)
	}
	defer func() { _ = tx.Rollback(ctx) }()

	if _, err := tx.Exec(ctx, `SELECT pg_advisory_xact_lock(hashtext($1))`, catalogSyncLockKey); err != nil {
		return res, fmt.Errorf("lock: %w", err)
	}

	sources := map[string]string{}
	rows, err := tx.Query(ctx, `SELECT id, source FROM compatibility_matrices`)
	if err != nil {
		return res, fmt.Errorf("read sources: %w", err)
	}
	for rows.Next() {
		var id, source string
		if err := rows.Scan(&id, &source); err != nil {
			rows.Close()
			return res, fmt.Errorf("scan source: %w", err)
		}
		sources[id] = source
	}
	rows.Close()
	if err := rows.Err(); err != nil {
		return res, fmt.Errorf("read sources: %w", err)
	}

	// 값이 같으면 고치지 않는다(IS DISTINCT FROM) — updated_at 이 기동마다 바뀌지 않고,
	// Changed 가 실제로 바뀐 매트릭스만 말한다. tools 는 jsonb 라 키 순서와 무관하게 비교된다.
	const upsert = `
		INSERT INTO compatibility_matrices
			(id, name, status, k8s_min, k8s_max, k8s_recommended, tools, source)
		VALUES ($1, $2, $3, $4, $5, $6, $7, 'catalog')
		ON CONFLICT (id) DO UPDATE
		   SET name = EXCLUDED.name, status = EXCLUDED.status,
		       k8s_min = EXCLUDED.k8s_min, k8s_max = EXCLUDED.k8s_max,
		       k8s_recommended = EXCLUDED.k8s_recommended, tools = EXCLUDED.tools,
		       updated_at = NOW()
		 WHERE compatibility_matrices.source = 'catalog'
		   AND (compatibility_matrices.name, compatibility_matrices.status,
		        compatibility_matrices.k8s_min, compatibility_matrices.k8s_max,
		        compatibility_matrices.k8s_recommended, compatibility_matrices.tools)
		       IS DISTINCT FROM
		       (EXCLUDED.name, EXCLUDED.status, EXCLUDED.k8s_min, EXCLUDED.k8s_max,
		        EXCLUDED.k8s_recommended, EXCLUDED.tools)`

	keep := make([]string, 0, len(matrices))
	for _, m := range matrices {
		keep = append(keep, m.ID)
		if source, ok := sources[m.ID]; ok && source != domain.MatrixSourceCatalog {
			res.SkippedLocal = append(res.SkippedLocal, m.ID)
			continue
		}
		toolsJSON, err := json.Marshal(m.Tools)
		if err != nil {
			return res, fmt.Errorf("marshal tools %s: %w", m.ID, err)
		}
		tag, err := tx.Exec(ctx, upsert,
			m.ID, m.Name, m.Status,
			m.Kubernetes.Min, m.Kubernetes.Max, m.Kubernetes.Recommended,
			toolsJSON,
		)
		if err != nil {
			return res, fmt.Errorf("upsert %s: %w", m.ID, err)
		}
		if tag.RowsAffected() > 0 {
			res.Changed = append(res.Changed, m.ID)
		}
	}

	removed, err := tx.Query(ctx,
		`DELETE FROM compatibility_matrices WHERE source = 'catalog' AND NOT (id = ANY($1)) RETURNING id`, keep)
	if err != nil {
		return res, fmt.Errorf("remove stale: %w", err)
	}
	for removed.Next() {
		var id string
		if err := removed.Scan(&id); err != nil {
			removed.Close()
			return res, fmt.Errorf("scan removed: %w", err)
		}
		res.Removed = append(res.Removed, id)
	}
	removed.Close()
	if err := removed.Err(); err != nil {
		return res, fmt.Errorf("remove stale: %w", err)
	}

	if err := tx.Commit(ctx); err != nil {
		return res, fmt.Errorf("commit: %w", err)
	}
	sort.Strings(res.Changed)
	sort.Strings(res.Removed)
	sort.Strings(res.SkippedLocal)
	return res, nil
}

type compatibilityScanner interface {
	Scan(dest ...any) error
}

func scanCompatibilityMatrix(row compatibilityScanner) (*domain.CompatibilityMatrix, error) {
	var (
		m         domain.CompatibilityMatrix
		toolsJSON []byte
	)

	err := row.Scan(
		&m.ID,
		&m.Name,
		&m.Status,
		&m.Kubernetes.Min,
		&m.Kubernetes.Max,
		&m.Kubernetes.Recommended,
		&toolsJSON,
		&m.Source,
	)
	if err != nil {
		return nil, err
	}

	if err := json.Unmarshal(toolsJSON, &m.Tools); err != nil {
		return nil, fmt.Errorf("unmarshal tools: %w", err)
	}

	return &m, nil
}
