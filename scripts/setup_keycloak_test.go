// scripts/setup-keycloak.sh 가 realm 에 어떤 계정을 어떤 비밀번호로 만드는지 본다.
//
// 이 스크립트는 로컬 개발 전용이 아니다 — zadara 배포(deploy/csp/zadara/
// setup-keycloak-realm.sh)가 그대로 부르고, 에어갭 설치 안내도 realm 생성을 이
// 스크립트로 보낸다. 그런데 예전에는 어디서 돌리든 admin@·devops@·dev@ 세 계정을
// README 에 공개된 nullus123! 로, 첫 로그인 때 바꾸라는 요구도 없이 만들었다.
// 비밀번호를 바꾸지 않은 설치에는 누구나 관리자로 들어갈 수 있었다
// (cloud-nullus/nullus-plan#121).
//
// 실제 Keycloak 대신 관리 API 를 흉내 내는 서버를 띄우고, 스크립트가 보낸 사용자
// 생성·갱신 요청 본문을 그대로 받아 본다.
package scripts_test

import (
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"os/exec"
	"path/filepath"
	"reflect"
	"strings"
	"sync"
	"testing"
)

const (
	realmUsersPath = "/admin/realms/nullus/users"
	// 시드 마이그레이션이 만드는 조직 (internal/shared/domain.SeededDefaultOrgID).
	seededOrgID = "11111111-1111-1111-1111-111111111111"
	// 로컬 개발 시험 계정의 비밀번호. README 에 공개돼 있다.
	publishedTestPassword = "nullus123!"
	// 무작위로 만든 첫 관리자 비밀번호를 보여 줄 때만 찍히는 문구.
	oneTimePasswordNotice = "다시 표시되지 않습니다"
)

type fakeUser struct {
	id    string
	roles []string
}

// fakeKeycloak 은 setup-keycloak.sh 가 부르는 관리 API 만 흉내 낸다.
// 사용자 외의 자원(realm·클라이언트·매퍼·롤)은 늘 있는 것으로 답한다.
type fakeKeycloak struct {
	mu      sync.Mutex
	users   map[string]*fakeUser // username → 사용자
	created []map[string]any     // POST /users 본문
	updated []map[string]any     // PUT /users/{id} 본문
	deleted []string             // DELETE 요청 경로
	nextID  int
}

func newFakeKeycloak(existing map[string][]string) *fakeKeycloak {
	kc := &fakeKeycloak{users: map[string]*fakeUser{}}
	for username, roles := range existing {
		kc.addUser(username, roles)
	}
	return kc
}

func (kc *fakeKeycloak) addUser(username string, roles []string) *fakeUser {
	kc.nextID++
	u := &fakeUser{id: fmt.Sprintf("user-%d", kc.nextID), roles: roles}
	kc.users[username] = u
	return u
}

func (kc *fakeKeycloak) userByID(id string) (string, *fakeUser) {
	for name, u := range kc.users {
		if u.id == id {
			return name, u
		}
	}
	return "", nil
}

func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(v)
}

