// Records Orbit's UI mock (invented data only) as video: headless, 2x, with a drawn pointer and real clicks
// and typing. Start the mock in the app repo first (bunx vite --port 1556 --strictPort). Needs ffmpeg.
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";

const URL_ = process.env.ORBIT_URL ?? "http://localhost:1556/";
const OUT = "src/assets/video";
// DRY=1 runs the story fast and writes only media/dry-*.mp4, to check it before a real recording.
const DRY = !!process.env.DRY, SPEED = DRY ? 5 : 1;

// Browsers read web video as limited range BT.709; the captured JPEGs are full range BT.601 and would play too dark.
// The lutyuv step rounds near-neutral greys to neutral; without it they turn faintly green.
const BT709 = ["-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709"];

/** `edits` change the mock's served source, as [glob, [[from, to], …]]. Each of `crops` ([x, y, w, h] in app
 * pixels) becomes its own file, as wide as `out`; "-s" is the phone's. */
export async function record({ name, query, width, height, crops = { "": [0, 0, width, height] }, out, edits = [], poster = false, init, arg, start = [width * 0.7, height * 0.7], setup, story }) {
  const tmp = `media/rec-${name}`;
  rmSync(tmp, { recursive: true, force: true });
  mkdirSync(tmp, { recursive: true });
  mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ args: ["--force-device-scale-factor=2", `--window-size=${width},${height}`] });
  const context = await browser.newContext({ viewport: null, colorScheme: "dark" });
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const p = await context.newPage();
  p.setDefaultTimeout(9000);
  p.on("dialog", (d) => d.accept()); // the app confirms a merge in a system dialog, which is not recorded
  p.on("pageerror", (e) => console.log(name, "page error:", e.message.slice(0, 160)));
  await p.addInitScript(() => {
    localStorage.setItem("theme", "dark");
    // The mock plays a scripted agent turn every 12s; block it so only this story moves.
    const every = window.setInterval.bind(window);
    window.setInterval = (f, ms, ...r) => (ms === 12000 ? 0 : every(f, ms, ...r));
    addEventListener("DOMContentLoaded", () => {
      const at = document.createElement("div");
      at.style.cssText = "position:fixed;left:0;top:0;z-index:99999;pointer-events:none;will-change:transform";
      at.innerHTML = '<i style="position:absolute;width:34px;height:34px;margin:-17px 0 0 -17px;border:1.5px solid #f4f4f5;border-radius:50%;opacity:0"></i><svg width="21" height="25" viewBox="0 0 18 22" style="position:absolute;left:-2px;top:-2px;filter:drop-shadow(0 2px 3px rgb(0 0 0/.55))"><path d="M1.5 1.5v16l4-3.6 2.8 6.4 3.3-1.5-2.8-6.2 5.6-.4z" fill="#f4f4f5" stroke="#0b0b0d" stroke-width="1.3" stroke-linejoin="round"/></svg>';
      document.documentElement.append(at);
      addEventListener("mousemove", (e) => { at.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; }, true);
      addEventListener("mousedown", () => at.firstChild.animate([{ opacity: .8, transform: "scale(.3)" }, { opacity: 0, transform: "scale(1)" }], 420), true);
    });
  });
  if (init) await p.addInitScript(init, arg);
  for (const [glob, list] of edits) await p.route(glob, async (route) => {
    const r = await route.fetch();
    let body = await r.text();
    for (const [from, to] of list) {
      const next = typeof from === "string" ? body.replaceAll(from, () => to) : body.replace(from, to);
      if (next === body) { console.error(`${name}: the mock no longer contains ${from}`); process.exit(1); }
      body = next;
    }
    await route.fulfill({ response: r, body });
  });

  const wait = (ms) => p.waitForTimeout(ms / SPEED);
  let pos = start;
  const go = async (x, y, ms = 750) => {
    const [x0, y0] = pos, t0 = Date.now();
    for (let k = 0; k < 1;) {
      k = Math.min(1, ((Date.now() - t0) * SPEED) / ms);
      const e = k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
      await p.mouse.move(x0 + (x - x0) * e, y0 + (y - y0) * e);
      await wait(8);
    }
    pos = [x, y];
  };
  const press = async () => { await p.mouse.down(); await wait(70); await p.mouse.up(); };
  const over = async (l, fx = .5, ms) => { const b = await l.boundingBox(); if (!b) throw new Error(`not on screen: ${l}`); await go(b.x + b.width * fx, b.y + b.height * .55, ms); };
  const click = async (l, fx, ms) => { await l.waitFor(); await over(l, fx, ms); await wait(240); await press(); };
  const type = (s, delay = 38) => p.keyboard.type(s, { delay: delay / SPEED });

  await p.goto(URL_ + query);
  await wait(2500);
  /** A smooth wheel turn of `dy` app px over `ms`. */
  const scroll = async (dy, ms = 900) => {
    for (let t0 = Date.now(), done = 0, k = 0; k < 1;) {
      k = Math.min(1, ((Date.now() - t0) * SPEED) / ms);
      const at = Math.round(dy * (k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2));
      if (at !== done) await p.mouse.wheel(0, at - done);
      done = at;
      await wait(8);
    }
  };
  const tools = { p, wait, go, over, click, press, type, scroll };
  await setup?.(tools);
  await p.mouse.move(...pos);

  const frames = [], marks = [];
  const cdp = await context.newCDPSession(p);
  cdp.on("Page.screencastFrame", (e) => {
    frames.push(e.metadata.timestamp);
    writeFileSync(`${tmp}/${String(frames.length).padStart(5, "0")}.jpg`, Buffer.from(e.data, "base64"));
    cdp.send("Page.screencastFrameAck", { sessionId: e.sessionId }).catch(() => {});
  });
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 92, maxWidth: width * 2, maxHeight: height * 2 });
  await p.mouse.move(pos[0] + 1, pos[1]);
  await wait(300);
  const t0 = Date.now() / 1000;
  const mark = (key) => { marks.push([key, +(Date.now() / 1000 - t0).toFixed(2)]); console.log(name, ...marks.at(-1)); };
  let failed = false;
  try { await story({ ...tools, mark }); } catch (e) {
    failed = true;
    await p.screenshot({ path: `media/error-${name}.png` });
    console.error(name, String(e).slice(0, 500));
  }
  const end = Date.now() / 1000;
  await cdp.send("Page.stopScreencast");
  await browser.close();

  const file = (i) => `${String(i + 1).padStart(5, "0")}.jpg`;
  writeFileSync(`${tmp}/list.txt`, frames.map((t, i) => `file '${file(i)}'\nduration ${Math.max(.001, (frames[i + 1] ?? end) - t).toFixed(4)}`).join("\n") + `\nfile '${file(frames.length - 1)}'\n`);
  const length = +(end - t0).toFixed(1);
  for (const [suffix, crop] of Object.entries(crops)) {
    const [x, y, w, h] = crop.map((n) => Math.round(n * 2));
    const width2 = Math.min(out, w) & ~1, height2 = Math.round(width2 * h / w / 2) * 2;
    const to = failed || DRY ? `media/${DRY ? "dry" : "error"}-${name}${suffix}.mp4` : `${OUT}/${name}${suffix}.mp4`;
    execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", `${tmp}/list.txt`, "-ss", (t0 - frames[0]).toFixed(3), "-vf", `fps=30,crop=${w}:${h}:${x}:${y},scale=${width2}:${height2}:in_range=pc:in_color_matrix=bt601:out_range=tv:out_color_matrix=bt709:flags=lanczos+accurate_rnd+full_chroma_int,format=yuv420p,lutyuv=v='if(eq(val,127),128,val)'`, ...BT709, "-c:v", "libx264", "-preset", DRY ? "ultrafast" : "medium", "-crf", "21", "-tune", "animation", "-chromaoffset", "-4", "-movflags", "+faststart", "-an", to], { stdio: "inherit" });
    if (!failed && !DRY && poster) execFileSync("ffmpeg", ["-v", "error", "-y", "-i", to, "-frames:v", "1", `${OUT}/${name}${suffix}-poster.png`], { stdio: "inherit" });
  }
  rmSync(tmp, { recursive: true, force: true });
  console.log(name, failed ? "FAILED" : "done", `${length}s`);
  if (failed) process.exitCode = 1;
  return { length, marks: Object.fromEntries(marks) };
}
