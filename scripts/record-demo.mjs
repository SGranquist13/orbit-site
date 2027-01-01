// Records the home page's demo video: one task in Orbit's UI mock (invented data only), from typing it to a
// draft pull request, in one take. Headless, at 2x. Start the mock in the app repo
// (bunx vite --port 1556 --strictPort), then: node scripts/record-demo.mjs   (needs ffmpeg)
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";

const BASE = process.env.ORBIT_URL ?? "http://localhost:1556/";
const TMP = "media/demo-frames", W = 1200, H = 600;
rmSync(TMP, { recursive: true, force: true });
mkdirSync(TMP, { recursive: true });
mkdirSync("src/assets/video", { recursive: true });

const before = `import { db } from "../db";
import { newToken } from "../lib/token";

const INVITE_TTL = 60 * 60 * 1000;

export async function createInvite(orgId: string, email: string) {
  const expiresAt = Date.now() + INVITE_TTL;
  return db.invites.insert({ orgId, email, token: newToken(), expiresAt });
}

export function isExpired(invite: { expiresAt: number }, now = Date.now()) {
  return invite.expiresAt <= now;
}
`;
const after = before.replace("const INVITE_TTL = 60", "/** Invite links last seven days. */\nconst INVITE_TTL = 7 * 24 * 60");
const test = `import { afterEach, describe, expect, setSystemTime, test } from "bun:test";
import { createInvite, isExpired } from "./create";

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const START = new Date("2026-01-05T09:00:00Z");

afterEach(() => setSystemTime());

describe("invite expiry", () => {
  test("a new invite lasts seven days", async () => {
    setSystemTime(START);
    const invite = await createInvite("org_1", "maya@northwind.dev");
    expect(invite.expiresAt - START.getTime()).toBe(7 * DAY);
  });

  test("it still works after an hour", async () => {
    setSystemTime(START);
    const invite = await createInvite("org_1", "maya@northwind.dev");
    expect(isExpired(invite, START.getTime() + HOUR)).toBe(false);
  });

  test("it still works on the last day", async () => {
    setSystemTime(START);
    const invite = await createInvite("org_1", "maya@northwind.dev");
    expect(isExpired(invite, START.getTime() + 7 * DAY - 1)).toBe(false);
  });

  test("it stops working after seven days", async () => {
    setSystemTime(START);
    const invite = await createInvite("org_1", "maya@northwind.dev");
    expect(isExpired(invite, START.getTime() + 7 * DAY)).toBe(true);
  });
});
`;
const count = (s) => s.split("\n").length - 1;
const review = `if (/^\\s*review this/i.test(text)) return {
    tools: [
      ["Read", { file_path: "src/invites/create.ts" }, "…"],
      ["Read", { file_path: "src/invites/expiry.test.ts" }, "…"],
      ["Grep", { pattern: "INVITE_TTL" }, "src/invites/create.ts:5"],
    ],
    reply: "Nothing blocking. One low finding.\\n\\n- Low: links already sent keep their one-hour expiry. Only new invites last seven days.\\n\\nThe change matches the task, and the new test covers the expiry. I changed no files.",
  };
  if (/invite/i.test(text))`;