func (kc *fakeKeycloak) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	kc.mu.Lock()
	defer kc.mu.Unlock()

	body, _ := io.ReadAll(r.Body)
	path := r.URL.Path

	switch {
	case r.Method == http.MethodPost && path == "/realms/master/protocol/openid-connect/token":
		writeJSON(w, http.StatusOK, map[string]string{"access_token": "fake-admin-token"})

	case r.Method == http.MethodDelete:
		kc.deleted = append(kc.deleted, path)
		w.WriteHeader(http.StatusNoContent)

	case r.Method == http.MethodGet && path == realmUsersPath:
		var found []map[string]string
		if u, ok := kc.users[r.URL.Query().Get("username")]; ok {
			found = append(found, map[string]string{"id": u.id})
		}
		writeJSON(w, http.StatusOK, append([]map[string]string{}, found...))

	case r.Method == http.MethodPost && path == realmUsersPath:
		var payload map[string]any
		if err := json.Unmarshal(body, &payload); err != nil {
			// 스크립트가 JSON 을 깨뜨려 보냈다. Keycloak 도 400 으로 거부한다.
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid json: " + string(body)})
			return
		}
		kc.created = append(kc.created, payload)
		username, _ := payload["username"].(string)
		if _, dup := kc.users[username]; dup {
			writeJSON(w, http.StatusConflict, map[string]string{"errorMessage": "User exists"})
			return
		}
		kc.addUser(username, nil)
		w.WriteHeader(http.StatusCreated)

	case strings.HasPrefix(path, realmUsersPath+"/") && strings.HasSuffix(path, "/role-mappings/realm"):
		id := strings.TrimSuffix(strings.TrimPrefix(path, realmUsersPath+"/"), "/role-mappings/realm")
		_, u := kc.userByID(id)
		if u == nil {
			writeJSON(w, http.StatusNotFound, map[string]string{"error": "User not found"})
			return
		}
		if r.Method == http.MethodGet {
			roles := []map[string]string{}
			for _, name := range u.roles {
				roles = append(roles, map[string]string{"name": name})
			}
			writeJSON(w, http.StatusOK, roles)
			return
		}
		var roles []map[string]any
		if err := json.Unmarshal(body, &roles); err != nil {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid json"})
			return
		}
		for _, role := range roles {
			name, _ := role["name"].(string)
			u.roles = append(u.roles, name)
		}
		w.WriteHeader(http.StatusNoContent)

	case r.Method == http.MethodPut && strings.HasPrefix(path, realmUsersPath+"/") && path != realmUsersPath+"/profile":
		var payload map[string]any
		if err := json.Unmarshal(body, &payload); err != nil {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid json"})
			return
		}
		kc.updated = append(kc.updated, payload)
		w.WriteHeader(http.StatusNoContent)

	case r.Method == http.MethodGet && path == realmUsersPath+"/profile":
		writeJSON(w, http.StatusOK, map[string]any{"attributes": []any{}})

	case r.Method == http.MethodGet && path == "/admin/realms/nullus/clients":
		writeJSON(w, http.StatusOK, []map[string]string{{"id": "client-" + r.URL.Query().Get("clientId")}})

	case r.Method == http.MethodGet && strings.HasSuffix(path, "/protocol-mappers/models"):
		writeJSON(w, http.StatusOK, []any{})

	case r.Method == http.MethodGet && strings.HasPrefix(path, "/admin/realms/nullus/roles/"):
		name := strings.TrimPrefix(path, "/admin/realms/nullus/roles/")
		writeJSON(w, http.StatusOK, map[string]string{"id": "role-" + name, "name": name})

	case r.Method == http.MethodGet:
		// realm 자체 등 — 이미 있는 것으로 답한다.
		writeJSON(w, http.StatusOK, map[string]any{})

	case r.Method == http.MethodPost:
		w.WriteHeader(http.StatusCreated)

	default:
		w.WriteHeader(http.StatusNoContent)
	}
}

func (kc *fakeKeycloak) createdUsernames() []string {
	kc.mu.Lock()
	defer kc.mu.Unlock()
	names := []string{}
	for _, p := range kc.created {
		name, _ := p["username"].(string)
		names = append(names, name)
	}
	return names
}

func (kc *fakeKeycloak) rolesOf(username string) []string {
	kc.mu.Lock()
	defer kc.mu.Unlock()
	if u, ok := kc.users[username]; ok {
		return u.roles
	}
	return nil
}

type credential struct {
	Type      string `json:"type"`
	Value     string `json:"value"`
	Temporary bool   `json:"temporary"`
}

