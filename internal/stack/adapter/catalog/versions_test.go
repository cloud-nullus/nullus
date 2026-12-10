package catalog

import (
	"go/ast"
	"go/parser"
	"go/token"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strconv"
	"strings"
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

// versions.yaml 은 설치가 실제로 쓰는 버전(domain 상수)과 같아야 한다.
//
// 1단계에서는 상수가 설치를 정한다. 둘 중 하나만 고치면 카탈로그는 깔리지 않는 버전을
// 말하게 된다 — 000062 가 바로잡은 일이 그것이다. 2단계에서 상수를 이 파일로부터 만든다.
func TestVersions_MatchDomainConstants(t *testing.T) {
	consts := domainVersionConstants(t)

	baselines, err := Default().Versions()
	require.NoError(t, err)

	inYAML := map[string]bool{}
	for _, b := range baselines {
		inYAML[b.GoConst] = true
		chart, ok := consts[b.GoConst+"ChartVersion"]
		if !assert.Truef(t, ok, "versions.yaml 의 %s: domain 에 %sChartVersion 이 없다", b.Key, b.GoConst) {
			continue
		}
		assert.Equalf(t, chart, b.ChartVersion, "%s chart_version", b.Key)
		assert.Equalf(t, consts[b.GoConst+"AppVersion"], b.AppVersion, "%s app_version", b.Key)
	}

	for name := range consts {
		prefix, ok := strings.CutSuffix(name, "ChartVersion")
		if !ok {
			continue
		}
		assert.Truef(t, inYAML[prefix], "domain 의 %s 가 versions.yaml 에 없다 — go_const: %s 항목을 더한다", name, prefix)
	}
}

// 매트릭스가 Nullus 가 설치하는 도구를 말할 때는 설치 기준선의 버전을 말해야 한다.
// 다른 버전을 "검증된 조합" 이라고 안내하면 화면과 클러스터가 갈라진다.
func TestMatrices_DeclareInstallBaseline(t *testing.T) {
	baselines, err := Default().Versions()
	require.NoError(t, err)
	byName := map[string]Baseline{}
	for _, b := range baselines {
		for _, n := range b.MatrixNames {
			byName[n] = b
		}
	}

	matrices, err := Default().Matrices()
	require.NoError(t, err)
	for _, m := range matrices {
		for category, tool := range m.Tools {
			b, ok := byName[tool.Name]
			if !ok {
				continue // Loki · GitHub 처럼 Nullus 가 설치하지 않는 도구
			}
			assert.Equalf(t, b.ChartVersion, tool.HelmVersion, "%s %s(%s) chart_version", m.ID, category, tool.Name)
			assert.Equalf(t, b.AppVersion, tool.AppVersion, "%s %s(%s) app_version", m.ID, category, tool.Name)
		}
	}
}

// 매트릭스 이름 하나는 기준선 하나에만 속한다. 둘에 걸리면 어느 버전과 대조할지 모른다.
func TestVersions_MatrixNamesBelongToOneTool(t *testing.T) {
	baselines, err := Default().Versions()
	require.NoError(t, err)
	owner := map[string]string{}
	for _, b := range baselines {
		for _, n := range b.MatrixNames {
			if prev, dup := owner[n]; dup {
				t.Errorf("matrix_names %q 가 %s 와 %s 에 함께 있다", n, prev, b.Key)
			}
			owner[n] = b.Key
		}
	}
}

func TestVersions_SortedByKey(t *testing.T) {
	baselines, err := Default().Versions()
	require.NoError(t, err)
	require.NotEmpty(t, baselines)
	keys := make([]string, 0, len(baselines))
	for _, b := range baselines {
		keys = append(keys, b.Key)
	}
	assert.True(t, sort.StringsAreSorted(keys), "%v", keys)
}

// domainVersionConstants 는 internal/stack/domain 의 <도구>ChartVersion · <도구>AppVersion
// 문자열 상수다. ChartVersion 이 있는 도구만 고른다 — NexusCommunityEditionFirstAppVersion
// 같은 경계 값은 설치 버전이 아니다.
func domainVersionConstants(t *testing.T) map[string]string {
	t.Helper()
	dir := filepath.Join("..", "..", "domain")
	entries, err := os.ReadDir(dir)
	require.NoError(t, err)

	pattern := regexp.MustCompile(`^([A-Z][A-Za-z0-9]*)(Chart|App)Version$`)
	all := map[string]string{}
	fset := token.NewFileSet()
	for _, e := range entries {
		name := e.Name()
		if e.IsDir() || !strings.HasSuffix(name, ".go") || strings.HasSuffix(name, "_test.go") {
			continue
		}
		file, err := parser.ParseFile(fset, filepath.Join(dir, name), nil, 0)
		require.NoError(t, err)
		for _, decl := range file.Decls {
			gen, ok := decl.(*ast.GenDecl)
			if !ok || gen.Tok != token.CONST {
				continue
			}
			for _, spec := range gen.Specs {
				vs := spec.(*ast.ValueSpec)
				for i, id := range vs.Names {
					if !pattern.MatchString(id.Name) || i >= len(vs.Values) {
						continue
					}
					lit, ok := vs.Values[i].(*ast.BasicLit)
					if !ok || lit.Kind != token.STRING {
						continue
					}
					v, err := strconv.Unquote(lit.Value)
					require.NoError(t, err)
					all[id.Name] = v
				}
			}
		}
	}

	out := map[string]string{}
	for name, v := range all {
		m := pattern.FindStringSubmatch(name)
		if _, hasChart := all[m[1]+"ChartVersion"]; hasChart {
			out[name] = v
		}
	}
	require.NotEmpty(t, out)
	return out
}
