// 시연 녹화 E: 표준프레임워크 5.1 로 올리는 커밋 한 번 → 보안 검사 통과 → 배포 → 서비스
// 사용법: DEMO_DOMAIN=nullus.local GL_TOKEN_FILE=<root 토큰 파일> node demo-recording/record-upgrade.mjs <구간: e1|probe> <출력 폴더> <storage.json>
//   DRY=1 이면 커밋하지 않고 편집 결과를 화면으로 남긴다. GitLab API 토큰은 진행 상황 조회에만 쓰고 출력하지 않는다.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { chromium } from "playwright";
import {
  BASE,
  VIEWPORT,
  LAUNCH,
  STACK_DOMAIN,
  CURSOR_SCRIPT,
  recorder,
  hands,
} from "./lib.mjs";

const SEG = process.argv[2];
const OUT = process.argv[3];
const STORAGE = process.argv[4];
const APP = process.env.DEMO_APP || "egov-web";
const PROJECT = "nullus/" + APP;
const CTX = process.env.DEMO_CTX || "kind-nullus-platform";
const STACK_NS = process.env.DEMO_STACK_NS || "nullus-gitlab-argocd-sonarqube";
const APP_NS = process.env.DEMO_NS || "demo";
const PARENT_LINE = Number(process.env.PARENT_LINE || 23); // pom.xml 의 parent <version> 줄
const FROM = process.env.FROM_VER || "5.0.0";
const TO = process.env.TO_VER || "5.1.0";
const TOOL = (t) => `https://${t}.${STACK_DOMAIN}`;
const SSO_BUTTON = /log in via|sign in with|keycloak|openid|sso/i;
const GL_API = process.env.GL_API || "http://127.0.0.1:8181/api/v4";
const GL_TOKEN = fs.readFileSync(process.env.GL_TOKEN_FILE, "utf8").trim();

fs.mkdirSync(OUT, { recursive: true });
const { log, startCast } = recorder(OUT);
const browser = await chromium.launch(LAUNCH);
const ctx = await browser.newContext({
  viewport: VIEWPORT,
  deviceScaleFactor: 4 / 3,
  ignoreHTTPSErrors: true,
  locale: "ko-KR",
  ...(fs.existsSync(STORAGE) ? { storageState: STORAGE } : {}),
});
await ctx.addInitScript(CURSOR_SCRIPT);
const page = await ctx.newPage();
const h = hands(page);
const sleep = (ms) => page.waitForTimeout(ms);
const shot = (n) => page.screenshot({ path: path.join(OUT, n + ".png") });
const dump = async (n) => {
  await shot(n);
  console.log("##", n, page.url());
  const t = (
    await page
      .locator("body")
      .innerText()
      .catch(() => "")
  ).replace(/\n+/g, " | ");
  console.log(t.slice(0, Number(process.env.DUMP || 1200)));
};

async function gl(p, init = {}) {
  const r = await fetch(GL_API + p, {
    ...init,
    headers: { Authorization: "Bearer " + GL_TOKEN, ...(init.headers || {}) },
  });
  return r.json();
}
const projectId = encodeURIComponent(PROJECT);
const kubectl = (...a) =>
  execFileSync("kubectl", ["--context", CTX, ...a], {
    encoding: "utf8",
  }).trim();

// 포털 세션과 도구 SSO 세션을 화면 밖에서 먼저 만든다(녹화에 로그인 화면을 남기지 않는다).
async function ensureSessions() {
  await page.goto(BASE + "/");
  await sleep(2500);
  if (
    await page
      .locator("#username")
      .isVisible()
      .catch(() => false)
  ) {
    await page.fill("#username", process.env.DEMO_USER || "devops@nullus.io");
    await page.fill("#password", process.env.DEMO_PASS || "nullus123!");
    await page.click("#kc-login");
    await page.waitForURL((u) => u.toString().startsWith(BASE), {
      timeout: 30000,
    });
    await sleep(1500);
  }
  for (const u of [
    TOOL("gitlab") + "/" + PROJECT,
    TOOL("argocd") + "/applications",
  ]) {
    await page.goto(u);
    await sleep(3000);
    const btn = page
      .getByRole("button", { name: SSO_BUTTON })
      .or(page.getByRole("link", { name: SSO_BUTTON }))
      .first();
    if (await btn.isVisible().catch(() => false)) {
      await btn.click();
      await sleep(5000);
    }
  }
  await ctx.storageState({ path: STORAGE });
}

