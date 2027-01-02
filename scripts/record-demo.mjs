// The home page's main video: one small change, from typing the task to merging it, reviewed by the developer
// before it becomes a pull request and approved by a teammate before the merge. Every click is one the work needs. node scripts/record-demo.mjs (see record-lib.mjs)
import { writeFileSync } from "node:fs";
import { demo } from "./demo-task.mjs";
import { record } from "./record-lib.mjs";

const scripts = `if (/Review comments on your changes/.test(text)) return {
    tools: [
      ["Read", { file_path: "src/invites/resend.ts" }, "…"],
      ["Edit", { file_path: "src/invites/resend.ts" }, "ok"],
      ["Edit", { file_path: "src/invites/resend.test.ts" }, "ok"],
      ["Bash", { command: "bun test src/invites" }, "4 pass, 0 fail"],
    ],
    reply: "You're right. Resending now renews the same invite, so nobody is listed twice. I added a test for that, and all 4 pass.",
    after: () => { window.__version = 1; CHANGES[id] = window.__demo.list[1]; },
  };
  if (/resend an invite/i.test(text)) return {
    tools: [
      ["Grep", { pattern: "createInvite" }, "src/invites/create.ts"],
      ["Read", { file_path: "src/invites/create.ts" }, "…"],
      ["Write", { file_path: "src/invites/resend.ts" }, "ok"],
      ["Edit", { file_path: "src/api/invites.ts" }, "ok"],
      ["Edit", { file_path: "src/members/PendingInvites.tsx" }, "ok"],
      ["Write", { file_path: "src/invites/resend.test.ts" }, "ok"],
      ["Bash", { command: "bun test src/invites" }, "3 pass, 0 fail"],
    ],
    reply: "Admins can now resend an expired invite from the members list. It sends a fresh link by email. All 3 new tests pass.",
    after: () => { window.__hero = id; window.__version = 0; CHANGES[id] = window.__demo.list[0]; },
  };
  if (/shipkit:ship/.test(text)`;