// passwordOf 는 사용자 생성 본문에 실린 비밀번호 자격 증명 하나를 꺼낸다.
func passwordOf(t *testing.T, payload map[string]any) credential {
	t.Helper()
	raw, err := json.Marshal(payload["credentials"])
	if err != nil {
		t.Fatalf("credentials 직렬화: %v", err)
	}
	var creds []credential
	if err := json.Unmarshal(raw, &creds); err != nil {
		t.Fatalf("credentials 모양이 다르다: %s (%v)", raw, err)
	}
	if len(creds) != 1 || creds[0].Type != "password" {
		t.Fatalf("비밀번호 자격 증명이 정확히 하나여야 한다: %s", raw)
	}
	return creds[0]
}

// runSetupKeycloak 은 가짜 Keycloak 을 상대로 스크립트를 끝까지 돌리고 출력을 돌려준다.
func runSetupKeycloak(t *testing.T, kc *fakeKeycloak, extraEnv ...string) string {
	t.Helper()
	for _, bin := range []string{"bash", "python3", "curl"} {
		if _, err := exec.LookPath(bin); err != nil {
			t.Skipf("%s 가 PATH 에 없다 — setup-keycloak.sh 실행 검증을 건너뛴다", bin)
		}
	}
	srv := httptest.NewServer(kc)
	t.Cleanup(srv.Close)

	script, err := filepath.Abs("setup-keycloak.sh")
	if err != nil {
		t.Fatalf("스크립트 경로: %v", err)
	}
	cmd := exec.Command("bash", script)
	// 개발자 셸의 KEYCLOAK_* · 프록시 설정이 섞이면 결과가 달라진다. 필요한 것만 넘긴다.
	cmd.Env = append([]string{
		"PATH=" + os.Getenv("PATH"),
		"HOME=" + t.TempDir(),
		"KEYCLOAK_URL=" + srv.URL,
		"KEYCLOAK_CONTAINER=nullus-test-no-such-container",
	}, extraEnv...)
	out, err := cmd.CombinedOutput()
	if err != nil {
		t.Fatalf("setup-keycloak.sh 실패: %v\n%s", err, out)
	}
	return string(out)
}

