package catalog

import (
	"bytes"
	"encoding/json"
	"io/fs"
	"testing"

	"github.com/santhosh-tekuri/jsonschema/v6"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
	"gopkg.in/yaml.v3"

	catalogfs "github.com/cloud-nullus/draft/catalog"
)

// 카탈로그 파일은 저장소의 JSON 스키마를 지킨다. 편집기도 같은 스키마로 검사한다
// (파일 첫 줄의 yaml-language-server 주석).
func TestCatalogFiles_MatchSchema(t *testing.T) {
	compat := compileSchema(t, "schema/compatibility.schema.json")
	files, err := fs.Glob(catalogfs.FS, "compatibility/*.yaml")
	require.NoError(t, err)
	require.NotEmpty(t, files)
	for _, f := range files {
		assert.NoErrorf(t, compat.Validate(yamlInstance(t, f)), "%s", f)
	}

	versions := compileSchema(t, "schema/versions.schema.json")
	assert.NoError(t, versions.Validate(yamlInstance(t, "versions.yaml")))
}

// 1.27 을 따옴표 없이 쓰면 YAML 은 숫자로 읽는다 — 1.30 이 1.3 이 된다. 스키마가 막는다.
func TestCompatibilitySchema_RejectsUnquotedVersion(t *testing.T) {
	compat := compileSchema(t, "schema/compatibility.schema.json")
	doc := []byte(`id: sample-v1
name: Sample
status: verified
kubernetes: {min: 1.27, max: "1.35", recommended: "1.35"}
tools:
  cd_tool: {name: Argo CD, chart_version: "7.7.16", app_version: v2.13.3, arch_support: [amd64], tier: stable}
`)
	assert.Error(t, compat.Validate(toInstance(t, doc)))
}

// 스키마와 관리 API 검사가 같은 값을 허용한다 — 아키텍처는 amd64 · arm64 뿐이다.
func TestCompatibilitySchema_RejectsUnknownArch(t *testing.T) {
	compat := compileSchema(t, "schema/compatibility.schema.json")
	doc := []byte(`id: sample-v1
name: Sample
status: verified
kubernetes: {min: "1.27", max: "1.35", recommended: "1.35"}
tools:
  cd_tool: {name: Argo CD, chart_version: "7.7.16", app_version: v2.13.3, arch_support: [s390x], tier: stable}
`)
	assert.Error(t, compat.Validate(toInstance(t, doc)))
}

func compileSchema(t *testing.T, name string) *jsonschema.Schema {
	t.Helper()
	raw, err := fs.ReadFile(catalogfs.FS, name)
	require.NoError(t, err)
	doc, err := jsonschema.UnmarshalJSON(bytes.NewReader(raw))
	require.NoError(t, err)
	c := jsonschema.NewCompiler()
	require.NoError(t, c.AddResource(name, doc))
	sch, err := c.Compile(name)
	require.NoError(t, err)
	return sch
}

func yamlInstance(t *testing.T, name string) any {
	t.Helper()
	raw, err := fs.ReadFile(catalogfs.FS, name)
	require.NoError(t, err)
	return toInstance(t, raw)
}

// toInstance 는 YAML 을 JSON 값으로 바꾼다 — 스키마는 JSON 의 타입(문자열 · 숫자)으로 본다.
func toInstance(t *testing.T, raw []byte) any {
	t.Helper()
	var v any
	require.NoError(t, yaml.Unmarshal(raw, &v))
	js, err := json.Marshal(v)
	require.NoError(t, err)
	inst, err := jsonschema.UnmarshalJSON(bytes.NewReader(js))
	require.NoError(t, err)
	return inst
}