const edits = [
  ["**/lib/mock.ts*", [
    ['turnChecks: "off"', 'turnChecks: "report"'], // off by default in the app
    ["!mockCheckTurns.get(workspaceId)", "false"],
    ["launchSend(w.id, text,", "(mockCheckPending.add(w.id), launchSend)(w.id, text,"],
    ["mockCheckPending.add(id);", "if (/^Review comments/.test(args.text ?? \"\")) mockCheckPending.add(id);"],
    ["emitAgentEvent(workspaceId, mockPlan(0));", "return;"],
    [/setTimeout\(\(\) => emitAgentEvent\(workspaceId, \{\s*type: "checks",([\s\S]*?)\}\), 0\)/, 'emitAgentEvent(workspaceId, { type: "checks", status: "running", command: "bun test", tail: null, attempt: 0, max: 2, durationMs: null }), setTimeout(() => emitAgentEvent(workspaceId, { type: "checks",$1}), 1800)'],
    ['command: "npm test"', 'command: "bun test"'],
    [/durationMs: 12(e3|000)/g, "durationMs: 1800"],
  ]],
  ["**/lib/mock-launch.ts*", [
    ["if (/shipkit:ship/.test(text)", scripts],
    ["fix(invites): links last seven days", "feat(invites): resend an expired invite"],
    ["invite-link-expiry", "resend-invite"],
    [/(number: HERO_PR,[\s\S]{0,400}?checks:\s*)\{[\s\S]*?\}/, "$1{ passed: 4, failed: 0, pending: 3, failing: [] }"],
    // The mock never finishes CI and nobody in it reviews; on GitHub both happen.
    [/launchPr = \(id\) => PRS\[id\]/, "launchPr = (id) => PRS[id] && window.__ready ? { ...PRS[id], ...(window.__approved && { reviewDecision: \"APPROVED\", reviewers: [{ login: \"maya\", state: \"approved\" }] }), ...(Date.now() - window.__ready > 7000 && { checks: { passed: 7, failed: 0, pending: 0, failing: [] } }) } : PRS[id]"],
    ["t + 450", "t + 620"], ["t += 700", "t += 800"], ["i * 60", "i * 45"],
  ]],
  ["**/lib/review/mock.ts*", [
    [/(case "local_review": \{[\s\S]*?"Workspace not found";)/, "$1 if (a.workspaceId === window.__hero) { window.__root = root; return clone({ workspaceId: a.workspaceId, root, baseSha: \"base0001\", headSha: \"head0001\", dirty: true, files: window.__demo.list[window.__version] }); }"],
  ]],
  ["**/lib/code/mock.ts*", [
    ['case "code_read_file": {', 'case "code_read_file": { const shown = a.root === window.__root && window.__demo.text[window.__version][a.rel]; if (shown) return window.__file(shown);'],
    ['case "code_file_at": {', 'case "code_file_at": { if (a.root === window.__root && a.rel in window.__demo.base) return window.__demo.base[a.rel];'],
  ]],
];

const init = (d) => {
  window.__demo = d;
  window.__file = (text) => ({ text, mtime: text.length, size: text.length, binary: false, tooLarge: false });
  // The app looks at running checks every 20 seconds and at a waiting review every minute; the video does not wait that long.
  const every = window.setInterval;
  window.setInterval = (f, ms, ...r) => every(f, ms === 20000 || ms === 60000 ? 700 : ms, ...r);
};

const data = await record({
  name: "orbit-demo", query: "?seed=launch&ws=w3", width: 1280, height: 720, out: 2240, poster: true, edits, init, arg: demo, start: [1130, 300],
  async setup({ p, wait }) { await p.evaluate(() => import("/src/components/review/ReviewView.tsx")); await p.keyboard.press("Control+n"); await p.waitForTimeout(1000); },
  async story({ p, wait, go, click, over, press, type, mark }) {
    const row = (text) => p.locator("[data-review-diff] .rv-row").filter({ hasText: text }).first();
    // Reading: the pointer rests in the empty space beside the code and sinks slowly down the lines being read.
    const read = async (from, to, ms, x = 1040) => {
      const a = await row(from).boundingBox(), b = await row(to).boundingBox();
      await go(x, a.y + 12, 650);
      await wait(300);
      await go(x - 24, b.y + 12, ms);
      await wait(350);
    };
    const file = async (name) => { await click(p.locator("[data-view=review]").getByText(name, { exact: true }).first(), .5, 650); await row("").waitFor(); await wait(350); };
    // Done with this file: tick it. The tick holds until the file changes again.
    const viewed = async () => { await click(p.locator("[data-view=review] label").filter({ hasText: "Viewed" }).locator("input"), .5, 650); await wait(350); };
    const changes = async () => { await click(p.getByRole("button", { name: /^Changes/ }).first(), .5, 800); await row("").waitFor(); await wait(500); };

    mark("task");
    await wait(500);
    await click(p.getByPlaceholder("Describe the task in your own words"), .3);
    await type("Let admins resend an invite when it has expired.");
    await wait(400);
    await click(p.getByRole("button", { name: "Start", exact: true }));

    mark("build");
    await wait(300);
    await go(1130, 330, 900);
    await p.locator('[data-checks="passed"]').waitFor({ timeout: 20000 });
    await wait(1600);

    mark("review");
    await changes();
    await read("import { resendInvite }", "return resendInvite", 2400);
    await viewed();
    await file("resend.ts");
    await read("Email a fresh link", "Invite not found", 2000);
    await read("await requireAdmin", "This invite still works", 1500);
    // Something is off: it makes a new invite. Look at where that comes from, then back.
    const line = row("const fresh = await createInvite");
    await over(line.locator(".rv-text"), .55, 700);
    await wait(1300);
    await over(row("import { createInvite").locator(".rv-text"), .3, 700);
    await wait(900);
    await over(line.locator(".rv-text"), .55, 700);
    await wait(900);
    await over(line.locator(".rv-sign"), .5, 700);
    await wait(300);
    await press();
    await wait(500);
    await type("This makes a second invite and leaves the expired one, so they'd be listed twice. Can you renew the existing invite instead?", 32);
    await wait(600);
    await click(p.getByRole("button", { name: "Add comment", exact: true }));
    await wait(900); // no tick here: this file has to change
    await file("resend.test.ts");
    await read("an admin can resend", "sentEmails()", 1500);
    await read("a member cannot resend", "live.id", 2000);
    await viewed();
    await file("PendingInvites.tsx");
    await read("onResend: (id", "<button onClick", 2400);
    await viewed();

    await click(p.getByTestId("review-send-agent"), .5, 800);
    mark("fix");
    await wait(500);
    await go(1130, 330, 900);
    await p.waitForFunction(() => window.__version === 1, null, { timeout: 20000 }); // the agent has finished
    await p.waitForTimeout(600); // and the new check has started
    await p.waitForFunction(() => [...document.querySelectorAll("[data-checks]")].at(-1)?.dataset.checks === "passed");
    await wait(1900);

    mark("check");
    await changes();
    await file("resend.ts");
    await read("db.invites.update(inviteId", "await sendInviteEmail", 2000);
    await viewed();
    await file("resend.test.ts");
    await read("does not add a second", "toHaveLength(1)", 1900);
    await viewed();
    await click(p.getByTestId("review-mark-reviewed"), .5, 800);
    await wait(800);

    mark("ship");
    await click(p.getByRole("button", { name: /^(Go )?back/i }).first(), .5, 900); // from the review to the chat
    await p.getByPlaceholder("Ask for a change").waitFor();
    await wait(900);
    await click(p.getByRole("button", { name: /^Ship/ }).first());
    await wait(500);
    await click(p.getByRole("button", { name: /Ship: commit/ }));
    const ready = p.getByRole("button", { name: "Ready for review" }).first();
    await ready.waitFor({ timeout: 20000 });
    await wait(1000);
    await over(ready);
    await wait(240);
    await p.evaluate(() => { window.__ready = Date.now(); });
    await press();
    await wait(500);

    mark("approve"); // a teammate has to approve it before it can merge; no need to wait for the checks to ask
    const people = p.getByTestId("ship-reviewers");
    await click(people.getByRole("button", { name: "Request", exact: true }));
    await click(p.getByLabel("Reviewer to request"), .3, 500);
    await type("maya");
    await click(people.locator("form").getByRole("button", { name: "Request" }), .5, 500);
    await people.getByText("Waiting", { exact: true }).waitFor();
    await wait(300);
    await go(930, 420, 900);
    await p.getByText("Waiting for review").first().waitFor();
    await wait(2400);
    await p.evaluate(() => { window.__approved = true; });
    await p.getByText("Ready to merge").first().waitFor();
    await over(people.getByText("Approved", { exact: true }), .5, 800);
    await wait(900);
    if (!process.env.DRY) await p.screenshot({ path: "media/home/hero-phone.png" }); // the phone's still: the Ship panel
    await wait(900);
    await click(p.getByRole("button", { name: /merge$/i }).first());
    await p.getByText("Merged", { exact: true }).first().waitFor();
    await go(760, 420, 900);
    await wait(2400);
  },
});
if (!process.exitCode && !process.env.DRY) writeFileSync("src/data/demo-video.json", JSON.stringify(data, null, 2) + "\n");