func TestSetupKeycloak_Default_CreatesOnlyAdminWithOneTimePassword(t *testing.T) {
	// 배포 경로(zadara·에어갭)는 아무 값도 넘기지 않는다. 명시적으로 끈 것도 같다.
	for name, env := range map[string][]string{
		"unset": nil,
		"false": {"KEYCLOAK_TEST_USERS=false"},
	} {
		t.Run(name, func(t *testing.T) {
			kc := newFakeKeycloak(nil)
			out := runSetupKeycloak(t, kc, env...)

			if got, want := kc.createdUsernames(), []string{"admin@nullus.io"}; !reflect.DeepEqual(got, want) {
				t.Fatalf("만든 계정 = %v, 기대 %v — 배포에는 첫 관리자 하나만 만든다", got, want)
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
			attrs, _ := kc.created[0]["attributes"].(map[string]any)
			if got := attrs["org_id"]; !reflect.DeepEqual(got, []any{seededOrgID}) {
				t.Errorf("org_id 속성 = %v, 기대 [%s]", got, seededOrgID)
			}
		})
	}
}

func TestSetupKeycloak_Default_PasswordDiffersPerInstall(t *testing.T) {
	first := newFakeKeycloak(nil)
	runSetupKeycloak(t, first)
	second := newFakeKeycloak(nil)
	runSetupKeycloak(t, second)

	if a, b := passwordOf(t, first.created[0]).Value, passwordOf(t, second.created[0]).Value; a == b {
		t.Fatalf("설치 두 번이 같은 첫 관리자 비밀번호를 받았다: %q", a)
	}
}

func TestSetupKeycloak_Default_UsesSuppliedPasswordWithoutPrinting(t *testing.T) {
	// 따옴표·역슬래시·$ 가 든 값도 JSON 을 깨지 않고 그대로 실려야 한다.
	const supplied = `Op"er\ator's $pw!`
	kc := newFakeKeycloak(nil)
	out := runSetupKeycloak(t, kc, "KEYCLOAK_INITIAL_ADMIN_PASSWORD="+supplied)

	if got, want := kc.createdUsernames(), []string{"admin@nullus.io"}; !reflect.DeepEqual(got, want) {
		t.Fatalf("만든 계정 = %v, 기대 %v", got, want)
	}
	cred := passwordOf(t, kc.created[0])
	if cred.Value != supplied {
		t.Errorf("비밀번호 = %q, 기대 %q", cred.Value, supplied)
	}
	if !cred.Temporary {
		t.Error("운영자가 준 비밀번호도 temporary 여야 한다")
	}
	if strings.Contains(out, supplied) || strings.Contains(out, oneTimePasswordNotice) {
		t.Errorf("운영자가 준 비밀번호를 출력하면 안 된다\n%s", out)
	}
}

func TestSetupKeycloak_Default_LeavesExistingAccountsAlone(t *testing.T) {
	// 예전 스크립트로 realm 을 만든 설치. 세 계정이 이미 있다.
	kc := newFakeKeycloak(map[string][]string{
		"admin@nullus.io":  {"admin"},
		"devops@nullus.io": {"devops"},
		"dev@nullus.io":    {"developer"},
	})
	out := runSetupKeycloak(t, kc)

	if got := kc.createdUsernames(); len(got) != 0 {
		t.Errorf("이미 있는 계정을 다시 만들었다: %v", got)
	}
	for _, p := range kc.updated {
		if _, ok := p["credentials"]; ok {
			t.Errorf("이미 있는 계정의 비밀번호를 건드렸다: %v", p)
		}
	}
	if len(kc.deleted) != 0 {
		t.Errorf("계정을 지우면 안 된다: %v", kc.deleted)
	}
	if strings.Contains(out, oneTimePasswordNotice) {
		t.Errorf("새로 만들지 않았는데 비밀번호를 보여 준다고 했다\n%s", out)
	}
	for _, leftover := range []string{"devops@nullus.io", "dev@nullus.io"} {
		if !strings.Contains(out, leftover) {
			t.Errorf("남아 있는 시험 계정 %s 를 알려 줘야 한다\n%s", leftover, out)
		}
	}
}

func TestSetupKeycloak_TestUsers_CreatesThreeAccountsWithPublishedPassword(t *testing.T) {
	// 로컬 개발(runbook_local.sh·스모크·시연 녹화)은 지금처럼 세 계정을 nullus123! 로 쓴다.
	for _, value := range []string{"true", "1"} {
		t.Run(value, func(t *testing.T) {
			kc := newFakeKeycloak(nil)
			out := runSetupKeycloak(t, kc, "KEYCLOAK_TEST_USERS="+value)

			want := []string{"admin@nullus.io", "devops@nullus.io", "dev@nullus.io"}
			if got := kc.createdUsernames(); !reflect.DeepEqual(got, want) {
				t.Fatalf("만든 계정 = %v, 기대 %v", got, want)
			}
			for i, p := range kc.created {
				cred := passwordOf(t, p)
				if cred.Value != publishedTestPassword || cred.Temporary {
					t.Errorf("%s 자격 증명 = %+v, 기대 %q · temporary false", want[i], cred, publishedTestPassword)
				}
			}
			for username, role := range map[string]string{
				"admin@nullus.io":  "admin",
				"devops@nullus.io": "devops",
				"dev@nullus.io":    "developer",
			} {
				if got := kc.rolesOf(username); !reflect.DeepEqual(got, []string{role}) {
					t.Errorf("%s 의 롤 = %v, 기대 [%s]", username, got, role)
				}
			}
			if strings.Contains(out, oneTimePasswordNotice) {
				t.Errorf("시험 계정 모드에서 일회용 비밀번호 안내가 나왔다\n%s", out)
			}
		})
	}
}