async function e1() {
  await ensureSessions();
  // 시작 화면: pom.xml 의 parent 부분
  await page.goto(`${TOOL("gitlab")}/${PROJECT}/-/blob/main/pom.xml#L19-24`);
  await page
    .getByText("egovframe-web-config-parent")
    .first()
    .waitFor({ timeout: 30000 });
  await sleep(1500);
  await startCast(page);
  log("start");
  log("caption", {
    text: "① 표준프레임워크 5.1 적용: pom.xml 의 버전 한 줄만 바꿉니다",
  });
  await h.wake();
  await h.hover(page.getByText("egovframe-web-config-parent").first(), 900);
  await sleep(1800);

  await page.goto(`${TOOL("gitlab")}/${PROJECT}/-/edit/main/pom.xml`);
  const ed = page.locator(".monaco-editor").first();
  await ed.waitFor({ timeout: 30000 });
  await sleep(1500);
  // 줄 번호를 누르면 그 줄 전체가 잡힌다 → 왼쪽 화살표로 줄 머리, End 로 줄 끝
  const lineNo = page
    .locator(".monaco-editor .line-numbers")
    .filter({ hasText: new RegExp("^" + PARENT_LINE + "$") })
    .first();
  await h.click(lineNo);
  await sleep(500);
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("End");
  for (let i = 0; i < "</version>".length; i++)
    await page.keyboard.press("ArrowLeft");
  for (let i = 0; i < FROM.length; i++)
    await page.keyboard.press("Shift+ArrowLeft");
  await sleep(900);
  await h.wake();
  await page.keyboard.type(TO, { delay: 160 });
  await h.moveTo(1000, 560, 500);
  await sleep(1500);
  await shot("e1_edited");
  const lines = await page.locator(".monaco-editor .view-line").allInnerTexts();
  const hit = lines.filter((l) => l.includes("<version>"));
  console.log("VERSION_LINES", JSON.stringify(hit));
  if (!hit.some((l) => l.includes(`<version>${TO}</version>`)))
    throw new Error("parent 버전이 바뀌지 않았다");

  log("caption", {
    text: "② 커밋하면 같은 보안 파이프라인이 자동으로 다시 실행됩니다",
  });
  let msg = page.locator("textarea[name=commit_message]");
  if (!(await msg.isVisible().catch(() => false))) {
    // 17.x 편집 화면은 '변경 사항 커밋' 버튼이 모달을 연다
    const open = page
      .getByRole("button", { name: /commit changes|변경 사항 커밋/i })
      .first();
    await h.click(open);
    await sleep(1200);
    msg = page
      .locator(
        "textarea[name=commit_message], textarea#commit_message, [data-testid=commit-message-field] textarea",
      )
      .first();
  }
  await msg.waitFor({ timeout: 15000 });
  await h.click(msg);
  await page.keyboard.press("Meta+A");
  await page.keyboard.press("Backspace");
  await page.keyboard.insertText(
    `build: 표준프레임워크 ${TO} 적용 (egovframe-web-config-parent ${FROM} → ${TO})`,
  );
  await sleep(1600);
  await shot("e1_commit_form");
  if (process.env.DRY) {
    await dump("e1_dry");
    return;
  }

  const before = await gl(`/projects/${projectId}/repository/commits/main`);
  const commitBtn = page
    .locator("button[data-testid=commit-button]")
    .or(
      page.getByRole("button", { name: /^(commit changes|변경 사항 커밋)$/i }),
    )
    .last();
  await h.click(commitBtn);
  log("deploy_click", { label: "파이프라인 경과" });
  // 새 커밋과 그 파이프라인을 찾는다(화면 밖 API 조회)
  let sha = null;
  for (let i = 0; i < 60 && !sha; i++) {
    await sleep(1000);
    const c = await gl(`/projects/${projectId}/repository/commits/main`);
    if (c && c.id && c.id !== before.id) sha = c.id;
  }
  if (!sha) throw new Error("새 커밋을 찾지 못했다");
  let pipe = null;
  for (let i = 0; i < 60 && !pipe; i++) {
    const ps = await gl(`/projects/${projectId}/pipelines?sha=${sha}`);
    if (Array.isArray(ps) && ps.length) pipe = ps[0];
    else await sleep(1000);
  }
  if (!pipe) throw new Error("파이프라인이 생기지 않았다");
  fs.writeFileSync(
    path.join(OUT, "pipeline.json"),
    JSON.stringify({ sha, id: pipe.id, iid: pipe.iid }),
  );
  await sleep(1500);
  await page.goto(`${TOOL("gitlab")}/${PROJECT}/-/pipelines/${pipe.id}`);
  await page.getByText("image-scan").first().waitFor({ timeout: 30000 });
  await sleep(1500);
  await h.wake();
  log("caption", {
    text: "③ 시크릿 탐지 · 의존성 검사 · 빌드 · SAST · 이미지 검사 · 배포를 차례로",
  });
  await sleep(3000);
  log("wait_start");
  let status = pipe.status;
  const t0 = Date.now();
  while (!["success", "failed", "canceled"].includes(status)) {
    if (Date.now() - t0 > 30 * 60 * 1000)
      throw new Error("파이프라인 30분 초과");
    await sleep(10000);
    status = (await gl(`/projects/${projectId}/pipelines/${pipe.id}`)).status;
    await h.wake();
  }
  if (status !== "success") throw new Error("파이프라인 " + status);
  await page.reload();
  await page.getByText("image-scan").first().waitFor({ timeout: 30000 });
  await sleep(2500);
  log("wait_end");
  await h.wake();
  log("caption", {
    text: "④ 보안 검사를 모두 통과: 차단 없이 배포 단계까지 완료",
  });
  for (const s of [
    "secret-scan",
    "dependency-scan",
    "build",
    "sast",
    "image-scan",
    "deploy",
  ]) {
    const l = page.getByRole("link", { name: new RegExp(s) }).first();
    if (await l.isVisible().catch(() => false)) {
      await h.hover(l, 450);
      await sleep(550);
    }
  }
  await sleep(1500);
  await shot("e1_pipeline");
  log("clock_end");

  // Argo CD 가 새 이미지로 맞출 때까지 화면 밖에서 기다린다(자동 동기화 주기를 앞당기려 새로 고침 표시만 단다)
  log("cut_start");
  const tag = sha.slice(0, 8);
  try {
    kubectl(
      "-n",
      STACK_NS,
      "annotate",
      "applications.argoproj.io",
      APP,
      "argocd.argoproj.io/refresh=normal",
      "--overwrite",
    );
  } catch {}
  const t1 = Date.now();
  for (;;) {
    let img = "",
      ready = "";
    try {
      img = kubectl(
        "-n",
        APP_NS,
        "get",
        "deploy",
        APP,
        "-o",
        "jsonpath={.spec.template.spec.containers[0].image}",
      );
      ready = kubectl(
        "-n",
        APP_NS,
        "get",
        "deploy",
        APP,
        "-o",
        "jsonpath={.status.updatedReplicas}/{.status.readyReplicas}/{.status.replicas}",
      );
    } catch {}
    const [u, r, n] = ready.split("/");
    if (img.endsWith(":" + tag) && u === n && r === n && n) break;
    if (Date.now() - t1 > 10 * 60 * 1000)
      throw new Error("Argo CD 동기화 10분 초과: " + img + " " + ready);
    await sleep(5000);
  }
  await sleep(3000);
  await page.goto(
    TOOL("argocd") + `/applications/${STACK_NS}/${APP}?view=tree&resource=`,
  );
  await page
    .getByText("Healthy")
    .first()
    .waitFor({ timeout: 30000 })
    .catch(() => {});
  await sleep(3000);
  log("cut_end");

  log("caption", {
    text: "⑤ Argo CD 가 새 버전을 클러스터에 배포: Synced · Healthy",
  });
  await h.wake();
  const healthy = page.getByText("Healthy").first();
  if (await healthy.isVisible().catch(() => false)) await h.hover(healthy, 800);
  await sleep(1400);
  const synced = page.getByText("Synced").first();
  if (await synced.isVisible().catch(() => false)) await h.hover(synced, 800);
  await sleep(2600);
  await shot("e1_argo");

  log("caption", {
    text: "⑥ 서비스 정상 응답: 전자정부 표준프레임워크 게시판",
  });
  await page.goto("https://" + APP + "." + STACK_DOMAIN + "/");
  await sleep(3000);
  await h.wake();
  await page.mouse.move(700, 400, { steps: 20 });
  await sleep(1800);
  await page.mouse.wheel(0, 300);
  await sleep(2600);
  await shot("e1_app");
  if (process.env.DASH) {
    log("caption", { text: "⑦ Nullus 보안 대시보드: 차단된 앱 없음" });
    await page.goto(BASE + "/observability/security/dashboard");
    await page.getByText("차단된 앱").first().waitFor({ timeout: 30000 });
    await sleep(1800);
    await h.wake();
    await h.hover(page.getByText("차단된 앱").first(), 800);
    await sleep(1500);
    await h.hover(page.getByText("CRITICAL 보유 앱").first(), 800);
    await sleep(2500);
    await shot("e1_dash");
  }
  log("end");
}

