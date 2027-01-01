// The smaller windows' videos: approving a plan, answering an agent from the Inbox, reading a Change record.
// node scripts/record-small.mjs toolbox|approval|record (see record-lib.mjs)
import { record } from "./record-lib.mjs";

const quiet = [["**/lib/mock.ts*", [[" This is a mock reply.", ""]]]];
const jobs = {
  toolbox: {
    query: "?seed=launch&ws=w1&toolbox", width: 1040, height: 720, out: 1400, start: [900, 330], edits: quiet,
    crops: { "": [480, 60, 560, 312], "-s": [486, 60, 470, 372] },
    async setup({ p, wait }) {
      await p.getByText("Agent Toolbox").first().click();
      await p.getByText("Plan ready").first().click();
      await wait(1000);
    },
    async story({ p, wait, go, click }) {
      await wait(700);
      await go(800, 318, 900); // the plan: what it will do, then the files
      await wait(1300);
      await go(720, 345, 700);
      await wait(1100);
      await click(p.getByRole("button", { name: "Implement plan" }), .6, 800);
      await wait(250);
      await go(930, 345, 900);
      await wait(15000);
    },
  },
  approval: {
    query: "?dashboard=busy", width: 960, height: 640, out: 1400, start: [760, 400], edits: quiet,
    crops: { "": [232, 56, 728, 406], "-s": [256, 132, 430, 340] },
    async setup({ p, wait }) { await p.keyboard.press("Alt+1"); await wait(900); },
    async story({ p, wait, go, over, click }) {
      await wait(900);
      await click(p.getByRole("button", { name: "Answer" }).first(), .5, 900);
      await wait(700);
      await over(p.getByText("npm publish --access restricted").last(), .7, 900);
      await wait(1900);
      await click(p.getByRole("button", { name: "Allow", exact: true }), .55, 800);
      await wait(200);
      await go(820, 330, 900);
      await wait(3200);
    },
  },
  record: {
    query: "?seed=launch&ws=w2", width: 960, height: 640, out: 1400, start: [760, 430],
    crops: { "": [100, 120, 760, 400], "-s": [192, 144, 576, 351] },
    async setup({ p, wait }) {
      await p.keyboard.press("Control+Shift+P");
      await wait(600);
      await p.keyboard.type("Change record");
      await wait(400);
      await p.keyboard.press("Enter");
      await wait(700);
      await p.evaluate(() => {
        document.activeElement?.blur();
        // A plain backdrop, so no half-hidden chat shows around the card.
        let el = [...document.querySelectorAll('[role="dialog"]')].at(-1);
        while (el && getComputedStyle(el).position !== "fixed") el = el.parentElement;
        if (el) { el.style.background = "rgb(22 23 25)"; el.style.backdropFilter = "none"; }
      });
    },
    async story({ p, wait, go, over, click }) {
      const d = p.getByRole("dialog").last();
      await wait(600);
      for (const [text, ms] of [["A plan was approved", 800], ["commands run by Orbit", 1000], ["by a different agent", 900], ["1 allowed, 1 refused", 800], ["no record of another person", 1700]]) {
        await over(d.getByText(text).last(), .9, 500);
        await wait(ms);
      }
      await click(p.getByRole("button", { name: "Copy for pull request" }), .8, 700);
      await wait(300);
      await go(740, 480, 700);
      await wait(2200);
    },
  },
};
const name = process.argv[2];
await record({ name, ...jobs[name] });
