// airgap/scripts/30-provision-sso.sh 가 에어갭 Keycloak 에 첫 관리자를 어떤 비밀번호로
// 만드는지 본다.
//
// 이 스크립트는 DEPRECATED 표시가 붙어 있지만 에어갭 번들에 실려 나간다. 예전에는
// admin@nullus.io 를 README 에 공개된 nullus123! 로, 첫 로그인 때 바꾸라는 요구도
// 없이 만들었다 — 바꿀 환경변수조차 없었다(cloud-nullus/nullus-plan#121).
// setup-keycloak.sh 와 같은 규칙을 따르는지, 같은 가짜 Keycloak(setup_keycloak_test.go)
// 으로 확인한다.
//
// 스크립트 전체는 kubectl · helm 으로 클러스터를 고치므로 돌리지 않는다. 스크립트를
// source 해 함수만 불러오고(직접 실행할 때만 main 이 돈다), port-forward 는 건너뛴 채
// provision_users 하나만 가짜 Keycloak 을 상대로 돌린다.
package scripts_test

import (
	"net/http/httptest"
	"net/url"
	"os"
	"os/exec"
	"path/filepath"
	"reflect"
	"strings"
	"testing"
)

// runAirgapProvisionUsers 는 30-provision-sso.sh 의 provision_users 를 가짜 Keycloak
// 을 상대로 돌리고 출력을 돌려준다.
func runAirgapProvisionUsers(t *testing.T, kc *fakeKeycloak, extraEnv ...string) string {
	t.Helper()
	for _, bin := range []string{"bash", "python3", "curl"} {
		if _, err := exec.LookPath(bin); err != nil {
			t.Skipf("%s 가 PATH 에 없다 — 30-provision-sso.sh 실행 검증을 건너뛴다", bin)
		}
	}
	srv := httptest.NewServer(kc)
	t.Cleanup(srv.Close)
	u, err := url.Parse(srv.URL)
	if err != nil {
		t.Fatalf("가짜 Keycloak 주소: %v", err)
	}

	// 스크립트는 맨 위에서 kubectl · helm 이 있는지부터 본다. 아무것도 하지 않는
	// 가짜를 PATH 앞에 둔다 — provision_users 는 둘 다 부르지 않는다.
	stubs := t.TempDir()
	for _, name := range []string{"kubectl", "helm"} {
		if err := os.WriteFile(filepath.Join(stubs, name), []byte("#!/bin/sh\nexit 0\n"), 0o755); err != nil {
			t.Fatalf("%s 가짜 만들기: %v", name, err)
		}
	}

	script, err := filepath.Abs(filepath.Join("..", "airgap", "scripts", "30-provision-sso.sh"))
	if err != nil {
		t.Fatalf("스크립트 경로: %v", err)
	}
	harness := `source "$1"; start_pf() { :; }; provision_users`
	cmd := exec.Command("bash", "-c", harness, "provision-users-harness", script)
	// 개발자 셸의 KEYCLOAK_* 가 섞이면 결과가 달라진다. 필요한 것만 넘긴다.
	cmd.Env = append([]string{
		"PATH=" + stubs + string(os.PathListSeparator) + os.Getenv("PATH"),
		"HOME=" + t.TempDir(),
		"KC_PORT_FWD=" + u.Port(),
	}, extraEnv...)
	out, err := cmd.CombinedOutput()
	if err != nil {
		t.Fatalf("provision_users 실패: %v\n%s", err, out)
	}
	return string(out)
}

func TestAirgapProvisionSSO_Default_CreatesAdminWithOneTimePassword(t *testing.T) {
	for name, env := range map[string][]string{
		"unset": nil,
		"false": {"KEYCLOAK_TEST_USERS=false"},
	} {
		t.Run(name, func(t *testing.T) {
			kc := newFakeKeycloak(nil)
			out := runAirgapProvisionUsers(t, kc, env...)

			if got, want := kc.createdUsernames(), []string{"admin@nullus.io"}; !reflect.DeepEqual(got, want) {
				t.Fatalf("만든 계정 = %v, 기대 %v", got, want)
			}
			cred := passwordOf(t, kc.created[0])
			if !cred.Temporary {
				t.Error("첫 관리자 비밀번호는 temporary 여야 한다 — 첫 로그인 때 바꾸게 한다")
			}
			if cred.Value == publishedTestPassword {
				t.Errorf("첫 관리자 비밀번호가 공개된 %q 다", publishedTestPassword)
			}
			if len(cred.Value) < 16 {
				t.Errorf("무작위 비밀번호가 너무 짧다: %d자", len(cred.Value))
			}
			if n := strings.Count(out, cred.Value); n != 1 {
				t.Errorf("무작위로 만든 비밀번호는 정확히 한 번 보여 줘야 한다 (%d번)\n%s", n, out)
			}
			if !strings.Contains(out, oneTimePasswordNotice) {
				t.Errorf("다시 볼 수 없다는 안내가 없다\n%s", out)
			}
			if got := kc.rolesOf("admin@nullus.io"); !reflect.DeepEqual(got, []string{"admin"}) {
				t.Errorf("admin@nullus.io 의 롤 = %v, 기대 [admin]", got)
			}
		})
	}
}

