// Stills of the desktop app from Orbit's UI mock (invented data only), at 2x, headless.
// Start the mock in the app repo (bunx vite --port 1556 --strictPort), then:
//   node scripts/capture-app.mjs [name...]     THEME=light|dark  ORBIT_URL=http://localhost:1556
import { chromium } from "playwright";

const BASE = process.env.ORBIT_URL ?? "http://localhost:1556";
const THEME = process.env.THEME ?? "light";
const only = new Set(process.argv.slice(2));
const launch = (ws = "w1") => `?seed=launch&ws=${ws}`;

const browser = await chromium.launch();
const wait = (page, ms) => page.waitForTimeout(ms);
const press = async (page, key) => { await page.keyboard.press(key); await wait(page, 600); };
const palette = async (page, command) => {
  await press(page, "Control+Shift+P");
  await page.keyboard.type(command);
  await wait(page, 300);
  await press(page, "Enter");
};
const toolbox = async (page, state) => {
  await page.getByText("Agent Toolbox").first().click();
  await page.getByText(state).first().click();
};
const settings = async (page, section) => {
  await press(page, "Control+,");
  await page.getByRole("button", { name: section, exact: true }).first().click();
};
const review = async (page) => {
  await press(page, "Control+b");
  await press(page, "Alt+6");
};

// Code view in Watch mode while the mock agent makes its scripted edits.
const watch = async (page) => {
  await press(page, "Control+b");
  await press(page, "Alt+2");
  const pick = page.getByText("Open a folder or a workspace");
  if (await pick.count()) await page.getByText("Fix onboarding crash", { exact: true }).last().click();
  await page.locator(".cm-editor").first().waitFor({ state: "attached" });
};

const shots = {
  workspace: [launch(), async () => {}],
  record: [launch("w2"), (p) => palette(p, "Change record")],
  plan: [`${launch()}&toolbox`, (p) => toolbox(p, "Plan ready")],
  "toolbox-ready": [`${launch()}&toolbox`, (p) => toolbox(p, "Ready for you")],
  access: ["?firstRun", async (p) => {
    await p.getByRole("button", { name: "Get started" }).click();
    for (let i = 0; i < 4; i++) {
      const next = p.getByRole("button", { name: /^(Next|Continue|Set up Orbit)$/ }).first();
      if (await next.count()) await next.click();
      await wait(p, 400);
    }
  }],
  inbox: [launch(), (p) => press(p, "Alt+1")],
  approval: ["?dashboard=busy", async (p) => {
    await press(p, "Alt+1");
    await p.getByRole("button", { name: "Answer" }).first().click();
  }],
  "mission-control": ["?dashboard=busy", (p) => press(p, "Alt+4")],
  "review-pr": [launch(), async (p) => {
    await review(p);
    await p.locator('[data-testid="review-pr-842"]').click();
  }],
  "review-image": [launch(), async (p) => {
    await review(p);
    await p.locator('[data-testid="review-pr-842"]').click();
    await p.locator('[data-review-file="assets/logo.png"]').click();
    await p.locator("[data-image-diff] img").nth(1).waitFor();
  }],
  "code-watch": ["", async (p) => {
    await watch(p);
    await p.evaluate(() => window.dispatchEvent(new CustomEvent("orbit-simulate-agent-edit")));
    await wait(p, 5200);
  }],
  "code-terminal": ["", async (p) => {
    await watch(p);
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
  }],
  ship: [launch(), (p) => press(p, "Control+Shift+G")],
  split: [launch("w3"), async () => {}],
  memory: [launch(), (p) => press(p, "Alt+7")],
  routines: [launch(), (p) => press(p, "Alt+3")],
  plugins: [launch(), (p) => palette(p, "Plugins")],
  usage: [launch(), (p) => settings(p, "Usage")],
  "settings-git": [launch(), (p) => settings(p, "Git")],
  "settings-models": [launch(), (p) => settings(p, "Models")],
  "settings-shortcuts": [launch(), (p) => settings(p, "Keyboard shortcuts")],
  "settings-voice": [launch(), (p) => settings(p, "Voice")],
  "voice-setup": [launch(), (p) => palette(p, "Set up voice")],
  simplify: [launch("w3"), async (p) => {
    await palette(p, "Simplify");
    await wait(p, 6000);
  }],
  folders: [launch(), (p) => p.getByRole("button", { name: /menu|more/i }).last().click()],
};

for (const [name, [query, run]] of Object.entries(shots)) {
  if (only.size && !only.has(name)) continue;
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2, colorScheme: THEME });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  page.on("pageerror", (e) => console.log(name, "pageerror:", e.message));
  // The mock plays a scripted agent turn every 12s; block it so stills stay still.
  await page.addInitScript((theme) => {
    localStorage.setItem("theme", theme);
    const every = window.setInterval.bind(window);
    window.setInterval = (fn, ms, ...rest) => (ms === 12000 ? 0 : every(fn, ms, ...rest));
  }, THEME);
  try {
    await page.goto(`${BASE}/${query}`);
    await wait(page, 2500);
    await run(page);
    await page.mouse.move(2, 790);
    await wait(page, 1200);
    await page.screenshot({ path: `src/assets/raw/orbit-${name}.png` });
    console.log("saved", name);
  } catch (e) {
    console.log("failed", name, e.message.split("\n")[0]);
  }
  await context.close();
}
await browser.close();
