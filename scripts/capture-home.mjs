// The stills in the home page's windows, from Orbit's UI mock (invented data only), at 2x, headless.
// Videos play over three of them (record-small.mjs); record-demo.mjs takes the phone's still itself.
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
  const edits = [["**/lib/mock.ts*", [[" This is a mock reply.", ""]]]];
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
const snap = async (p, name) => {
  await p.mouse.move(1, p.viewportSize().height - 1);
  await wait(p, 250);
  await p.screenshot({ path: `${OUT}/${name}.png` });
};

// The dialog's card: the first ancestor of its heading that has rounded corners.
const card = async (p, heading, name) => {
  boxes[name] = await p.getByText(heading).last().evaluate((el) => {
    while (el && !(parseFloat(getComputedStyle(el).borderRadius) >= 6 && el.getBoundingClientRect().height > 150)) el = el.parentElement;
    const r = el.getBoundingClientRect();
    return { x: r.x, y: r.y, width: r.width, height: r.height };
  });
};

const jobs = {
  async toolbox() {
    const p = await open("?seed=launch&ws=w1&toolbox", 1040, 440);
    await p.getByText("Agent Toolbox").first().click();
    await p.getByText("Plan ready").first().click();
    await wait(p, 900);
    await snap(p, "toolbox-0");
  },
  async record() {
    const p = await open("?seed=launch&ws=w2", 960, 640);
    await press(p, "Control+Shift+P");
    await p.keyboard.type("Change record");
    await wait(p, 300);
    await press(p, "Enter");
    await p.evaluate(() => document.activeElement?.blur());
    await card(p, "What Orbit stored", "record-card");
    await snap(p, "record-0");
  },
  async approval() {
    for (const [width, height, file] of [[960, 668, "approval-0"], [808, 692, "approval-0-phone"]]) {
      const p = await open("?dashboard=busy", width, height);
      await press(p, "Alt+1");
      await p.getByRole("button", { name: "Answer" }).first().click();
      await wait(p, 900);
      await snap(p, file);
    }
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
    await snap(p, "code");
  },
};

await Promise.all(Object.entries(jobs).filter(([name]) => !only.length || only.includes(name)).map(([name, job]) => job().then(() => console.log("ok", name), (e) => console.log("FAILED", name, e.message.split("\n")[0]))));
writeFileSync(`${OUT}/boxes.json`, JSON.stringify(boxes, null, 1));
await browser.close();
