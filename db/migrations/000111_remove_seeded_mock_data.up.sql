-- 시드가 화면을 채우려고 넣은 목업 행을 걷어낸다.
--
-- 000017 · 000021 · 000028 · 000058 이 넣은 시험 사용자, 가짜 알림 채널, 알림 규칙,
-- 감사 로그가 고객 설치본에도 그대로 들어가 있었다. 000044 가 목업 스택 · 파이프라인 ·
-- 클러스터는 지웠지만 이것들은 빠졌다. 알림 채널은 지금 실제 알림 채널 테이블이라
-- (000096) 고객 화면의 채널 목록에 가짜 Slack 웹훅과 kim@nullus.io 로 보내는 메일이 떠
-- 있었고, 감사 로그에는 일어난 적 없는 "production-stack 배포" 가 남아 있었다.
--
-- 남기는 것: 기본 조직(코드가 폴백 조직으로 쓴다 — internal/shared/domain/org.go)과
-- admin@nullus.io(기본 조직의 default_admin_id).
--
-- 시드 id 로만 고르고, 운영자가 실제로 쓴 흔적이 있으면 남긴다.
--   사용자     비밀번호를 걸었거나(password_hash) 시드 뒤에 고친 적이 있다(updated_at <> created_at)
--   알림 채널  한 번이라도 발송에 성공했다(notification_history.status = 'sent')
--   알림 규칙  값이 시드와 다르거나 울린 적이 있다(alerts)
--   감사 로그  시드가 넣은 6줄과 값이 모두 같은 행만
--
-- 사용자를 지워도 로그인은 그대로다. OIDC 는 토큰의 역할 · 조직 클레임으로 들어오고 users 행을
-- 찾지 않는다. users 를 읽는 곳은 사용자 관리 화면과 ID/PW 로그인뿐이고, 시드 사용자에는
-- 비밀번호가 없다.

-- 1) 시험 사용자. org_members 는 ON DELETE CASCADE 로 함께 지워진다.
DELETE FROM users u
USING (VALUES
  ('22222222-2222-2222-2222-222222222222'::uuid, 'kim@nullus.io'),
  ('23333333-3333-3333-3333-333333333333'::uuid, 'park@nullus.io'),
  ('24444444-4444-4444-4444-444444444444'::uuid, 'devops@nullus.io'),
  ('25555555-5555-5555-5555-555555555555'::uuid, 'dev@nullus.io'),
  ('a1000000-0000-0000-0000-000000000001'::uuid, 'admin@nullus.dev'),
  ('a2000000-0000-0000-0000-000000000002'::uuid, 'devops@nullus.dev'),
  ('a3000000-0000-0000-0000-000000000003'::uuid, 'developer@nullus.dev')
) AS seed (id, email)
WHERE u.id = seed.id
  AND u.email = seed.email
  AND u.password_hash IS NULL
  AND u.updated_at = u.created_at
  AND NOT EXISTS (SELECT 1 FROM organizations o WHERE o.default_admin_id = u.id);

-- 2) 가짜 알림 채널(000021). 발송 이력의 channel_id 는 ON DELETE SET NULL 이라 이력은 남는다.
DELETE FROM notification_configs c
WHERE c.id IN ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')
  AND NOT EXISTS (
    SELECT 1 FROM notification_history h
    WHERE h.channel_id = c.id AND h.status = 'sent'
  );

-- 3) 알림 규칙(000021). 000032 가 warning · critical 임계값을 threshold 로 채웠다.
DELETE FROM alert_rules r
USING (VALUES
  ('ar-1', 'Build Failure Rate',      'build_failure_rate > threshold', 10::double precision,  'slack', true),
  ('ar-2', 'Deploy Rollback Count',   'rollback_count > threshold',     2::double precision,   'email', true),
  ('ar-3', 'Pipeline Duration Alert', 'pipeline_duration > threshold',  300::double precision, 'slack', true),
  ('ar-4', 'High CPU Usage',          'cpu_usage > threshold',          85::double precision,  'slack', true),
  ('ar-5', 'Storage Warning',         'storage_usage > threshold',      80::double precision,  'email', false)
) AS seed (id, name, condition, threshold, channel, enabled)
WHERE r.id = seed.id
  AND r.name = seed.name
  AND r.condition = seed.condition
  AND r.threshold = seed.threshold
  AND r.warning_threshold = seed.threshold
  AND r.critical_threshold = seed.threshold
  AND r.channel::text = seed.channel
  AND r.enabled = seed.enabled
  AND NOT EXISTS (SELECT 1 FROM alerts a WHERE a.rule_id = r.id);

-- 4) 가짜 감사 로그(000021). id 가 gen_random_uuid() 라 값으로 찾는다.
DELETE FROM audit_logs a
USING (VALUES
  ('admin@nullus.io', 'create',   'organization', '11111111-1111-1111-1111-111111111111', '2026-01-10T08:00:00Z'::timestamptz),
  ('admin@nullus.io', 'register', 'cluster',      'kind-nullus-platform',                 '2026-01-10T08:30:00Z'::timestamptz),
  ('admin@nullus.io', 'deploy',   'stack',        'production-stack',                     '2026-01-10T09:00:00Z'::timestamptz),
  ('kim@nullus.io',   'deploy',   'pipeline',     'frontend-web',                         '2026-03-20T14:22:00Z'::timestamptz),
  ('park@nullus.io',  'deploy',   'pipeline',     'frontend-web',                         '2026-03-19T10:00:00Z'::timestamptz),
  ('kim@nullus.io',   'upgrade',  'stack',        'production-stack',                     '2026-02-05T11:30:00Z'::timestamptz)
) AS seed (user_id, action, resource_type, resource_id, created_at)
WHERE a.user_id = seed.user_id
  AND a.action = seed.action
  AND a.resource_type = seed.resource_type
  AND a.resource_id = seed.resource_id
  AND a.created_at = seed.created_at;
