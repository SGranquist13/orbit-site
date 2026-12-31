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

const browser = await chromium.launch();
async function open(query, width, height) {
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
  await p.route("**/lib/mock.ts*", async (route) => {
    const r = await route.fetch();
    await route.fulfill({ response: r, body: (await r.text()).replaceAll(" This is a mock reply.", "") });
  });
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

const review = async (p) => {
  await press(p, "Control+b");
  await press(p, "Alt+6");
  await p.locator('[data-testid="review-pr-842"]').click();
  await wait(p, 900);
};

const jobs = {
  async hero() {
    const p = await open("?seed=launch&ws=w1", 1200, 680);
    const input = p.getByPlaceholder(/Ask for a change/);
    await snap(p, "hero-0");
    await box(input, "hero-input");
    await input.click();
    await snap(p, "hero-1");
    let n = 2;
    for (const part of ["Add a test", " for empty", " names"]) {
      await p.keyboard.type(part);
      await snap(p, `hero-${n++}`);
    }
    const send = p.getByRole("button", { name: /^Send/ }).last();
    await box(send, "hero-send");
    await snap(p, "hero-5", send);
    await send.click();
    await wait(p, 200);
    await snap(p, "hero-6");
    await wait(p, 5000);
    await snap(p, "hero-7");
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
  async inbox() {
    const p = await open("?dashboard=busy", 1200, 750);
    await press(p, "Alt+1");
    await p.getByRole("button", { name: "Answer" }).first().click();
    await wait(p, 900);
    await box(p.getByText("Needs you", { exact: true }).nth(1), "inbox-needs");
    await snap(p, "inbox");
  },
  async access() {
    const p = await open("?firstRun", 960, 720);
    await p.getByRole("button", { name: "Get started" }).click();
    await wait(p, 1200);
    await snap(p, "access");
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
  async ship() {
    const p = await open("?seed=launch&ws=w1", 1200, 700);
    await press(p, "Control+Shift+G");
    await wait(p, 800);
    await box(p.getByText("fix(onboarding)").first(), "ship-title");
    await snap(p, "ship");
  },
  async reviewPr() {
    const p = await open("?seed=launch&ws=w1", 1200, 700);
    await review(p);
    await box(p.getByText("src/auth/session.ts").last(), "review-file");
    await snap(p, "review-pr");
  },
  async reviewImage() {
    const p = await open("?seed=launch&ws=w1", 1200, 700);
    await review(p);
    await p.locator('[data-review-file="assets/logo.png"]').click();
    await p.locator("[data-image-diff] img").nth(1).waitFor();
    await wait(p, 600);
    await box(p.locator("[data-image-diff] img").nth(0), "image-before");
    await box(p.locator("[data-image-diff] img").nth(1), "image-after");
    await snap(p, "review-image");
  },
  async voice() {
    const p = await open("?seed=launch&ws=w1", 960, 640);
    await press(p, "Control+,");
    await p.getByRole("button", { name: "Voice", exact: true }).first().click();
    await wait(p, 700);
    await box(p.getByRole("heading", { name: "Voice", exact: true }).last(), "voice-title");
    await snap(p, "settings-voice");
  },
  async voiceSetup() {
    const p = await open("?seed=launch&ws=w1", 960, 640);
    await press(p, "Control+Shift+P");
    await p.keyboard.type("Set up voice");
    await wait(p, 300);
    await press(p, "Enter");
    await p.evaluate(() => document.activeElement?.blur());
    await card(p, "Choose which voice models", "voice-card");
    await snap(p, "voice-setup");
  },
};

await Promise.all(Object.entries(jobs).filter(([name]) => !only.length || only.includes(name)).map(([name, job]) => job().then(() => console.log("ok", name), (e) => console.log("FAILED", name, e.message.split("\n")[0]))));
writeFileSync(`${OUT}/boxes.json`, JSON.stringify(boxes, null, 1));
await browser.close();
