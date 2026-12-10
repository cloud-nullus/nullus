// 시연 녹화 C: CI/CD 템플릿으로 앱 파이프라인 만들기 → 보안 게이트 차단 → 예외 등록 → 배포
// 사용법: node demo-recording/record-pipeline.mjs <구간: c1|c2|c3> <출력 폴더> <storage.json>
//   DRY=1 이면 c1 에서 실행 버튼을 누르지 않는다. DEMO_DOMAIN=nullus.local 로 돌린다.
import fs from "node:fs";
import path from "node:path";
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
const NS = process.env.DEMO_NS || "demo";
const TOOL = (t) => `https://${t}.${STACK_DOMAIN}`;
const SSO_BUTTON = /log in via|sign in with|keycloak|openid|sso/i;

fs.mkdirSync(OUT, { recursive: true });
const { log, startCast } = recorder(OUT);
const browser = await chromium.launch(LAUNCH);
const ctx = await browser.newContext({
  viewport: VIEWPORT,
  deviceScaleFactor: 4 / 3,
  ignoreHTTPSErrors: true,
  locale: "ko-KR",
  storageState: STORAGE,
});
await ctx.addInitScript(CURSOR_SCRIPT);
const page = await ctx.newPage();
const h = hands(page);
const shot = (n) => page.screenshot({ path: path.join(OUT, n + ".png") });
const dump = async (n) => {
  await shot(n);
  console.log("##", n, page.url());
  const __t = (
    await page
      .locator("body")
      .innerText()
      .catch(() => "")
  ).replace(/\n+/g, " | ");
  console.log(
    process.env.TAIL
      ? __t.slice(-Number(process.env.TAIL))
      : __t.slice(0, Number(process.env.DUMP || 1500)),
  );
};
const sleep = (ms) => page.waitForTimeout(ms);

// 녹화 전에 포털 세션을 살려 둔다(화면에 담지 않는다). 기존 녹화 스크립트와 같은 테스트 계정.
async function ensureSession() {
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
  await ctx.storageState({ path: STORAGE });
}

async function c1() {
  await ensureSession();
  await startCast(page);
  log("start");
  log("caption", { text: "① CI/CD 템플릿에서 앱 종류를 고릅니다" });
  await page.goto(BASE + "/cicd/templates");
  await page
    .getByText("eGovFrame Web Sample (JSP)")
    .first()
    .waitFor({ timeout: 30000 });
  await sleep(1500);
  await h.wake();
  const card = page
    .locator("main div")
    .filter({ hasText: /^eGovFrame Web Sample \(JSP\)/ })
    .last();
  await h.hover(page.getByText("eGovFrame Web Sample (JSP)").first(), 900);
  await sleep(1400);
  const use = page
    .locator("main button", { hasText: "기본 템플릿 사용" })
    .nth(1);
  await h.click(use);
  await page.waitForURL(/developer-deploy/, { timeout: 20000 });
  await page.locator("#deploy-app-name").waitFor({ timeout: 20000 });
  await sleep(1200);
  await h.wake();
  log("caption", { text: "② 앱 이름과 배포할 네임스페이스만 정하면 준비 끝" });
  const name = page.locator("#deploy-app-name");
  await h.click(name);
  await page.keyboard.press("Meta+A");
  await page.keyboard.press("Backspace");
  await h.type(name, APP);
  await sleep(900);
  await h.hover(page.getByText("템플릿 원본을 가져옵니다").first(), 900);
  await sleep(1600);
  const nsLabel = page.getByText("네임스페이스", { exact: true }).first();
  await nsLabel.scrollIntoViewIfNeeded();
  await sleep(700);
  const nsInput = page
    .getByRole("combobox")
    .filter({ hasText: /^default$/ })
    .first();
  await h.click(nsInput);
  await sleep(700);
  await dumpOptions();
  const opt = page.getByRole("option", { name: NS, exact: true }).first();
  await h.click(opt);
  await sleep(1200);
  await shot("c1_form");
  await page.mouse.wheel(0, 700);
  await sleep(1500);
  await shot("c1_form2");
  const run = page.locator("main button", { hasText: /^실행$/ }).first();
  await run.scrollIntoViewIfNeeded();
  await sleep(900);
  if (process.env.DRY) {
    await dump("c1_dry");
    return;
  }
  log("caption", {
    text: "③ 실행: 저장소 생성 · 원본 복사 · 파이프라인 등록까지 자동",
  });
  await h.click(run);
  log("wait_start");
  await page.waitForURL((u) => !u.toString().includes("developer-deploy"), {
    timeout: 300000,
  });
  log("wait_end");
  await sleep(2500);
  await h.wake();
  await dump("c1_after");
  await sleep(4000);
  await dump("c1_after2");
  log("end");
}
async function dumpOptions() {
  const o = await page
    .getByRole("option")
    .allInnerTexts()
    .catch(() => []);
  console.log("OPTIONS", JSON.stringify(o));
}