// 구간 2: e1 이 파이프라인 통과까지 찍고 멈췄을 때, 배포가 끝난 뒤 Argo CD 와 앱 장면만 이어 찍는다
async function e2() {
  await ensureSessions();
  const ready = kubectl(
    "-n",
    APP_NS,
    "get",
    "deploy",
    APP,
    "-o",
    "jsonpath={.spec.template.spec.containers[0].image} {.status.updatedReplicas}/{.status.readyReplicas}/{.status.replicas}",
  );
  console.log("DEPLOY", ready);
  await page.goto(
    TOOL("argocd") + `/applications/${STACK_NS}/${APP}?view=tree&resource=`,
  );
  await page.getByText("Healthy").first().waitFor({ timeout: 30000 });
  await sleep(3000);
  await startCast(page);
  log("start");
  log("caption", {
    text: "⑤ Argo CD 가 새 버전을 클러스터에 배포: Synced · Healthy",
  });
  await h.wake();
  const healthy = page.getByText("Healthy").first();
  if (await healthy.isVisible().catch(() => false)) await h.hover(healthy, 800);
  await sleep(1400);
  const synced = page.getByText("Synced").first();
  if (await synced.isVisible().catch(() => false)) await h.hover(synced, 800);
  await sleep(2600);
  await shot("e2_argo");
  log("caption", {
    text: "⑥ 서비스 정상 응답: 전자정부 표준프레임워크 게시판",
  });
  await page.goto("https://" + APP + "." + STACK_DOMAIN + "/");
  await page
    .getByText("List Sample")
    .first()
    .waitFor({ timeout: 30000 })
    .catch(() => {});
  await sleep(2500);
  await h.wake();
  await page.mouse.move(700, 400, { steps: 20 });
  await sleep(1800);
  await page.mouse.wheel(0, 300);
  await sleep(2800);
  await shot("e2_app");
  log("end");
}

// 탐색: 주어진 주소를 열어 화면과 글자를 남긴다(녹화 아님)
async function probe() {
  await ensureSessions();
  for (const u of process.env.URLS.split(",")) {
    await page.goto(u).catch((e) => console.log("goto", e.message));
    await sleep(4000);
    await dump("p_" + u.replace(/[^a-z0-9]+/gi, "_").slice(-60));
  }
}

try {
  if (SEG === "e1") await e1();
  if (SEG === "e2") await e2();
  if (SEG === "probe") await probe();
} catch (e) {
  log("error", { note: String((e && e.message) || e) });
  await shot(SEG + "_error").catch(() => {});
  console.log("ERROR", e);
  process.exitCode = 1;
} finally {
  await browser.close();
}
