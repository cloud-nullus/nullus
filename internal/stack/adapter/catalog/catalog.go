// Package catalog 는 저장소의 버전 카탈로그(catalog/)를 읽는다(nullus-plan#118).
//
// 카탈로그는 기여자가 PR 로 고치는 원본이다. 여기서는 형식만 엄격하게 본다 — 모르는 필드 ·
// 중복 키 · 파일 이름과 다른 id · 둘째 문서는 오류다. 값의 규칙(상태 · 등급 · 아키텍처)은
// 관리 API 와 같은 검사(usecase)가 맡고, 저장소의 JSON 스키마가 같은 규칙을 편집기와 CI 에 준다.
package catalog

import (
	"bytes"
	"errors"
	"fmt"
	"io"
	"io/fs"
	"path"
	"sort"
	"strings"

	"gopkg.in/yaml.v3"

	catalogfs "github.com/cloud-nullus/draft/catalog"
	"github.com/cloud-nullus/draft/internal/stack/domain"
)

const (
	compatibilityDir = "compatibility"
	versionsFile     = "versions.yaml"
)

// Catalog 는 카탈로그 파일 묶음을 읽는다. port.CompatibilityCatalog 를 구현한다.
type Catalog struct {
	fsys fs.FS
}

// New 는 fsys 의 카탈로그를 읽는다. fsys 의 뿌리에 versions.yaml 과 compatibility/ 가 있다.
func New(fsys fs.FS) *Catalog {
	return &Catalog{fsys: fsys}
}

// Default 는 바이너리에 내장한 카탈로그다.
func Default() *Catalog {
	return New(catalogfs.FS)
}

// Baseline 은 versions.yaml 의 도구 하나 — Nullus 가 설치하는 차트 · 앱 버전이다.
type Baseline struct {
	Key          string
	GoConst      string
	ChartVersion string
	AppVersion   string
	MatrixNames  []string
}

type matrixDoc struct {
	ID         string             `yaml:"id"`
	Name       string             `yaml:"name"`
	Status     string             `yaml:"status"`
	Kubernetes kubernetesDoc      `yaml:"kubernetes"`
	Tools      map[string]toolDoc `yaml:"tools"`
}

type kubernetesDoc struct {
	Min         string `yaml:"min"`
	Max         string `yaml:"max"`
	Recommended string `yaml:"recommended"`
}

type toolDoc struct {
	Name          string   `yaml:"name"`
	ChartVersion  string   `yaml:"chart_version"`
	AppVersion    string   `yaml:"app_version"`
	MinK8sVersion string   `yaml:"min_k8s_version"`
	ArchSupport   []string `yaml:"arch_support"`
	Tier          string   `yaml:"tier"`
}

type versionsDoc struct {
	Tools map[string]baselineDoc `yaml:"tools"`
}

type baselineDoc struct {
	GoConst      string   `yaml:"go_const"`
	ChartVersion string   `yaml:"chart_version"`
	AppVersion   string   `yaml:"app_version"`
	MatrixNames  []string `yaml:"matrix_names"`
}

// Matrices 는 compatibility/*.yaml 의 매트릭스를 id 순서로 돌려준다.
//
// 파일이 하나도 없으면 오류다. 내장이 깨진 카탈로그를 그대로 동기화하면 모든 카탈로그
// 매트릭스가 지워진다.
func (c *Catalog) Matrices() ([]*domain.CompatibilityMatrix, error) {
	files, err := fs.Glob(c.fsys, compatibilityDir+"/*.yaml")
	if err != nil {
		return nil, fmt.Errorf("카탈로그 매트릭스 목록: %w", err)
	}
	if len(files) == 0 {
		return nil, errors.New("카탈로그에 매트릭스가 없다(compatibility/*.yaml)")
	}
	sort.Strings(files)

	out := make([]*domain.CompatibilityMatrix, 0, len(files))
	for _, file := range files {
		var doc matrixDoc
		if err := c.decode(file, &doc); err != nil {
			return nil, err
		}
		stem := strings.TrimSuffix(path.Base(file), ".yaml")
		if doc.ID != stem {
			return nil, fmt.Errorf("%s: id %q 가 파일 이름(%s)과 다르다", file, doc.ID, stem)
		}
		out = append(out, doc.toDomain())
	}
	return out, nil
}

// Versions 는 versions.yaml 의 설치 기준선을 키 순서로 돌려준다.
func (c *Catalog) Versions() ([]Baseline, error) {
	var doc versionsDoc
	if err := c.decode(versionsFile, &doc); err != nil {
		return nil, err
	}
	out := make([]Baseline, 0, len(doc.Tools))
	for key, b := range doc.Tools {
		out = append(out, Baseline{
			Key:          key,
			GoConst:      b.GoConst,
			ChartVersion: b.ChartVersion,
			AppVersion:   b.AppVersion,
			MatrixNames:  append([]string(nil), b.MatrixNames...),
		})
	}
	sort.Slice(out, func(i, j int) bool { return out[i].Key < out[j].Key })
	return out, nil
}

// decode 는 파일 하나를 엄격하게 읽는다. 모르는 필드와 둘째 문서를 오류로 본다 —
// 오타 난 필드를 조용히 버리면 기여자는 값을 고쳤다고 믿는데 아무것도 바뀌지 않는다.
// 중복 키는 yaml.v3 가 오류로 낸다.
func (c *Catalog) decode(name string, v any) error {
	raw, err := fs.ReadFile(c.fsys, name)
	if err != nil {
		return fmt.Errorf("%s: %w", name, err)
	}
	dec := yaml.NewDecoder(bytes.NewReader(raw))
	dec.KnownFields(true)
	if err := dec.Decode(v); err != nil {
		return fmt.Errorf("%s: %w", name, err)
	}
	var extra any
	if err := dec.Decode(&extra); !errors.Is(err, io.EOF) {
		return fmt.Errorf("%s: 파일 하나에 문서 하나만 둔다", name)
	}
	return nil
}

func (d matrixDoc) toDomain() *domain.CompatibilityMatrix {
	m := &domain.CompatibilityMatrix{
		ID:     d.ID,
		Name:   d.Name,
		Status: d.Status,
		Kubernetes: domain.KubernetesCompat{
			Min:         d.Kubernetes.Min,
			Max:         d.Kubernetes.Max,
			Recommended: d.Kubernetes.Recommended,
		},
		Tools:  make(map[string]domain.ToolVersion, len(d.Tools)),
		Source: domain.MatrixSourceCatalog,
	}
	for category, t := range d.Tools {
		m.Tools[category] = domain.ToolVersion{
			Name:          t.Name,
			HelmVersion:   t.ChartVersion,
			AppVersion:    t.AppVersion,
			MinK8sVersion: t.MinK8sVersion,
			ArchSupport:   append([]string(nil), t.ArchSupport...),
			Tier:          t.Tier,
		}
	}
	return m
}
