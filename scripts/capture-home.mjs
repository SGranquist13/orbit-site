// States for the home page's windows and cursor demos, from Orbit's UI mock (invented data only), at 2x, headless.
// Start the mock in the app repo (bunx vite --port 1556 --strictPort), then:
//   node scripts/capture-home.mjs && python scripts/build-home-shots.py
import { chromium } from "playwright";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const BASE = process.env.ORBIT_URL ?? "http://localhost:1556/";
const OUT = "media/home";
mkdirSync(OUT, { recursive: true });
// Name jobs to redo only those: node scripts/capture-home.mjs approval
const only = process.argv.slice(2);
const boxes = only.length && existsSync(`${OUT}/boxes.json`) ? JSON.parse(readFileSync(`${OUT}/boxes.json`, "utf8")) : {};
const wait = (p, ms) => p.waitForTimeout(ms);
const press = async (p, k) => { await p.keyboard.press(k); await wait(p, 600); };

// The hero story needs a few changes to the mock's demo data: checks after every turn switched on
// (off by default in the app), shown running before they pass, the new chat given its changed files,
// and the new pull request's CI still running.
const story = [
  ["**/lib/mock.ts*", [
    ['turnChecks: "off"', 'turnChecks: "report"'],
    ["!mockCheckTurns.get(workspaceId)", "false"],
    ["launchSend(w.id, text,", "(mockCheckPending.add(w.id), launchSend)(w.id, text,"],
    ['command: "npm test"', 'command: "bun test"'],
    [/setTimeout\(\(\) => emitAgentEvent\(workspaceId, \{\s*type: "checks",([\s\S]*?)\}\), 0\)/, 'emitAgentEvent(workspaceId, { type: "checks", status: "running", command: "bun test", tail: null, attempt: 0, max: 2, durationMs: null }), setTimeout(() => emitAgentEvent(workspaceId, { type: "checks",$1}), 4000)'],
    [" This is a mock reply.", ""],
  ]],
  ["**/lib/mock-launch.ts*", [
    ['CHANGES[heroId ?? ""]', "CHANGES[id]"],
    [/(number: HERO_PR,[\s\S]{0,400}?checks:\s*)\{[\s\S]*?\}/, "$1{ passed: 4, failed: 0, pending: 3, failing: [] }"],
  ]],
];

const browser = await chromium.launch();
async function open(query, width, height, patches) {
  const c = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, colorScheme: "dark", reducedMotion: "reduce" });
  await c.grantPermissions(["clipboard-read", "clipboard-write"]);
  const p = await c.newPage();
  p.setDefaultTimeout(8000);
  // The mock plays a scripted agent turn every 12s; block it so states stay still.
  await p.addInitScript(() => {
    localStorage.setItem("theme", "dark");
    const every = window.setInterval.bind(window);
    window.setInterval = (f, ms, ...r) => (ms === 12000 ? 0 : every(f, ms, ...r));
  });
  // The mock signs its own replies; leave that note out of the pictures.
  const edits = patches ?? [["**/lib/mock.ts*", [[" This is a mock reply.", ""]]]];
  for (const [glob, list] of edits) {
    await p.route(glob, async (route) => {
      const r = await route.fetch();
      let body = await r.text();
      for (const [from, to] of list) {
        const next = typeof from === "string" ? body.replaceAll(from, to) : body.replace(from, to);
        if (next === body && from !== " This is a mock reply.") throw new Error(`capture: the mock no longer contains ${from}`);
        body = next;
      }
      await route.fulfill({ response: r, body });
    });
  }
  await p.goto(BASE + query);
  await wait(p, 3000);
  return p;
}
// A screenshot with the real mouse parked out of the way, so no accidental hover.
const snap = async (p, name, hover) => {
  if (hover) await hover.hover();
  else await p.mouse.move(1, p.viewportSize().height - 1);
  await wait(p, 250);
  await p.screenshot({ path: `${OUT}/${name}.png` });
};
const box = async (locator, name) => { boxes[name] = await locator.boundingBox(); };

// The dialog's card: the first ancestor of its heading that has rounded corners.
const card = async (p, heading, name) => {
  boxes[name] = await p.getByText(heading).last().evaluate((el) => {
    while (el && !(parseFloat(getComputedStyle(el).borderRadius) >= 6 && el.getBoundingClientRect().height > 150)) el = el.parentElement;
    const r = el.getBoundingClientRect();
    return { x: r.x, y: r.y, width: r.width, height: r.height };
  });
};

