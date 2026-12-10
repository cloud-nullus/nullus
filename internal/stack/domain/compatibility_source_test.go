package domain

import "testing"

// 카탈로그에서 온 매트릭스는 관리 API 로 고치지 않는다 — 기동할 때마다 카탈로그와 같게
// 맞춰지므로, 고쳐도 다음 기동에 되돌아가고 그 사실이 업스트림에도 남지 않는다.
func TestCompatibilityMatrix_ReadOnly(t *testing.T) {
	cases := []struct {
		source string
		want   bool
	}{
		{MatrixSourceCatalog, true},
		{MatrixSourceLocal, false},
		// 출처를 모르는 값(예: 출처 컬럼 이전의 행)은 관리자 것으로 본다 — 막지 않는다.
		{"", false},
	}
	for _, tc := range cases {
		m := &CompatibilityMatrix{ID: "m", Source: tc.source}
		if got := m.ReadOnly(); got != tc.want {
			t.Errorf("Source=%q: ReadOnly()=%v, want %v", tc.source, got, tc.want)
		}
	}
}
