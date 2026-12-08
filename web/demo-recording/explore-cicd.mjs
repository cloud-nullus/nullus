// 탐색용: CI/CD 템플릿·파이프라인 설정·보안 대시보드 화면의 구조를 찍어 본다 (녹화 아님)
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import { BASE, VIEWPORT, LAUNCH } from "./lib.mjs";
const OUT = process.argv[2];
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch(LAUNCH);
const ctx = await browser.newContext({
  viewport: VIEWPORT,
  ignoreHTTPSErrors: true,
  locale: "ko-KR",
  storageState: process.env.STORAGE,
});
const page = await ctx.newPage();
await page.goto(BASE + "/");
await page.waitForTimeout(2500);
if (
  await page
    .locator("#username")
    .isVisible()
    .catch(() => false)
) {
  await page.fill("#username", process.env.DEMO_USER || "devops@nullus.io");
  await page.fill("#password", process.env.DEMO_PASS || "nullus123!");
  await page.click("#kc-login");
}
await page.waitForURL((u) => u.toString().startsWith(BASE), { timeout: 30000 });
await ctx.storageState({ path: path.join(OUT, "storage.json") });
for (const [name, p] of [
  ["templates", "/cicd/templates"],
  ["deploy", "/cicd/developer-deploy?template=egovframe-web-sample-v1"],
  ["security", "/observability/security"],
  ["list", "/cicd/list"],
]) {
  await page.goto(BASE + p);
  await page.waitForTimeout(3500);
  await page.screenshot({
    path: path.join(OUT, name + ".png"),
    fullPage: true,
  });
  const txt = (
    await page
      .locator("main")
      .innerText()
      .catch(() => "")
  )
    .replace(/\n+/g, " | ")
    .slice(0, 1800);
  const btns = await page
    .locator("main button")
    .allInnerTexts()
    .catch(() => []);
  const inputs = await page
    .locator("main input, main select, main textarea")
    .evaluateAll((els) =>
      els.map((e) =>
        [
          e.tagName,
          e.type || "",
          e.name || "",
          e.id || "",
          e.placeholder || "",
          e.getAttribute("aria-label") || "",
        ].join(":"),
      ),
    );
  console.log("=====", name, page.url());
  console.log(txt);
  console.log("BTN", JSON.stringify(btns.slice(0, 40)));
  console.log("IN", JSON.stringify(inputs.slice(0, 30)));
}
await browser.close();