// 탐색: 주어진 주소를 차례로 열어 화면과 글자를 남긴다(녹화 아님)
async function probe() {
  await ensureSession();
  for (const u of process.env.URLS.split(",")) {
    await page.goto(u).catch((e) => console.log("goto", e.message));
    await sleep(3500);
    const btn = page
      .getByRole("button", { name: SSO_BUTTON })
      .or(page.getByRole("link", { name: SSO_BUTTON }))
      .first();
    if (await btn.isVisible().catch(() => false)) {
      await btn.click();
      await sleep(5000);
    }
    console.log(
      "FORM",
      JSON.stringify(
        await page
          .locator("main input:visible, main textarea, main button:visible")
          .evaluateAll((els) =>
            els.map((e) =>
              [
                e.tagName,
                e.type || "",
                e.name || "",
                e.id || "",
                (e.innerText || "").trim().slice(0, 30),
                e.getAttribute("data-testid") || "",
              ].join(":"),
            ),
          )
          .catch(() => []),
      ),
    );
    await dump("p_" + u.replace(/[^a-z0-9]+/gi, "_").slice(-60));
  }
  await ctx.storageState({ path: STORAGE });
}

async function gitlab(url) {
  await page.goto(url);
  await sleep(2500);
  const btn = page
    .getByRole("button", { name: SSO_BUTTON })
    .or(page.getByRole("link", { name: SSO_BUTTON }))
    .first();
  if (await btn.isVisible().catch(() => false)) {
    await h.click(btn);
    await sleep(4000);
  }
  await h.wake();
}

