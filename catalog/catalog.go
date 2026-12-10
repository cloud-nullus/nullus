// Package catalog 는 Nullus 가 설치하는 버전과 검증한 도구 조합의 원본이다(nullus-plan#118).
//
// 기여자가 PR 하나로 고칠 수 있도록 YAML 로 두고, 바이너리에 그대로 넣는다 — 에어갭
// 설치도 같은 카탈로그를 읽는다. 읽고 검사하는 코드는 internal/stack/adapter/catalog 다.
package catalog

import "embed"

// FS 는 카탈로그 파일 전부다. 경로는 이 디렉터리 기준이다(versions.yaml, compatibility/*.yaml).
//
//go:embed versions.yaml compatibility/*.yaml schema/*.json
var FS embed.FS