// Changes to the mock's demo data. Checks after every turn are switched on (off by default in the app), and
// the agent works at a pace people can follow.
const edits = [
  ["**/lib/mock.ts*", [
    ['turnChecks: "off"', 'turnChecks: "report"'],
    ["!mockCheckTurns.get(workspaceId)", "false"],
    ["launchSend(w.id, text,", "(mockCheckPending.add(w.id), launchSend)(w.id, text,"],
    ["mockCheckPending.add(id);", ""],
    ["emitAgentEvent(workspaceId, mockPlan(0));", "return;"],
    [/setTimeout\(\(\) => emitAgentEvent\(workspaceId, \{\s*type: "checks",([\s\S]*?)\}\), 0\)/, 'emitAgentEvent(workspaceId, { type: "checks", status: "running", command: "bun test", tail: null, attempt: 0, max: 2, durationMs: null }), setTimeout(() => emitAgentEvent(workspaceId, { type: "checks",$1}), 2600)'],
    ['command: "npm test"', 'command: "bun test"'],
    [/durationMs: 12(e3|000)/g, "durationMs: 2600"],
  ]],
  ["**/lib/mock-launch.ts*", [
    ['CHANGES[heroId ?? ""]', "CHANGES[id]"],
    [/(number: HERO_PR,[\s\S]{0,400}?checks:\s*)\{[\s\S]*?\}/, "$1{ passed: 4, failed: 0, pending: 3, failing: [] }"],
    ["additions: 38,", `additions: ${count(test)},`],
    ["if (/invite/i.test(text))", review],
    ["t + 450", "t + 800"], ["t += 700", "t += 1050"],
  ]],
  ["**/lib/review/mock.ts*", [
    [/files: \[\s*\{\s*path: "README\.md"[\s\S]*?logo\.png"[\s\S]*?\}\s*\]/, `files: [{ path: "src/invites/create.ts", additions: 2, deletions: 1, untracked: false }, { path: "src/invites/expiry.test.ts", additions: ${count(test)}, deletions: 0, untracked: true }]`],
  ]],
  ["**/lib/code/mock.ts*", [
    [/const seed(: [^=]+)? = \{/, `const seed = { "src/invites/create.ts": ${JSON.stringify(after)}, "src/invites/expiry.test.ts": ${JSON.stringify(test)},`],
    ["new Map(Object.entries(seed))", `new Map(Object.entries({ ...seed, "src/invites/create.ts": ${JSON.stringify(before)} }))`],
  ]],
];

const browser = await chromium.launch({ args: ["--force-device-scale-factor=2", `--window-size=${W},${H}`] });
const context = await browser.newContext({ viewport: null, colorScheme: "dark" });
const p = await context.newPage();
p.setDefaultTimeout(12000);
await p.addInitScript(() => {
  localStorage.setItem("theme", "dark");
  // The mock plays a scripted agent turn every 12s; block it so only this task moves.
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
for (const [glob, list] of edits) await p.route(glob, async (route) => {
  const r = await route.fetch();
  let body = await r.text();
  for (const [from, to] of list) {
    const next = typeof from === "string" ? body.replaceAll(from, () => to) : body.replace(from, to);
    if (next === body && !body.includes(to)) throw new Error(`record: the mock no longer contains ${from}`);
    body = next;
  }
  await route.fulfill({ response: r, body });
});
const wait = (ms) => p.waitForTimeout(ms);
let pos = [860, 470];
const go = async (x, y, ms = 750) => {
  const [x0, y0] = pos, t0 = Date.now();
  for (let k = 0; k < 1;) {
    k = Math.min(1, (Date.now() - t0) / ms);
    const e = k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
    await p.mouse.move(x0 + (x - x0) * e, y0 + (y - y0) * e);
    await wait(8);
  }
  pos = [x, y];
};
const click = async (l, fx = .5, ms) => {
  const b = await l.boundingBox();
  await go(b.x + b.width * fx, b.y + b.height * .55, ms);
  await wait(260);
  await p.mouse.down(); await wait(70); await p.mouse.up();
};
const type = (s) => p.keyboard.type(s, { delay: 42 });

await p.goto(`${BASE}?seed=launch&ws=w3`);
await wait(3000);
await p.keyboard.press("Control+n");
await wait(1200);
await p.mouse.move(...pos);

const frames = [], marks = [];
const cdp = await context.newCDPSession(p);
cdp.on("Page.screencastFrame", (e) => {
  frames.push(e.metadata.timestamp);
  writeFileSync(`${TMP}/${String(frames.length).padStart(5, "0")}.jpg`, Buffer.from(e.data, "base64"));
  cdp.send("Page.screencastFrameAck", { sessionId: e.sessionId }).catch(() => {});
});
await cdp.send("Page.startScreencast", { format: "jpeg", quality: 92, maxWidth: W * 2, maxHeight: H * 2 });
await p.mouse.move(pos[0] + 1, pos[1]);
await wait(300);
const t0 = Date.now() / 1000;
const mark = (name) => { marks.push([name, +(Date.now() / 1000 - t0).toFixed(2)]); console.log(...marks.at(-1)); };
const message = p.locator("main textarea, textarea").last();

try {
  mark("task");
  await wait(700);
  await click(p.getByPlaceholder("Describe the task in your own words"), .3);
  await type("Invite links expire after an hour. Make it seven days.");
  await wait(600);
  await click(p.getByRole("button", { name: "Start", exact: true }));
  mark("work");
  await wait(300);
  await go(1120, 330, 900);
  await p.locator('[data-checks="running"]').waitFor({ timeout: 20000 });
  mark("check");
  await p.locator('[data-checks="passed"]').waitFor();
  await wait(1500);
  mark("review");
  await click(p.locator("[data-chat-options]"));
  await wait(700);
  await click(p.locator('[data-profile="shipkit:reviewer"]'), .3);
  await wait(900);
  await click(message, .2);
  await type("Review this change before I ship it.");
  await wait(350);
  await p.keyboard.press("Enter");
  await go(1120, 330, 900);
  await p.getByText("I changed no files").waitFor({ timeout: 20000 });
  await wait(3400);
  mark("changes");
  await click(p.getByRole("button", { name: /^Changes/ }).first());
  await wait(3000);
  await click(p.getByText("expiry.test.ts").first());
  await wait(1700);
  await click(p.getByRole("button", { name: /Mark reviewed|Remember this state/ }).first());
  await wait(1100);
  mark("ship");
  await click(p.getByText("Invite links expire", { exact: false }).first());
  await wait(900);
  await click(p.locator("[data-profile-trigger]"));
  await wait(600);
  await click(p.locator('[data-profile="shipkit:builder"]'), .3);
  await wait(800);
  await click(p.getByRole("button", { name: /^Ship/ }).first());
  await wait(900);
  await click(p.getByRole("button", { name: /Ship: commit/ }));
  await go(820, 540, 900);
  await p.getByText("Opened draft PR").last().waitFor({ timeout: 20000 });
  await wait(4200);
} catch (e) {
  await p.screenshot({ path: "media/demo-error.png" });
  console.error(String(e).slice(0, 600));
  process.exitCode = 1;
}
const end = Date.now() / 1000;
await cdp.send("Page.stopScreencast");
await browser.close();

const list = frames.map((t, i) => `file '${String(i + 1).padStart(5, "0")}.jpg'\nduration ${Math.max(.001, (frames[i + 1] ?? end) - t).toFixed(4)}`);
writeFileSync(`${TMP}/list.txt`, list.join("\n") + `\nfile '${String(frames.length).padStart(5, "0")}.jpg'\n`);
const lead = t0 - frames[0];
writeFileSync("src/data/demo-video.json", JSON.stringify({ length: +(end - t0).toFixed(1), marks: Object.fromEntries(marks) }, null, 2) + "\n");
console.log(frames.length, "frames,", (end - t0).toFixed(1), "s, lead", lead.toFixed(2));
execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", `${TMP}/list.txt`, "-ss", lead.toFixed(3), "-vf", "fps=30,scale=2000:1000:flags=lanczos,format=yuv420p", "-c:v", "libx264", "-preset", "slow", "-crf", "21", "-tune", "animation", "-movflags", "+faststart", "-an", "src/assets/video/orbit-demo.mp4"], { stdio: "inherit" });
// The picture shown before it plays.
execFileSync("ffmpeg", ["-v", "error", "-y", "-i", "src/assets/video/orbit-demo.mp4", "-frames:v", "1", "src/assets/video/orbit-demo-poster.png"], { stdio: "inherit" });