const jobs = {
  // The hero's story: a new chat, one task, the agent's answer, Orbit's check run, then Ship.
  async hero() {
    const p = await open("?seed=launch&ws=w3", 1200, 600, story);
    await press(p, "Control+n");
    await wait(p, 800);
    const input = p.getByPlaceholder("Describe the task in your own words");
    await snap(p, "hero-0");
    await box(input, "hero-input");
    await input.click();
    await p.keyboard.type("Invite links expire after an hour.");
    await snap(p, "hero-1");
    await p.keyboard.type(" Make it seven days.");
    const start = p.getByRole("button", { name: "Start", exact: true });
    await box(start, "hero-start");
    await snap(p, "hero-2", start);
    await start.click();
    await wait(p, 1000);
    await snap(p, "hero-3");
    await p.locator('[data-checks="running"]').waitFor({ timeout: 20000 });
    await snap(p, "hero-4");
    await p.locator('[data-checks="passed"]').waitFor({ timeout: 20000 });
    await wait(p, 600);
    const ship = p.getByRole("button", { name: /^Ship/ }).first();
    await box(ship, "hero-ship");
    await snap(p, "hero-5");
    await ship.click();
    await wait(p, 900);
    const go = p.getByRole("button", { name: /Ship: commit/ });
    await box(go, "hero-go");
    await snap(p, "hero-6");
    await snap(p, "hero-7", go);
    await go.click();
    await wait(p, 8000);
    await snap(p, "hero-8");
  },
  // The phone's still: the same state at the app's smallest width, where the chat wraps narrowly.
  async heroPhone() {
    const p = await open("?seed=launch&ws=w3", 960, 640, story);
    await press(p, "Control+n");
    await wait(p, 800);
    await p.getByPlaceholder("Describe the task in your own words").fill("Invite links expire after an hour. Make it seven days.");
    await press(p, "Control+Enter");
    await p.locator('[data-checks="passed"]').waitFor({ timeout: 20000 });
    await wait(p, 800);
    await press(p, "Control+Shift+G");
    await wait(p, 900);
    await box(p.locator('[data-checks="passed"]'), "phone-checks");
    await snap(p, "hero-phone");
  },
  async toolbox() {
    const p = await open("?seed=launch&ws=w1&toolbox", 1040, 720);
    await p.getByText("Agent Toolbox").first().click();
    await p.getByText("Plan ready").first().click();
    await wait(p, 900);
    const go = p.getByRole("button", { name: "Implement plan" });
    await snap(p, "toolbox-0");
    await box(go, "toolbox-go");
    await snap(p, "toolbox-1", go);
    await go.click();
    await p.mouse.move(1, 719);
    for (const [n, ms] of [[2, 200], [3, 1500], [4, 3800], [5, 9000]]) {
      await wait(p, ms);
      await p.screenshot({ path: `${OUT}/toolbox-${n}.png` });
    }
  },
  async record() {
    const p = await open("?seed=launch&ws=w2", 960, 640);
    await press(p, "Control+Shift+P");
    await p.keyboard.type("Change record");
    await wait(p, 300);
    await press(p, "Enter");
    await p.evaluate(() => document.activeElement?.blur());
    const dialog = p.getByRole("dialog").last();
    await card(p, "What Orbit stored", "record-card");
    for (const row of ["Plan", "Tested", "Reviewed", "Decisions"]) await box(dialog.getByText(row, { exact: true }), `record-${row}`);
    const copy = p.getByRole("button", { name: "Copy for pull request" });
    await box(copy, "record-copy");
    await snap(p, "record-0");
    await snap(p, "record-1", copy);
    await copy.click();
    await wait(p, 300);
    await p.evaluate(() => document.activeElement?.blur());
    await snap(p, "record-2");
  },
  async approval() {
    const p = await open("?dashboard=busy", 960, 640);
    await press(p, "Alt+1");
    await p.getByRole("button", { name: "Answer" }).first().click();
    await wait(p, 900);
    const allow = p.getByRole("button", { name: "Allow", exact: true });
    await box(allow, "approval-allow");
    await snap(p, "approval-0");
    await snap(p, "approval-1", allow);
    await allow.click();
    await wait(p, 250);
    await snap(p, "approval-2");
  },
  async mission() {
    const p = await open("?dashboard=busy", 960, 640);
    await press(p, "Alt+4");
    await snap(p, "mission");
  },
  async code() {
    const p = await open("", 1040, 560);
    await press(p, "Control+b");
    await press(p, "Alt+2");
    const pick = p.getByText("Open a folder or a workspace");
    if (await pick.count()) await p.getByText("Fix onboarding crash", { exact: true }).last().click();
    await p.locator(".cm-editor").first().waitFor({ state: "attached" });
    await p.evaluate(() => window.dispatchEvent(new CustomEvent("orbit-simulate-agent-edit")));
    await wait(p, 16000);
    await press(p, "Control+`");
    await wait(p, 1200);
    await p.locator(".xterm-helper-textarea").last().focus();
    await p.keyboard.type("ls");
    await press(p, "Enter");
    // The mock shell's resize raises a notice the desktop app does not have.
    const dismiss = p.getByRole("button", { name: "Dismiss" });
    if (await dismiss.count()) await dismiss.first().click();
    await p.evaluate(() => { for (const s of document.querySelectorAll(".cm-scroller")) { s.scrollTop = 0; s.scrollLeft = 0; } });
    await wait(p, 600);
    await box(p.locator(".cm-editor").first(), "code-editor");
    await snap(p, "code");
  },
};

await Promise.all(Object.entries(jobs).filter(([name]) => !only.length || only.includes(name)).map(([name, job]) => job().then(() => console.log("ok", name), (e) => console.log("FAILED", name, e.message.split("\n")[0]))));
writeFileSync(`${OUT}/boxes.json`, JSON.stringify(boxes, null, 1));
await browser.close();
