// 시연 녹화 공용 도구: 고화질 스크린캐스트, 화면 커서, 이벤트 기록
import fs from "node:fs";
import path from "node:path";

export const BASE = "http://localhost:5173";
export const API = "http://localhost:8090/api/v1";
export const VIEWPORT = { width: 1440, height: 810 };
export const STACK_DOMAIN =
  process.env.DEMO_DOMAIN || "nullus-devsecops.internal";
// /etc/hosts 를 고치지 않고(sudo 불필요) 녹화용 브라우저만 스택 도구 주소를 로컬 게이트웨이로 보낸다.
// keycloak.nullus.local 은 이미 /etc/hosts 에 있어 그대로 둔다.
export const LAUNCH = {
  headless: true,
  args: [`--host-resolver-rules=MAP *.${STACK_DOMAIN} 127.0.0.1`],
};

// 모든 문서(포털, Keycloak, 도구)에 들어가는 가짜 커서와 클릭 물결.
// headless 스크린캐스트에는 마우스가 찍히지 않아서 페이지에 직접 그린다.
export const CURSOR_SCRIPT = () => {
  const install = () => {
    if (document.getElementById("__demo_cursor")) return;
    const c = document.createElement("div");
    c.id = "__demo_cursor";
    c.style.cssText =
      "position:fixed;left:-60px;top:-60px;width:26px;height:26px;z-index:2147483647;pointer-events:none;";
    c.innerHTML =
      '<svg width="26" height="26" viewBox="0 0 24 24"><path d="M4 2.5l6.8 18.2 2.6-7.4 7.4-2.6z" fill="#ffffff" stroke="#111111" stroke-width="1.6" stroke-linejoin="round"/></svg>';
    const r = document.createElement("div");
    r.id = "__demo_ripple";
    r.style.cssText =
      "position:fixed;left:-60px;top:-60px;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;border:4px solid #D9622B;opacity:0;z-index:2147483646;pointer-events:none;";
    document.documentElement.appendChild(r);
    document.documentElement.appendChild(c);
    addEventListener(
      "mousemove",
      (e) => {
        c.style.left = e.clientX + "px";
        c.style.top = e.clientY + "px";
      },
      true,
    );
    addEventListener(
      "mousedown",
      (e) => {
        r.style.transition = "none";
        r.style.left = e.clientX + "px";
        r.style.top = e.clientY + "px";
        r.style.opacity = "1";
        r.style.transform = "scale(0.4)";
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            r.style.transition = "opacity .6s ease-out, transform .6s ease-out";
            r.style.opacity = "0";
            r.style.transform = "scale(1.5)";
          }),
        );
      },
      true,
    );
  };
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", install);
  else install();
  try {
    localStorage.setItem("nullus-locale", "ko");
  } catch {}
};

export function recorder(outDir) {
  fs.mkdirSync(path.join(outDir, "frames"), { recursive: true });
  const ev = path.join(outDir, "events.jsonl");
  const fr = path.join(outDir, "frames.jsonl");
  const log = (type, extra = {}) => {
    const e = { t: Date.now() / 1000, type, ...extra };
    fs.appendFileSync(ev, JSON.stringify(e) + "\n");
    console.log(
      new Date().toISOString().slice(11, 19),
      type,
      extra.text ?? extra.note ?? "",
    );
  };
  let n = 0;
  async function startCast(page) {
    const cdp = await page.context().newCDPSession(page);
    cdp.on("Page.screencastFrame", async ({ data, metadata, sessionId }) => {
      const f = path.join("frames", String(n++).padStart(6, "0") + ".jpg");
      fs.writeFileSync(path.join(outDir, f), Buffer.from(data, "base64"));
      fs.appendFileSync(
        fr,
        JSON.stringify({ f, t: metadata.timestamp }) + "\n",
      );
      try {
        await cdp.send("Page.screencastFrameAck", { sessionId });
      } catch {}
    });
    await cdp.send("Page.startScreencast", {
      format: "jpeg",
      quality: 92,
      maxWidth: 1920,
      maxHeight: 1080,
      everyNthFrame: 1,
    });
    return cdp;
  }
  return { log, startCast };
}

// 사람 손처럼 움직이는 마우스 조작
export function hands(page) {
  let mx = VIEWPORT.width / 2,
    my = VIEWPORT.height / 2;
  const moveTo = async (x, y, ms = 650) => {
    const steps = Math.max(10, Math.round(ms / 16));
    await page.mouse.move(x, y, { steps });
    mx = x;
    my = y;
  };
  const wake = async () => {
    await page.mouse.move(mx + 1, my + 1);
    await page.mouse.move(mx, my);
  };
  const click = async (loc, { pause = 350, ms = 650 } = {}) => {
    await loc.scrollIntoViewIfNeeded();
    const b = await loc.boundingBox();
    if (!b) throw new Error("보이지 않는 요소");
    await moveTo(b.x + b.width / 2, b.y + b.height / 2, ms);
    await page.waitForTimeout(pause);
    await page.mouse.down();
    await page.mouse.up();
  };
  const type = async (loc, text, { clear = false, delay = 55 } = {}) => {
    await click(loc);
    // 지우지 않고 전체 선택 후 덮어쓴다. 스택 이름을 빈 값으로 만들면 접근 도메인이
    // '.internal' 에 고정되는 문제(stack-config-store setStackName)를 피한다.
    if (clear) await page.keyboard.press("Meta+A");
    await page.keyboard.type(text, { delay });
  };
  const hover = async (loc, ms = 650) => {
    await loc.scrollIntoViewIfNeeded();
    const b = await loc.boundingBox();
    if (b) await moveTo(b.x + b.width / 2, b.y + b.height / 2, ms);
  };
  return { moveTo, click, type, hover, wake };
}

export async function stackStatus(id) {
  const r = await fetch(`${API}/stacks/${id}/status`);
  if (!r.ok) return { state: "http_" + r.status };
  const b = await r.json();
  return b.data ?? b;
}
