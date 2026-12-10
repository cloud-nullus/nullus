// 시연 녹화 A: 통합 로그인 → 템플릿 선택 → 추가 선택 → 배포 → 설치 완료까지
// 사용법: node demo-recording/record-install.mjs <출력 폴더> [스택 이름]
// 접근 도메인은 제품 규칙(.internal)에 따라 '<스택 이름>.internal' 로 자동으로 정해진다.
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import {
  BASE,
  VIEWPORT,
  LAUNCH,
  CURSOR_SCRIPT,
  recorder,
  hands,
  stackStatus,
} from "./lib.mjs";

const OUT = process.argv[2];
const STACK_NAME = process.argv[3] || "nullus-devsecops";
const USER = process.env.DEMO_USER || "devops@nullus.io";
const PASS = process.env.DEMO_PASS || "nullus123!";
const INSTALL_TIMEOUT_MS = 60 * 60 * 1000;

fs.mkdirSync(OUT, { recursive: true });
const { log, startCast } = recorder(OUT);
const browser = await chromium.launch(LAUNCH);
const ctx = await browser.newContext({
  viewport: VIEWPORT,
  deviceScaleFactor: 4 / 3,
  ignoreHTTPSErrors: true,
  locale: "ko-KR",
});
await ctx.addInitScript(CURSOR_SCRIPT);
const page = await ctx.newPage();
const h = hands(page);
const shot = (n) => page.screenshot({ path: path.join(OUT, n + ".png") });

try {
  await startCast(page);
  log("start");

  // 0. 포털 접속 → Keycloak(OIDC) 로그인
  log("caption", { text: "Nullus 포털 접속 · 통합 로그인(Keycloak OIDC)" });
  await page.goto(BASE + "/");
  await page.waitForSelector("#username", { timeout: 30000 });
  await page.waitForTimeout(1200);
  await h.wake();
  await h.type(page.locator("#username"), USER);
  await h.type(page.locator("#password"), PASS, { delay: 40 });
  await page.waitForTimeout(400);
  await h.click(page.locator("#kc-login"));
  await page.waitForURL((u) => u.toString().startsWith(BASE), {
    timeout: 30000,
  });
  await page.waitForTimeout(2200);
  await h.wake();

  // 1. 템플릿 고르기
  log("caption", { text: "① 검증된 템플릿 고르기" });
  await h.click(
    page.locator("aside").getByText("스택 템플릿", { exact: true }).first(),
  );
  await page.waitForURL("**/stack/templates", { timeout: 15000 });
  await page.waitForTimeout(1800);
  const card = page
    .locator('main [class*="card"]')
    .filter({ hasText: "Gitea + Jenkins + Argo CD (Lite)" })
    .first();
  await h.hover(card, 800);
  await page.waitForTimeout(900);
  await h.click(card.getByRole("button", { name: /상세 보기/ }));
  await page.getByRole("dialog").waitFor({ timeout: 10000 });
  await page.waitForTimeout(2600);
  await h.click(
    page.getByRole("dialog").getByRole("button", { name: "이 템플릿 사용" }),
  );
  await page.waitForURL("**/stack/install**", { timeout: 15000 });
  await page.waitForTimeout(1800);

  // 2. 이름·도메인, 필요한 도구 더 고르기
  log("caption", { text: "② 이름을 정하고, 필요한 도구만 더 고르기" });
  await h.type(page.getByRole("textbox", { name: "스택 이름" }), STACK_NAME, {
    clear: true,
  });
  await page.waitForTimeout(1200);
  await h.hover(page.getByRole("textbox", { name: "접근 도메인" }), 600); // 도메인이 이름을 따라 정해지는 것을 보여 준다
  await page.waitForTimeout(900);
  const tab = (t) =>
    page
      .locator("main button")
      .filter({ hasText: new RegExp(`^${t}$`) })
      .first();
  const opt = (t) =>
    page
      .locator("main button")
      .filter({ hasText: new RegExp("^" + t) })
      .first();
  log("caption", {
    text: "② 통합 인증(OpenBao·Keycloak SSO)과 모니터링(Prometheus·Grafana) 추가",
  });
  await h.click(tab("Authentication"));
  await page.waitForTimeout(700);
  await h.click(opt("OpenBao"));
  await page.waitForTimeout(900);
  await h.click(tab("Observability"));
  await page.waitForTimeout(700);
  await h.click(opt("Grafana"));
  await page.waitForTimeout(600);
  await h.click(opt("Prometheus"));
  await page.waitForTimeout(900);
  // 호환성 게이트를 보여 준다
  log("caption", { text: "② 고른 조합을 호환성 표와 대조: 통과(PASS)" });
  const gate = page.getByText(/Pre-Deploy Compatibility Gate/).first();
  await gate.scrollIntoViewIfNeeded();
  await h.hover(gate, 700);
  await page.waitForTimeout(2600);
  await shot("a_before_deploy");
  if (process.env.DRY) {
    log("dry_stop");
    throw new Error("DRY: 배포 직전에서 멈춤");
  }

  // 3. 배포
  log("caption", { text: "③ 배포: 정해진 순서로 자동 설치" });
  await page.mouse.wheel(0, -3000);
  await page.waitForTimeout(500);
  await h.click(
    page
      .locator("main")
      .getByRole("button", { name: "배포", exact: true })
      .first(),
  );
  log("deploy_click");
  await page.waitForURL("**/stack/deploy/**", { timeout: 60000 });
  const stackId = page.url().split("/stack/deploy/")[1].split(/[?#/]/)[0];
  log("stack", { note: stackId });
  fs.writeFileSync(path.join(OUT, "stack_id.txt"), stackId);
  await page.waitForTimeout(1500);
  await h.wake();
  await h.moveTo(VIEWPORT.width - 120, VIEWPORT.height - 80, 900);

  // 설치 완료까지 기다린다 (후처리에서 빨리 감기)
  log("wait_start");
  const t0 = Date.now();
  let st = {};
  let lastState = "";
  while (Date.now() - t0 < INSTALL_TIMEOUT_MS) {
    st = await stackStatus(stackId);
    const state = st.state ?? st.status ?? "";
    if (state !== lastState) {
      log("state", { note: state });
      lastState = state;
    }
    if (["completed", "failed", "rolled_back"].includes(state)) break;
    await page.waitForTimeout(5000);
  }
  log("wait_end", { note: lastState });
  await page.waitForTimeout(4000);
  log("caption", {
    text:
      lastState === "completed" ? "③ 설치 완료" : "③ 설치 결과: " + lastState,
  });
  await page.waitForTimeout(3500);
  await shot("a_after_install");
  await ctx.storageState({ path: path.join(OUT, "storage.json") });
  log("end", { note: lastState });
} catch (e) {
  log("error", { note: String((e && e.message) || e) });
  await shot("a_error").catch(() => {});
  process.exitCode = 1;
} finally {
  await page.waitForTimeout(500);
  await browser.close();
}
