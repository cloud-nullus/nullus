"""시연 영상 합성: 스크린캐스트 프레임 + 자막 + 실제 경과 시간 + 빨리 감기 표시 → MP4

사용법:
  python assemble.py <출력.mp4> <글꼴 폴더> <구간 폴더> [<구간 폴더> ...]

구간 폴더에는 record-*.mjs 가 남긴 frames.jsonl, events.jsonl, frames/ 가 있다.
- caption 이벤트: 화면 아래 자막
- deploy_click ~ 구간 끝: 오른쪽 위에 '설치 경과 mm:ss'(실제 시각 기준)
- wait_start ~ wait_end: 빨리 감기(약 WAIT_TARGET 초로 압축), '×N 빠르게' 표시
- 그 밖의 구간은 SPEED 배속(기본 1.0), 페이지가 뜨기 전 빈 화면은 잘라 냄
- cut_start ~ cut_end: 잘라 냄(화면 밖 준비 작업)
"""
import bisect
import json
import os
import subprocess
import sys

from PIL import Image, ImageDraw, ImageFont, ImageStat

OUT, FONTS, SEGS = sys.argv[1], sys.argv[2], sys.argv[3:]
W, H, FPS = 1920, 1080, 30
WAIT_TARGET = float(os.environ.get("WAIT_TARGET", "12"))
SPEED = float(os.environ.get("SPEED", "1.0"))  # 화면 조작 구간 재생 배속
FFMPEG = os.environ.get("FFMPEG", "ffmpeg")
BOLD = os.path.join(FONTS, "NotoSansKR-Bold.otf")
MED = os.path.join(FONTS, "NotoSansKR-Medium.otf")
F_CAP = ImageFont.truetype(BOLD, 36)
F_TIM = ImageFont.truetype(BOLD, 30)
F_SUB = ImageFont.truetype(MED, 22)
NAVY, ORANGE = (15, 33, 71), (217, 98, 43)


def load(seg):
    frames = [json.loads(l) for l in open(os.path.join(seg, "frames.jsonl"))]
    events = [json.loads(l) for l in open(os.path.join(seg, "events.jsonl"))]
    times = [f["t"] for f in frames]
    files = [os.path.join(seg, f["f"]) for f in frames]
    ev = {}
    for e in events:
        ev.setdefault(e["type"], []).append(e)
    t_start = ev["start"][0]["t"] if "start" in ev else times[0]
    t_end = (ev.get("end") or ev.get("error") or [{"t": times[-1]}])[-1]["t"]
    t_end = min(t_end, times[-1] + 2.0)
    # 원본 시각 → 재생 속도 구간
    pieces = []  # (a, b, speed)
    marks = []
    wait = None
    if "wait_start" in ev and "wait_end" in ev:
        a, b = ev["wait_start"][0]["t"] + 4.0, ev["wait_end"][0]["t"] - 1.0
        if b - a > WAIT_TARGET:
            marks.append((a, b, (b - a) / WAIT_TARGET))
            wait = (a, b)
    for cs, ce in zip(ev.get("cut_start", []), ev.get("cut_end", [])):
        marks.append((cs["t"], ce["t"], None))
    # 페이지가 그려지기 전의 빈 화면(한 가지 색)은 잘라 낸다. 대기 구간은 보지 않는다.
    run = None
    for t, f in zip(times, files):
        if t < t_start or t > t_end or (wait and wait[0] <= t <= wait[1]):
            continue
        im = Image.open(f)
        im.draft("RGB", (180, 101))
        blank = ImageStat.Stat(im.convert("L")).stddev[0] < 4
        if blank and run is None:
            run = t
        elif not blank and run is not None:
            marks.append((run + (0.0 if run <= t_start + 0.05 else 0.1), t, None))
            run = None
    marks.sort()
    cur = t_start
    for a, b, sp in marks:
        a = max(a, cur)
        if a > cur:
            pieces.append((cur, a, SPEED))
        if sp is not None and b > a:
            pieces.append((a, b, sp))
        cur = max(cur, b)
    if t_end > cur:
        pieces.append((cur, t_end, SPEED))
    caps = [(e["t"], e["text"]) for e in ev.get("caption", [])]
    deploy = ev["deploy_click"][0]["t"] if "deploy_click" in ev else None
    clock_label = ev["deploy_click"][0].get("label", "설치 경과") if deploy else None
    clock_end = ev["clock_end"][0]["t"] if "clock_end" in ev else None  # 이 뒤로는 시계를 감춘다
    done = ev["wait_end"][0]["t"] if "wait_end" in ev else None
    if deploy and done:
        # 완료 자막에 실제 걸린 시간을 붙이고, 경과 시계는 완료 시각에 멈춘다
        m, s_ = divmod(int(done - deploy), 60)
        caps = [(t, f"{c} · 실제 걸린 시간 {m}분 {s_}초" if c.strip() == "③ 설치 완료" else c) for t, c in caps]
    return dict(times=times, files=files, pieces=pieces, caps=caps, deploy=deploy, done=done,
                clock_label=clock_label, clock_end=clock_end)


