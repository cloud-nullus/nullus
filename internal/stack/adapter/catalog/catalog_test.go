package catalog

import (
	"io/fs"
	"path"
	"sort"
	"strings"
	"testing"
	"testing/fstest"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"

	catalogfs "github.com/cloud-nullus/draft/catalog"
	"github.com/cloud-nullus/draft/internal/stack/domain"
)

const validMatrix = `id: sample-v1
name: "Sample"
status: verified
kubernetes:
  min: "1.27"
  max: "1.35"
  recommended: "1.35"
tools:
  cd_tool:
    name: "Argo CD"
    chart_version: "7.7.16"
    app_version: "v2.13.3"
    min_k8s_version: "1.26"
    arch_support: [amd64, arm64]
    tier: stable
`

func matrixFS(files map[string]string) fstest.MapFS {
	out := fstest.MapFS{}
	for name, body := range files {
		out["compatibility/"+name] = &fstest.MapFile{Data: []byte(body)}
	}
	return out
}

// 내장 카탈로그의 파일마다 매트릭스 하나가 id 순서로 나오고, 모두 카탈로그 출처다.
func TestDefault_Matrices_LoadsEveryFileAsCatalog(t *testing.T) {
	matrices, err := Default().Matrices()
	require.NoError(t, err)

	files, err := fs.Glob(catalogfs.FS, "compatibility/*.yaml")
	require.NoError(t, err)
	require.Len(t, matrices, len(files))

	ids := make([]string, 0, len(matrices))
	for _, m := range matrices {
		ids = append(ids, m.ID)
		assert.Equal(t, domain.MatrixSourceCatalog, m.Source, m.ID)
		assert.NotEmpty(t, m.Tools, m.ID)
	}
	assert.True(t, sort.StringsAreSorted(ids), "id 순서여야 한다: %v", ids)

	stems := make([]string, 0, len(files))
	for _, f := range files {
		stems = append(stems, strings.TrimSuffix(path.Base(f), ".yaml"))
	}
	sort.Strings(stems)
	assert.Equal(t, stems, ids)
}

// YAML 의 chart_version 은 도메인의 HelmVersion 이다 — 나머지 필드도 그대로 옮긴다.
func TestMatrices_MapsFieldsToDomain(t *testing.T) {
	matrices, err := New(matrixFS(map[string]string{"sample-v1.yaml": validMatrix})).Matrices()
	require.NoError(t, err)
	require.Len(t, matrices, 1)

	m := matrices[0]
	assert.Equal(t, "sample-v1", m.ID)
	assert.Equal(t, "Sample", m.Name)
	assert.Equal(t, "verified", m.Status)
	assert.Equal(t, domain.KubernetesCompat{Min: "1.27", Max: "1.35", Recommended: "1.35"}, m.Kubernetes)
	assert.Equal(t, domain.ToolVersion{
		Name: "Argo CD", HelmVersion: "7.7.16", AppVersion: "v2.13.3",
		MinK8sVersion: "1.26", ArchSupport: []string{"amd64", "arm64"}, Tier: "stable",
	}, m.Tools["cd_tool"])
	assert.Equal(t, domain.MatrixSourceCatalog, m.Source)
}

// 오타 난 필드를 조용히 버리면 기여자는 버전을 올렸다고 믿는데 아무것도 바뀌지 않는다.
func TestMatrices_RejectsUnknownField(t *testing.T) {
	body := strings.Replace(validMatrix, "chart_version:", "chart_verison:", 1)
	_, err := New(matrixFS(map[string]string{"sample-v1.yaml": body})).Matrices()
	require.Error(t, err)
	assert.Contains(t, err.Error(), "compatibility/sample-v1.yaml")
	assert.Contains(t, err.Error(), "chart_verison")
}

// 파일 이름이 곧 id 다 — 리뷰어가 파일 목록만 보고 어떤 매트릭스가 바뀌는지 알 수 있어야 한다.
func TestMatrices_RejectsIDNotMatchingFileName(t *testing.T) {
	_, err := New(matrixFS(map[string]string{"other-v1.yaml": validMatrix})).Matrices()
	require.Error(t, err)
	assert.Contains(t, err.Error(), "other-v1")
	assert.Contains(t, err.Error(), "sample-v1")
}

// 같은 카테고리를 두 번 쓰면 뒤의 것이 앞의 것을 덮는다 — 어느 쪽이 맞는지 모른다.
func TestMatrices_RejectsDuplicateKey(t *testing.T) {
	body := validMatrix + `  cd_tool:
    name: "Flux"
    chart_version: "2.0.0"
    app_version: "v2.0.0"
    arch_support: [amd64]
    tier: beta
`
	_, err := New(matrixFS(map[string]string{"sample-v1.yaml": body})).Matrices()
	require.Error(t, err)
	assert.Contains(t, err.Error(), "compatibility/sample-v1.yaml")
}

// 파일 하나에 매트릭스 하나다. 둘째 문서는 읽히지 않고 사라진다.
func TestMatrices_RejectsSecondDocument(t *testing.T) {
	body := validMatrix + "---\n" + validMatrix
	_, err := New(matrixFS(map[string]string{"sample-v1.yaml": body})).Matrices()
	require.Error(t, err)
	assert.Contains(t, err.Error(), "compatibility/sample-v1.yaml")
}

// 카탈로그가 비었다면 내장이 깨진 것이다. 그대로 동기화하면 모든 카탈로그 행이 지워진다.
func TestMatrices_RejectsEmptyCatalog(t *testing.T) {
	_, err := New(fstest.MapFS{"versions.yaml": &fstest.MapFile{Data: []byte("tools: {}\n")}}).Matrices()
	require.Error(t, err)
}
