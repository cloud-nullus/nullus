package repository

import (
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strings"
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

const compatSourceMigration = "000110_compatibility_matrix_source.up.sql"

// 000110 은 지금까지 시드한 매트릭스를 빠짐없이 catalog 로 표시한다.
//
// 하나라도 빠지면 그 행은 local 로 남고, 기동 때 동기화가 같은 id 의 local 행을 건너뛰어
// 카탈로그 값이 영영 반영되지 않는다. 시드가 아닌 id 를 넣으면 관리자가 만든 행을
// 카탈로그 동기화가 덮는다.
func TestCompatSourceMigration_MarksEverySeededMatrix(t *testing.T) {
	dir := filepath.Join("..", "..", "..", "..", "db", "migrations")
	raw, err := os.ReadFile(filepath.Join(dir, compatSourceMigration))
	require.NoError(t, err)

	in := regexp.MustCompile(`(?s)WHERE id IN \((.*?)\)`).FindStringSubmatch(string(raw))
	require.NotNil(t, in, "000110 에 WHERE id IN (...) 이 없다")
	marked := quotedIDs(in[1])

	entries, err := os.ReadDir(dir)
	require.NoError(t, err)
	insert := regexp.MustCompile(`(?s)INSERT INTO compatibility_matrices\b(.*?);`)
	seededSet := map[string]bool{}
	for _, e := range entries {
		name := e.Name()
		if !strings.HasSuffix(name, ".up.sql") || name >= compatSourceMigration {
			continue
		}
		body, err := os.ReadFile(filepath.Join(dir, name))
		require.NoError(t, err)
		for _, m := range insert.FindAllStringSubmatch(string(body), -1) {
			for _, row := range regexp.MustCompile(`\(\s*'([a-z0-9][a-z0-9-]+)'\s*,`).FindAllStringSubmatch(m[1], -1) {
				seededSet[row[1]] = true
			}
		}
	}
	seeded := make([]string, 0, len(seededSet))
	for id := range seededSet {
		seeded = append(seeded, id)
	}
	sort.Strings(seeded)

	require.NotEmpty(t, seeded)
	assert.Equal(t, seeded, marked)
}

func quotedIDs(list string) []string {
	var out []string
	for _, m := range regexp.MustCompile(`'([^']+)'`).FindAllStringSubmatch(list, -1) {
		out = append(out, m[1])
	}
	sort.Strings(out)
	return out
}

// 000110 뒤의 마이그레이션은 매트릭스를 넣거나 고치지 않는다 — 매트릭스의 원본은
// catalog/compatibility/*.yaml 이고, API 가 기동할 때 DB 를 그것과 같게 맞춘다.
//
// 마이그레이션이 넣은 행은 source 가 local 로 들어가 같은 id 의 카탈로그 매트릭스를 영영
// 가로막고, 카탈로그 행을 고친 값은 다음 기동에 카탈로그 값으로 되돌아간다.
func TestMigrationsAfterCatalog_DoNotWriteMatrices(t *testing.T) {
	dir := filepath.Join("..", "..", "..", "..", "db", "migrations")
	entries, err := os.ReadDir(dir)
	require.NoError(t, err)
	write := regexp.MustCompile(`(?i)\b(INSERT\s+INTO|UPDATE)\s+compatibility_matrices\b`)
	for _, e := range entries {
		name := e.Name()
		if !strings.HasSuffix(name, ".up.sql") || name <= compatSourceMigration {
			continue
		}
		body, err := os.ReadFile(filepath.Join(dir, name))
		require.NoError(t, err)
		assert.False(t, write.Match(body),
			"%s 가 compatibility_matrices 에 쓴다 — 매트릭스는 catalog/compatibility/<id>.yaml 로 더하거나 고친다", name)
	}
}
