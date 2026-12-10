//go:build integration

package repository

import (
	"context"
	"testing"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

// 000111 — 시드가 화면을 채우려고 넣은 목업 행(시험 사용자 · 가짜 알림 채널 · 알림 규칙 ·
// 감사 로그)이 새 설치본에도 그대로 들어가던 것을 걷어낸다. 운영자가 실제로 쓴 흔적이 있는
// 행은 남긴다.

const mockSeedOrgID = "11111111-1111-1111-1111-111111111111"

var (
	seededTestUsers = []string{
		"kim@nullus.io", "park@nullus.io", "devops@nullus.io", "dev@nullus.io",
		"admin@nullus.dev", "devops@nullus.dev", "developer@nullus.dev",
	}
	seededAlertRules = []string{"ar-1", "ar-2", "ar-3", "ar-4", "ar-5"}
)

const (
	seededSlackChannel = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa"
	seededEmailChannel = "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb"
)

func TestMigration000111_새_설치본에는_목업_행이_남지_않는다(t *testing.T) {
	pool, cleanup := startPostgres(t)
	t.Cleanup(cleanup)
	ctx := context.Background()
	require.NoError(t, applyMigrationRange(ctx, pool, "", ""))

	assert.Empty(t, queryTexts(t, pool, `SELECT email FROM users WHERE email = ANY($1)`, seededTestUsers),
		"시험 사용자가 남으면 안 된다")
	assert.Empty(t, queryTexts(t, pool, `SELECT id::text FROM notification_configs WHERE id::text = ANY($1)`,
		[]string{seededSlackChannel, seededEmailChannel}), "가짜 알림 채널이 남으면 안 된다")
	assert.Empty(t, queryTexts(t, pool, `SELECT id FROM alert_rules WHERE id = ANY($1)`, seededAlertRules),
		"시드 알림 규칙이 남으면 안 된다")
	assert.Empty(t, queryTexts(t, pool, `SELECT user_id FROM audit_logs`), "가짜 감사 로그가 남으면 안 된다")

	// 기본 조직과 관리자는 남는다 — 코드가 폴백 조직으로 쓰고, 관리자는 그 조직의 default_admin_id 다.
	assert.Equal(t, []string{"admin@nullus.io"}, queryTexts(t, pool, `SELECT email FROM users ORDER BY email`))
	assert.Equal(t, []string{"admin@nullus.io"}, queryTexts(t, pool,
		`SELECT u.email FROM org_members m JOIN users u ON u.id = m.user_id WHERE m.org_id::text = $1`, mockSeedOrgID))
	assert.Equal(t, []string{"admin@nullus.io"}, queryTexts(t, pool,
		`SELECT u.email FROM organizations o JOIN users u ON u.id = o.default_admin_id WHERE o.id::text = $1`, mockSeedOrgID))
}

func TestMigration000111_운영자가_쓴_시드_행은_남긴다(t *testing.T) {
	pool, cleanup := startPostgres(t)
	t.Cleanup(cleanup)
	ctx := context.Background()
	require.NoError(t, applyMigrationRange(ctx, pool, "", "000111_"))

	exec := func(q string, args ...any) {
		t.Helper()
		_, err := pool.Exec(ctx, q, args...)
		require.NoError(t, err, q)
	}
	// kim@ 에는 운영자가 비밀번호를 걸었다(ID/PW 로그인).
	exec(`UPDATE users SET password_hash = '$2a$10$abcdefghijklmnopqrstuv' WHERE email = 'kim@nullus.io'`)
	// dev@nullus.io 는 사용자 관리 화면에서 고쳤다 — 저장소의 Update 가 updated_at 을 옮긴다.
	exec(`UPDATE users SET name = 'Dev Team', updated_at = created_at + interval '1 day' WHERE email = 'dev@nullus.io'`)
	// ar-1 은 임계값을 고쳐 쓴다.
	exec(`UPDATE alert_rules SET threshold = 20, warning_threshold = 15, critical_threshold = 20 WHERE id = 'ar-1'`)
	// ar-2 는 값은 그대로지만 실제로 울린 적이 있다.
	exec(`INSERT INTO alerts (id, rule_id, severity, message) VALUES ('al-real', 'ar-2', 'warning', 'rollback x3')`)
	// 시드 Slack 채널에 운영자가 진짜 웹훅을 넣어 발송에 성공했다.
	exec(`INSERT INTO notification_history (org_id, channel_id, channel, event, status)
		VALUES ($1, $2::uuid, 'slack', 'backup_failed', 'sent')`, mockSeedOrgID, seededSlackChannel)
	// 시드 이메일 채널은 보내 봤지만 실패만 했다 — 가짜 설정이라 성공할 수 없다.
	exec(`INSERT INTO notification_history (org_id, channel_id, channel, event, status)
		VALUES ($1, $2::uuid, 'email', 'backup_failed', 'failed')`, mockSeedOrgID, seededEmailChannel)
	// 실제 감사 로그.
	exec(`INSERT INTO audit_logs (user_id, action, resource_type, resource_id) VALUES ('admin@nullus.io', 'create', 'stack', 'stk_real')`)

	require.NoError(t, applyMigrationRange(ctx, pool, "000111_", ""))

	assert.ElementsMatch(t, []string{"admin@nullus.io", "dev@nullus.io", "kim@nullus.io"},
		queryTexts(t, pool, `SELECT email FROM users`), "쓴 흔적이 있는 시험 사용자만 남는다")
	assert.ElementsMatch(t, []string{"ar-1", "ar-2"}, queryTexts(t, pool, `SELECT id FROM alert_rules`),
		"값을 고쳤거나 울린 적이 있는 규칙만 남는다")
	assert.Equal(t, []string{"al-real"}, queryTexts(t, pool, `SELECT id FROM alerts`))
	assert.Equal(t, []string{seededSlackChannel}, queryTexts(t, pool, `SELECT id::text FROM notification_configs`),
		"발송에 성공한 적이 있는 채널만 남는다")
	assert.Equal(t, []string{"stk_real"}, queryTexts(t, pool, `SELECT resource_id FROM audit_logs`),
		"시드가 넣은 감사 로그만 지운다")
}

func queryTexts(t *testing.T, pool *pgxpool.Pool, q string, args ...any) []string {
	t.Helper()
	rows, err := pool.Query(context.Background(), q, args...)
	require.NoError(t, err, q)
	defer rows.Close()
	out := []string{}
	for rows.Next() {
		var s string
		require.NoError(t, rows.Scan(&s))
		out = append(out, s)
	}
	require.NoError(t, rows.Err())
	return out
}
