// 시연 녹화 B: 설치된 도구에 통합 로그인(OIDC)으로 접속 → 모니터링
// 사용법: node demo-recording/record-access.mjs <출력 폴더> <A 구간 폴더> [스택 이름]
//   EXPLORE=1 이면 녹화 없이 도구 로그인 화면만 찍어 SSO 버튼 문구를 확인한다.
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

const OUT = process.argv[2];
const SEG_A = process.argv[3];
const STACK_NAME = process.argv[4] || "nullus-devsecops";
const USER = process.env.DEMO_USER || "devops@nullus.io";
const PASS = process.env.DEMO_PASS || "nullus123!";
const TOOL = (t) => `https://${t}.${STACK_DOMAIN}`;
const SSO_BUTTON = /log in via|sign in with|keycloak|openid|sso/i;

fs.mkdirSync(OUT, { recursive: true });
const { log, startCast } = recorder(OUT);
const browser = await chromium.launch(LAUNCH);
const storage = path.join(SEG_A, "storage.json");
const ctx = await browser.newContext({
  viewport: VIEWPORT,
  deviceScaleFactor: 4 / 3,
  ignoreHTTPSErrors: true,
  locale: "ko-KR",
  storageState: fs.existsSync(storage) ? storage : undefined,
});
await ctx.addInitScript(CURSOR_SCRIPT);
const page = await ctx.newPage();
const h = hands(page);
const shot = (n) => page.screenshot({ path: path.join(OUT, n + ".png") });

// 포털 세션이 없으면 Keycloak 로그인 화면이 뜬다. 세션이 살아 있으면 비밀번호 없이 통과한다.
async function portal(pathname) {
  await page.goto(BASE + pathname);
  await page.waitForTimeout(1500);
  if (
    await page
      .locator("#username")
      .isVisible()
      .catch(() => false)
  ) {
    log("note", { note: "portal login needed" });
    await h.type(page.locator("#username"), USER);
    await h.type(page.locator("#password"), PASS, { delay: 40 });
    await h.click(page.locator("#kc-login"));
  }
  await page.waitForURL((u) => u.toString().startsWith(BASE + pathname), {
    timeout: 30000,
  });
  await page.waitForTimeout(1500);
  await h.wake();
}

async function ssoInto(url, readyPattern) {
  await page.goto(url);
  await page.waitForTimeout(2000);
  const btn = page
    .getByRole("button", { name: SSO_BUTTON })
    .or(page.getByRole("link", { name: SSO_BUTTON }))
    .first();
  if (await btn.isVisible().catch(() => false)) {
    await page.waitForTimeout(900);
    await h.click(btn);
  } else {
    log("note", { note: "no sso button at " + url });
  }
  await page
    .waitForURL(readyPattern, { timeout: 30000 })
    .catch(() => log("note", { note: "ready url not matched: " + page.url() }));
  await page.waitForTimeout(1500);
  await h.wake();
}

async function openStackRow() {
  const row = page
    .locator("main")
    .getByText(STACK_NAME, { exact: true })
    .first();
  await row.waitFor({ timeout: 20000 });
  await page.waitForTimeout(900);
  await h.click(row);
  await page
    .getByText("Open Source Consoles")
    .first()
    .waitFor({ timeout: 20000 });
  await page.evaluate(() =>
    document
      .querySelectorAll('a[target="_blank"]')
      .forEach((a) => a.removeAttribute("target")),
  );
  await page.waitForTimeout(1200);
}

try {
  if (process.env.EXPLORE) {
    await portal("/stack/list");
    await openStackRow();
    await shot("b_list");
    for (const t of ["argocd", "grafana", "jenkins", "gitea", "harbor"]) {
      await page.goto(TOOL(t)).catch((e) => console.log(t, e.message));
      await page.waitForTimeout(4000);
      await shot("b_tool_" + t);
      console.log(
        t,
        page.url(),
        JSON.stringify(
          (
            await page
              .locator("body")
              .innerText()
              .catch(() => "")
          ).slice(0, 300),
        ),
      );
    }
    process.exit(0);
  }

  await startCast(page);
  log("start");
  log("caption", { text: "④ 설치된 도구에 통합 로그인(OIDC)으로 접속" });
  await portal("/stack/list");
  await openStackRow();
  // 콘솔 링크의 도구 이름은 소문자다(argocd, grafana …)
  const argo = page.locator('a[title="argocd 콘솔 열기"]').first();
  await h.hover(argo, 700);
  await page.waitForTimeout(600);
  await h.click(argo);
  await page.waitForTimeout(1300);
  log("caption", {
    text: '④ Argo CD: "Keycloak으로 로그인" 한 번, 비밀번호는 다시 묻지 않습니다',
  });
  const sso = page
    .getByRole("button", { name: SSO_BUTTON })
    .or(page.getByRole("link", { name: SSO_BUTTON }))
    .first();
  await sso.waitFor({ timeout: 20000 });
  await page.waitForTimeout(800);
  await h.click(sso);
  await page.waitForURL(/applications/, { timeout: 30000 });
  await page.waitForTimeout(1500);
  await h.wake();
  // 로그인한 계정과 발급자(Keycloak)를 보여 준다
  await page.goto(TOOL("argocd") + "/user-info");
  await page.waitForTimeout(1200);
  await h.wake();
  log("caption", {
    text: "④ 포털과 같은 계정, 같은 발급자(Keycloak)로 들어왔습니다",
  });
  const issuer = page.getByText(/keycloak/i).first();
  if (await issuer.isVisible().catch(() => false)) await h.hover(issuer, 700);
  await page.waitForTimeout(2600);

  log("caption", {
    text: "④ Jenkins·Grafana는 들어가자마자 같은 계정으로 자동 로그인",
  });
  await page.goto(TOOL("jenkins") + "/");
  await page.waitForTimeout(1500);
  await h.wake();
  const who = page.getByText("devops@nullus.io").first();
  if (await who.isVisible().catch(() => false)) await h.hover(who, 700);
  await page.waitForTimeout(1800);
  await page.goto(TOOL("grafana") + "/");
  await page.waitForTimeout(2600);
  await h.wake();

  log("caption", {
    text: "⑤ 모니터링: 도구별 CPU·메모리·파드 상태를 한 화면에서",
  });
  await portal("/stack/list");
  await openStackRow();
  await h.click(page.getByRole("button", { name: "모니터링" }).first());
  await page.getByText("Ready Pods").first().waitFor({ timeout: 20000 });
  await page.waitForTimeout(1500);
  await h.hover(page.getByText("Ready Pods").first(), 800);
  await page.waitForTimeout(1500);
  const chip = page
    .locator("main button")
    .filter({ hasText: /^argocd$/ })
    .first();
  if (await chip.isVisible().catch(() => false)) {
    await h.click(chip);
    await page.waitForTimeout(2200);
  }
  await page.mouse.wheel(0, 500);
  await page.waitForTimeout(2500);
  await shot("b_end");
  log("end");
} catch (e) {
  log("error", { note: String((e && e.message) || e) });
  await shot("b_error").catch(() => {});
  process.exitCode = 1;
} finally {
  await browser.close();
}