func TestAirgapProvisionSSO_Default_PasswordDiffersPerInstall(t *testing.T) {
	first := newFakeKeycloak(nil)
	runAirgapProvisionUsers(t, first)
	second := newFakeKeycloak(nil)
	runAirgapProvisionUsers(t, second)

	a, b := passwordOf(t, first.created[0]).Value, passwordOf(t, second.created[0]).Value
	if a == b {
		t.Fatalf("두 설치의 첫 관리자 비밀번호가 같다: %q", a)
	}
}

func TestAirgapProvisionSSO_Default_UsesSuppliedPasswordWithoutPrinting(t *testing.T) {
	// 따옴표 · 역슬래시 · $ · 백틱이 들어 있어도 JSON 이 깨지거나 셸이 해석하면 안 된다.
	supplied := `p"a\ss$wo` + "`" + `rd 'x!`
	kc := newFakeKeycloak(nil)
	out := runAirgapProvisionUsers(t, kc, "KEYCLOAK_INITIAL_ADMIN_PASSWORD="+supplied)

	if got, want := kc.createdUsernames(), []string{"admin@nullus.io"}; !reflect.DeepEqual(got, want) {
		t.Fatalf("만든 계정 = %v, 기대 %v", got, want)
	}
	cred := passwordOf(t, kc.created[0])
	if cred.Value != supplied {
		t.Errorf("비밀번호 = %q, 기대 %q (운영자가 준 값 그대로)", cred.Value, supplied)
	}
	if !cred.Temporary {
		t.Error("운영자가 준 비밀번호도 첫 로그인 때 바꾸게 한다")
	}
	if strings.Contains(out, supplied) || strings.Contains(out, oneTimePasswordNotice) {
		t.Errorf("운영자가 준 비밀번호는 출력하지 않는다\n%s", out)
	}
}

func TestAirgapProvisionSSO_Default_LeavesExistingAdminAlone(t *testing.T) {
	// 예전 스크립트로 이미 만든 설치. 다시 돌려도 비밀번호를 건드리지 않고 알려만 준다.
	kc := newFakeKeycloak(map[string][]string{"admin@nullus.io": {"admin"}})
	out := runAirgapProvisionUsers(t, kc)

	if got := kc.createdUsernames(); len(got) != 0 {
		t.Errorf("이미 있는 계정을 다시 만들었다: %v", got)
	}
	for _, p := range kc.updated {
		if _, ok := p["credentials"]; ok {
			t.Errorf("이미 있는 계정의 비밀번호를 바꿨다: %v", p)
		}
	}
	if strings.Contains(out, oneTimePasswordNotice) {
		t.Errorf("만들지 않은 비밀번호를 보여 줬다\n%s", out)
	}
	if !strings.Contains(out, publishedTestPassword) || !strings.Contains(out, "직접 바꾸") {
		t.Errorf("예전 공개 비밀번호일 수 있으니 직접 바꾸라는 안내가 없다\n%s", out)
	}
}

func TestAirgapProvisionSSO_TestUsers_UsesPublishedPassword(t *testing.T) {
	// 리허설(kind-nullus-airgap)에서만 켠다. 개발자 계정(dev@)은 #386 이 걷어냈다.
	for _, v := range []string{"true", "1"} {
		t.Run(v, func(t *testing.T) {
			kc := newFakeKeycloak(nil)
			out := runAirgapProvisionUsers(t, kc, "KEYCLOAK_TEST_USERS="+v)

			if got, want := kc.createdUsernames(), []string{"admin@nullus.io"}; !reflect.DeepEqual(got, want) {
				t.Fatalf("만든 계정 = %v, 기대 %v", got, want)
			}
			cred := passwordOf(t, kc.created[0])
			if cred.Value != publishedTestPassword || cred.Temporary {
				t.Errorf("시험 모드 비밀번호 = %+v, 기대 %q · temporary false", cred, publishedTestPassword)
			}
			if strings.Contains(out, oneTimePasswordNotice) {
				t.Errorf("시험 모드에서 일회용 비밀번호 안내가 나왔다\n%s", out)
			}
		})
	}
}