def rounded(draw, box, r, fill):
    draw.rounded_rectangle(box, radius=r, fill=fill)


def overlay(img, caption, cap_alpha, elapsed, speed, clock_label="설치 경과"):
    o = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(o)
    if caption:
        tw = d.textlength(caption, font=F_CAP)
        bw, bh = tw + 64, 74
        x0, y0 = (W - bw) / 2, H - 46 - bh
        d.rounded_rectangle((x0, y0, x0 + bw, y0 + bh), radius=16, fill=NAVY + (int(232 * cap_alpha),),
                            outline=(43, 98, 240, int(255 * cap_alpha)), width=3)
        d.text((W / 2, y0 + bh / 2 - 2), caption, font=F_CAP, fill=(255, 255, 255, int(255 * cap_alpha)), anchor="mm")
    if elapsed is not None:
        m, s = divmod(int(elapsed), 60)
        label = f"{clock_label}  {m:02d}:{s:02d}"
        tw = d.textlength(label, font=F_TIM)
        bw = tw + 44
        x1, y0 = W - 36, 96
        rounded(d, (x1 - bw, y0, x1, y0 + 58), 14, ORANGE + (240,))
        d.text((x1 - bw / 2, y0 + 29), label, font=F_TIM, fill="white", anchor="mm")
        sub = f"▶▶ {speed:.0f}배 빠르게 재생 · 시간은 실제 경과" if speed and speed > 2.0 else "실제 경과 시간"
        sw = d.textlength(sub, font=F_SUB)
        rounded(d, (x1 - sw - 28, y0 + 66, x1, y0 + 104), 10, NAVY + (220,))
        d.text((x1 - (sw + 28) / 2, y0 + 85), sub, font=F_SUB, fill="white", anchor="mm")
    img.alpha_composite(o)
    return img


def frames_of(seg):
    """구간 하나를 출력 프레임(RGB 바이트)으로 펼친다."""
    times, files = seg["times"], seg["files"]
    cache = {}
    for a, b, sp in seg["pieces"]:
        n = max(1, int(round((b - a) / sp * FPS)))
        for i in range(n):
            t = a + (i / FPS) * sp
            k = max(0, bisect.bisect_right(times, t) - 1)
            f = files[k]
            if f not in cache:
                cache.clear()
                cache[f] = Image.open(f).convert("RGBA").resize((W, H), Image.LANCZOS)
            img = cache[f].copy()
            ci = bisect.bisect_right([c[0] for c in seg["caps"]], t) - 1
            caption, alpha = None, 1.0
            if ci >= 0:
                caption = seg["caps"][ci][1]
                alpha = min(1.0, (t - seg["caps"][ci][0]) / 0.3) if sp <= 2.0 else 1.0
            elapsed = None
            if seg["deploy"] and t >= seg["deploy"] and not (seg["clock_end"] and t >= seg["clock_end"]):
                elapsed = (min(t, seg["done"]) if seg["done"] else t) - seg["deploy"]
            yield overlay(img, caption, alpha, elapsed, sp, seg["clock_label"] or "설치 경과").convert("RGB")


def timeline(segs):
    """자막이 영상의 몇 초에 나오는지 출력한다(구성안 표용)."""
    base = 0.0
    for seg in segs:
        for ct, text in seg["caps"]:
            out = base
            for a, b, sp in seg["pieces"]:
                if ct >= b:
                    out += (b - a) / sp
                elif ct > a:
                    out += (ct - a) / sp
                    break
                else:
                    break
            print(f"{int(out // 60)}:{out % 60:04.1f}  {text}")
        base += sum((b - a) / sp for a, b, sp in seg["pieces"])


def main():
    segs = [load(s) for s in SEGS]
    if os.environ.get("TIMELINE"):
        timeline(segs)
        return
    proc = subprocess.Popen([FFMPEG, "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
                             "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "slow", "-crf", "20",
                             "-pix_fmt", "yuv420p", "-movflags", "+faststart", OUT], stdin=subprocess.PIPE)
    total = 0
    prev_tail = None
    for si, seg in enumerate(segs):
        for j, fr in enumerate(frames_of(seg)):
            if prev_tail is not None and j < 12:  # 구간 사이 0.4초 겹쳐 넘기기
                fr = Image.blend(prev_tail, fr, (j + 1) / 13)
            proc.stdin.write(fr.tobytes())
            total += 1
            last = fr
        prev_tail = last
        print(f"segment {si}: pieces={[(round(b - a, 1), round(sp, 1)) for a, b, sp in seg['pieces']]}")
    proc.stdin.close()
    proc.wait()
    print(f"wrote {OUT}: {total} frames, {total / FPS:.1f}s")


main()
