// The home page's main video: one small change, from typing the task to merging it, with a careful review of
// the pull request in between. node scripts/record-demo.mjs (see record-lib.mjs)
import { writeFileSync } from "node:fs";
import { demo } from "./demo-task.mjs";
import { record } from "./record-lib.mjs";

const task = `if (/address-comments/.test(text)) return {
    tools: [
      ["Bash", { command: "gh pr view 831 --json number,url" }, "831"],
      ["Read", { file_path: "src/invites/resend.ts" }, "…"],
      ["Edit", { file_path: "src/invites/resend.ts" }, "ok"],
      ["Edit", { file_path: "src/invites/resend.test.ts" }, "ok"],
      ["Bash", { command: "bun test src/invites" }, "4 pass, 0 fail"],
      ["Bash", { command: "git push" }, "ok"],
    ],
    reply: "Fixed and pushed b7d03e5. Resending now renews the same invite, and a new test covers it. I replied on your comment and resolved it.",
    after: () => window.__fix(),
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
    after: () => { CHANGES[id] = window.__demo.all1.map((f) => ({ path: f.path, additions: f.additions, deletions: f.deletions, untracked: f.status === "added" })); },
  };
  if (/shipkit:ship/.test(text)`;

const edits = [
  ["**/lib/mock.ts*", [
    ['turnChecks: "off"', 'turnChecks: "report"'], // off by default in the app
    ["!mockCheckTurns.get(workspaceId)", "false"],
    ["launchSend(w.id, text,", "(mockCheckPending.add(w.id), launchSend)(w.id, text,"],
    ["mockCheckPending.add(id);", ""],
    ["if (LAUNCH) launchSend(id, args.args,", "if (LAUNCH) (/address/.test(args.skillId) && mockCheckPending.add(id), launchSend)(id, args.args,"],
    ["emitAgentEvent(workspaceId, mockPlan(0));", "return;"],
    [/setTimeout\(\(\) => emitAgentEvent\(workspaceId, \{\s*type: "checks",([\s\S]*?)\}\), 0\)/, 'emitAgentEvent(workspaceId, { type: "checks", status: "running", command: "bun test", tail: null, attempt: 0, max: 2, durationMs: null }), setTimeout(() => emitAgentEvent(workspaceId, { type: "checks",$1}), 1800)'],
    ['command: "npm test"', 'command: "bun test"'],
    [/durationMs: 12(e3|000)/g, "durationMs: 1800"],
  ]],
  ["**/lib/mock-launch.ts*", [
    ["if (/shipkit:ship/.test(text)", task],
    ["fix(invites): links last seven days", "feat(invites): resend an expired invite"],
    ["invite-link-expiry", "resend-invite"],
    [/(number: HERO_PR,[\s\S]{0,400}?checks:\s*)\{[\s\S]*?\}/, "$1{ passed: 7, failed: 0, pending: 0, failing: [] }"],
    [/(after: \(\) => \{\s*)(PRS\[id\] = \{\s*number: HERO_PR)/, "$1window.__ship(id); $2"],
    ["CI is running.", ""],
    // The mock ignores "Ready for review"; the app updates the pull request.
    [/launchPr = \(id\) => PRS\[id\]/, "launchPr = (id) => PRS[id] && window.__ready ? { ...PRS[id], isDraft: false } : PRS[id]"],
    ["t + 450", "t + 620"], ["t += 700", "t += 800"], ["i * 60", "i * 45"],
  ]],
  ["**/lib/review/mock.ts*", [
    ["const prs = seed();", "const prs = seed(); window.__setup(prs, basePr);"],
    ["return clone(queue);", "return clone(window.__item ? [window.__item, ...queue] : queue);"],
    ["const pr = get(a.repo, 842);", "if (window.__item) return clone(window.__demo.since); const pr = get(a.repo, 842);"],
  ]],
];

// Runs in the page: the sample pull request, what Ship adds to the queue, and what the agent's fix changes.
const init = (d) => {
  window.__demo = d;
  const title = "feat(invites): resend an expired invite", now = () => new Date().toISOString();
  let pr;
  window.__setup = (prs, basePr) => {
    const detail = basePr("acme/relay", 831, title, "you", d.v1, structuredClone(d.all1));
    Object.assign(detail, {
      headRef: "you/resend-invite", reviewDecision: "", checks: { passed: 7, failed: 0, pending: 0, failing: [] },
      commits: [{ oid: d.v1, message: title, author: "you", committedAt: now(), parentOid: d.base }],
      body: "Admins can resend an invite that has expired.",
    });
    pr = { detail, blobs: new Map(d.blobs) };
    prs.set("acme/relay#831", pr);
  };
  window.__ship = (id) => {
    pr.detail.workspaceId = id;
    window.__item = { repo: "acme/relay", number: 831, title, url: pr.detail.url, author: "you", updatedAt: now(), isDraft: false, reviewDecision: "", sources: ["mine"] };
  };
  window.__fix = () => {
    const x = pr.detail;
    x.viewerLastReviewSha = d.v1;
    x.headSha = d.v2;
    x.files = structuredClone(d.all2).map((f) => ({ ...f, viewed: !d.since.some((s) => s.path === f.path) }));
    x.commits.push({ oid: d.v2, message: "fix: address review feedback", author: "you", committedAt: now(), parentOid: d.v1 });
    for (const t of x.threads) {
      t.comments.push({ id: 9901, author: "you", avatarUrl: "", body: "Renews the same invite now, in b7d03e5.", createdAt: now(), isMine: true });
      t.isResolved = true;
    }
  };
};

const data = await record({
  name: "orbit-demo", query: "?seed=launch&ws=w3", width: 1280, height: 720, out: 2240, poster: true, edits, init, arg: demo, start: [900, 560],
  async setup({ p, wait }) { await p.keyboard.press("Control+n"); await wait(1000); },
  async story({ p, wait, go, over, click, press, type, mark }) {
    const row = (text) => p.locator("[data-review-diff] .rv-row").filter({ hasText: text }).first();
    // Reading: the pointer rests beside each line for about as long as it takes to read it.
    const read = async (...lines) => {
      for (const [text, ms] of lines) {
        const line = row(text).locator(".rv-text");
        const b = await line.boundingBox();
        const width = Math.min(b.width, text.length * 7.4 + 60);
        await go(b.x + Math.min(width + 24, 560), b.y + b.height * .6, 420);
        await wait(ms);
      }
    };
    const file = async (name) => { await click(p.getByRole("button", { name: new RegExp(`${name.replace(/\./g, "\\.")}$`) }).first().or(p.getByText(name, { exact: true }).first()).first(), .4, 600); await wait(700); };
    const viewed = async () => { await click(p.getByTestId("review-viewed"), .5, 600); await wait(250); };

    mark("task");
    await wait(500);
    await click(p.getByPlaceholder("Describe the task in your own words"), .3);
    await type("Let admins resend an invite when it has expired.");
    await wait(400);
    await click(p.getByRole("button", { name: "Start", exact: true }));
    mark("build");
    await wait(200);
    await go(1180, 400, 900);
    await p.locator('[data-checks="passed"]').waitFor({ timeout: 20000 });
    await wait(1300);
    mark("pr");
    await click(p.getByRole("button", { name: /^Ship/ }).first());
    await wait(600);
    await click(p.getByRole("button", { name: /Ship: commit/ }));
    await p.getByText("Opened draft PR").last().waitFor({ timeout: 20000 });
    await wait(900);
    await over(p.getByRole("button", { name: "Ready for review" }).first());
    await p.evaluate(() => { window.__ready = true; });
    await wait(240);
    await press();
    await wait(1200);

    mark("review");
    await p.keyboard.press("Alt+6");
    await wait(500);
    await click(p.getByLabel("Open a pull request"), .3);
    await type("#831", 90);
    await wait(300);
    await p.keyboard.press("Enter");
    await p.locator("[data-review-diff]").waitFor();
    await wait(900);
    await file("invites.ts");
    await read(["import { resendInvite }", 500], ['"/invites/:id/resend"', 700], ["requireUser(req);", 300], ["return resendInvite", 800]);
    await viewed();
    await file("resend.ts");
    await read(["Email a fresh link", 600], ["export async function resendInvite", 600], ["db.invites.find", 500], ["Invite not found", 500], ["await requireAdmin", 900], ["This invite still works", 900], ["const fresh = await createInvite", 1500], ["await sendInviteEmail", 500], ["return fresh", 400], ["const fresh = await createInvite", 900]);
    const line = row("const fresh = await createInvite");
    await line.hover({ trial: true });
    await over(line.locator(".rv-sign"), .5, 600);
    await wait(350);
    await press();
    await wait(500);
    await type("This adds a second invite and leaves the expired one, so the same person is listed twice. Renew the existing invite instead?", 30);
    await wait(700);
    await click(p.getByRole("button", { name: "Add review comment" }));
    await wait(1100);
    await file("resend.test.ts");
    await read(["an admin can resend", 700], ["toBeGreaterThan", 600], ["a member cannot resend", 700], ["still works is left alone", 700]);
    await viewed();
    await file("PendingInvites.tsx");
    await read(["onResend: (id", 500], ["isExpired(invite) && (", 700], ["<button onClick", 900]);
    await viewed();
    await click(p.getByTestId("review-submit-open"));
    await wait(900);
    await click(p.getByTestId("review-submit"));
    await wait(1200);

    mark("fix");
    await click(p.getByTestId("review-menu"));
    await wait(350);
    await click(p.getByRole("menuitem", { name: "Workspace" }), .3, 500);
    await wait(700);
    await click(p.locator("textarea").last(), .25);
    await type("/address", 60);
    await wait(700);
    await p.keyboard.press("Enter");
    await wait(600);
    await p.keyboard.press("Enter");
    await go(1180, 400, 800);
    await p.getByText("resolved it").last().waitFor({ timeout: 20000 });
    await p.locator('[data-checks="passed"]').last().waitFor();
    await wait(1300);
    await p.screenshot({ path: "media/home/hero-phone.png" }); // the phone's still: the Ship panel
    await wait(1100);

    mark("merge");
    await p.keyboard.press("Alt+6");
    await wait(500);
    await click(p.getByTestId("review-menu"));
    await wait(300);
    await click(p.getByRole("menuitem", { name: "Reload" }), .3, 500);
    await wait(900);
    await over(p.getByTestId("review-range"));
    await wait(350);
    await p.getByTestId("review-range").selectOption("since");
    await wait(900);
    await file("resend.ts");
    await read(["db.invites.update(inviteId", 1100], ["token: newToken()", 700], ["expiresAt: Date.now()", 900]);
    await file("resend.test.ts");
    await read(["does not add a second", 900], ["toHaveLength(1)", 1100]);
    await click(p.getByTestId("review-merge"));
    await wait(900);
    await click(p.getByTestId("review-merge-confirm"));
    await p.getByText("Merged", { exact: true }).first().waitFor();
    await go(900, 560, 900);
    await wait(2400);
  },
});
if (!process.exitCode) writeFileSync("src/data/demo-video.json", JSON.stringify(data, null, 2) + "\n");