// 구간 2: 첫 실행이 이미지 스캔에서 막힌 모습
async function c2() {
  await ensureSession();
  await startCast(page);
  log("start");
  log("caption", {
    text: "④ GitLab: 시크릿 탐지 · 의존성 스캔 · 빌드 · SAST · 이미지 스캔 순서로 실행",
  });
  await gitlab(TOOL("gitlab") + "/nullus/" + APP + "/-/pipelines/1");
  await page.getByText("image-scan").first().waitFor({ timeout: 30000 });
  await sleep(1200);
  for (const s of ["secret-scan", "dependency-scan", "build", "sast"]) {
    await h.hover(page.getByRole("link", { name: new RegExp(s) }).first(), 500);
    await sleep(500);
  }
  log("caption", {
    text: "⑤ 이미지 스캔에서 실패: 배포 단계는 실행되지 않습니다",
  });
  const job = page.getByRole("link", { name: /image-scan/ }).first();
  await h.hover(job, 700);
  await sleep(1800);
  await h.click(job);
  await page.waitForURL(/\/jobs\//, { timeout: 30000 });
  await sleep(3500);
  await h.wake();
  log("caption", {
    text: "⑤ 원인: 수정판이 있는 CRITICAL 취약점 4건(Spring Framework)",
  });
  const total = page.getByText(/Total: 4/).first();
  await total.scrollIntoViewIfNeeded().catch(() => {});
  await sleep(1200);
  await page.mouse.wheel(0, 260);
  await sleep(1500);
  const cve = page.getByText(/CVE-2026-47884/).first();
  if (await cve.isVisible().catch(() => false)) await h.hover(cve, 900);
  await sleep(3200);
  await shot("c2_job");
  log("caption", { text: '⑥ Nullus 보안 대시보드에도 "차단"으로 표시' });
  await page.goto(BASE + "/observability/security/dashboard");
  await page.getByText("차단된 앱").first().waitFor({ timeout: 30000 });
  await sleep(1800);
  await h.wake();
  await h.hover(page.getByText("차단된 앱").first(), 800);
  await sleep(1300);
  await h.hover(page.getByText("CRITICAL 보유 앱").first(), 800);
  await sleep(1300);
  const row = page.locator("main").getByText(APP, { exact: true }).first();
  await h.click(row);
  await sleep(3500);
  await shot("c2_dash");
  await page.mouse.wheel(0, 400);
  await sleep(2500);
  await dump("c2_end");
  log("end");
}

// 구간 3a: 검토한 CVE 를 .trivyignore 로 커밋한다(커밋이 파이프라인을 다시 돌린다)
async function c3a() {
  await ensureSession();
  await startCast(page);
  log("start");
  log("caption", {
    text: "⑦ 검토한 CVE를 예외 파일(.trivyignore)로 저장소에 커밋",
  });
  await gitlab(TOOL("gitlab") + "/nullus/" + APP + "/-/new/main");
  const fname = page.locator("input[name=file_name]");
  await fname.waitFor({ timeout: 30000 });
  await sleep(1200);
  await h.type(fname, ".trivyignore");
  await sleep(600);
  const ed = page.locator(".monaco-editor").first();
  await h.click(ed);
  const lines = [
    "# eGovFrame sample v5.0.0 의 알려진 CRITICAL: 검토 후 예외 등록",
    "CVE-2026-47884  # spring-webmvc 6.2.11 -> 7.0.9",
    "CVE-2026-47890  # spring-webmvc / spring-webflux",
    "CVE-2026-47892  # spring-webflux",
  ];
  for (const l of lines) {
    await page.keyboard.insertText(l);
    await page.keyboard.press("Enter");
    await sleep(650);
  }
  await sleep(1500);
  log("caption", {
    text: "⑦ 누가 언제 무엇을 예외로 받아들였는지 저장소에 기록으로 남습니다",
  });
  const msg = page.locator("textarea[name=commit_message]");
  await msg.scrollIntoViewIfNeeded();
  await sleep(700);
  await h.click(msg);
  await page.keyboard.press("Meta+A");
  await page.keyboard.press("Backspace");
  await page.keyboard.insertText(
    "chore(security): 검토한 CRITICAL CVE 3건 예외 등록",
  );
  await sleep(1800);
  await shot("c3a_form");
  if (process.env.DRY) {
    await dump("c3a_dry");
    return;
  }
  await h.click(page.locator("button[data-testid=commit-button]"));
  await page.waitForURL(/\/blob\//, { timeout: 60000 });
  await sleep(3000);
  await h.wake();
  await dump("c3a_end");
  log("end");
}

// 구간 3b: 다시 돈 파이프라인이 통과하고 Argo CD 가 배포한 앱을 연다
async function c3b() {
  await ensureSession();
  await startCast(page);
  log("start");
  log("caption", {
    text: "⑧ 커밋과 함께 파이프라인이 다시 실행: 이번에는 여섯 단계 모두 통과",
  });
  await gitlab(TOOL("gitlab") + "/nullus/" + APP + "/-/pipelines/2");
  await page.getByText("image-scan").first().waitFor({ timeout: 30000 });
  await sleep(1200);
  for (const s of [
    "secret-scan",
    "dependency-scan",
    "build",
    "sast",
    "image-scan",
  ]) {
    await h.hover(page.getByRole("link", { name: new RegExp(s) }).first(), 500);
    await sleep(550);
  }
  await sleep(1500);
  await shot("c3b_pipe");
  log("caption", {
    text: "⑨ Argo CD가 새 이미지를 클러스터에 배포: Synced · Healthy",
  });
  await page.goto(TOOL("argocd") + "/applications");
  await sleep(2500);
  const sso = page
    .getByRole("button", { name: SSO_BUTTON })
    .or(page.getByRole("link", { name: SSO_BUTTON }))
    .first();
  if (await sso.isVisible().catch(() => false)) {
    await h.click(sso);
    await page.waitForURL(/applications/, { timeout: 30000 });
    await sleep(2500);
  }
  await h.wake();
  const app = page.getByText(APP, { exact: true }).first();
  await app.waitFor({ timeout: 30000 });
  await h.hover(app, 800);
  await sleep(1500);
  await h.click(app);
  await sleep(5000);
  await h.wake();
  const healthy = page.getByText("Healthy").first();
  if (await healthy.isVisible().catch(() => false)) await h.hover(healthy, 800);
  await sleep(1200);
  const synced = page.getByText("Synced").first();
  if (await synced.isVisible().catch(() => false)) await h.hover(synced, 800);
  await sleep(2500);
  await shot("c3b_argo");
  log("caption", {
    text: "⑩ 배포된 앱 접속: 전자정부 표준프레임워크 게시판 샘플",
  });
  await page.goto("https://" + APP + "." + STACK_DOMAIN + "/");
  await sleep(3500);
  await h.wake();
  await page.mouse.move(700, 400, { steps: 20 });
  await sleep(2000);
  await page.mouse.wheel(0, 300);
  await sleep(2500);
  await dump("c3b_app");
  log("caption", {
    text: "⑩ Nullus 보안 대시보드: 차단 해제, 예외는 기록으로 남음",
  });
  await fetch(
    "http://localhost:8090/api/v1/cicd/deployments?pipeline_id=" +
      (process.env.PIPE || ""),
  ).catch(() => {});
  await page.goto(BASE + "/observability/security/dashboard");
  await page.getByText("차단된 앱").first().waitFor({ timeout: 30000 });
  await sleep(1800);
  await h.wake();
  await h.hover(page.getByText("차단된 앱").first(), 800);
  await sleep(1200);
  await h.click(page.locator("main").getByText(APP, { exact: true }).first());
  await sleep(4000);
  await dump("c3b_end");
  log("end");
}

// 구간 D: AI 어시스턴트에게 지금 상태를 묻는다(조회 전용)
async function d1() {
  await ensureSession();
  await page.goto(BASE + "/stack/list");
  await sleep(2500);
  await startCast(page);
  log("start");
  log("caption", {
    text: "① 화면 오른쪽 아래 AI 어시스턴트: 조회 전용, 설정을 바꾸지 않습니다",
  });
  await h.wake();
  const open = page.getByRole("button", { name: "AI 어시스턴트" }).first();
  await h.hover(open, 800);
  await sleep(1200);
  await h.click(open);
  const box = page.getByLabel("메시지").first();
  await box.waitFor({ timeout: 20000 });
  await sleep(2000);
  const answered = async () => {
    log("wait_start");
    await page
      .getByText("생각하는 중…")
      .first()
      .waitFor({ timeout: 8000 })
      .catch(() => {});
    await page
      .getByText("생각하는 중…")
      .first()
      .waitFor({ state: "hidden", timeout: 120000 });
    log("wait_end");
    await sleep(Number(process.env.READ_MS || 6500));
  };
  log("caption", { text: '② 추천 질문: "어떤 스택 템플릿이 있어?"' });
  const sug = page
    .getByRole("button", { name: "어떤 스택 템플릿이 있어?" })
    .first();
  await h.hover(sug, 700);
  await sleep(900);
  await h.click(sug);
  await answered();
  await shot("d_a1");
  const ask = async (q) => {
    await h.click(box);
    await page.keyboard.type(q, { delay: 70 });
    await sleep(700);
    await page.keyboard.press("Enter");
    await answered();
  };
  log("caption", { text: "③ 직접 질문: 지금 설치된 스택의 상태" });
  await ask("실패한 스택이 있어? 지금 스택 상태를 알려줘");
  await shot("d_a2");
  log("caption", {
    text: "④ 클러스터 목록도 대화로 확인: 답은 실제 Nullus 데이터에서 조회",
  });
  await ask("등록된 클러스터는 뭐가 있어?");
  await dump("d_end");
  log("end");
}

try {
  if (SEG === "c1") await c1();
  if (SEG === "d1") await d1();
  if (SEG === "c3b") await c3b();
  if (SEG === "c3a") await c3a();
  if (SEG === "c2") await c2();
  if (SEG === "probe") await probe();
} catch (e) {
  log("error", { note: String((e && e.message) || e) });
  await shot(SEG + "_error").catch(() => {});
  console.log("ERROR", e);
  process.exitCode = 1;
} finally {
  await browser.close();
}
