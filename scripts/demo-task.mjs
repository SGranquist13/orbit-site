// The sample change in the home page's review video: admins can resend an expired invite. The first version
// passes its tests but leaves the old invite behind; the second is the agent's fix after the review.
const api = (resend) => `import { Router } from "../router";
import { requireUser } from "../auth/guards";
import { createInvite } from "../invites/create";
${resend ? `import { resendInvite } from "../invites/resend";\n` : ""}
export const invites = new Router();

invites.post("/invites", async (req) => {
  const user = await requireUser(req);
  return createInvite(user.orgId, req.body.email);
});
${resend ? `
invites.post("/invites/:id/resend", async (req) => {
  const user = await requireUser(req);
  return resendInvite(user.id, req.params.id);
});
` : ""}`;
const head = `import { db } from "../db";
import { requireAdmin } from "../auth/guards";
import { sendInviteEmail } from "../email/invite";
`;
const resend = (fixed) => `${head}${fixed ? `import { newToken } from "../lib/token";
import { INVITE_TTL, isExpired } from "./create";` : `import { createInvite, isExpired } from "./create";`}

/** Email a fresh link for an invite that has expired. */
export async function resendInvite(userId: string, inviteId: string) {
  const invite = await db.invites.find(inviteId);
  if (!invite) throw new Error("Invite not found");

  await requireAdmin(userId, invite.orgId);
  if (!isExpired(invite)) throw new Error("This invite still works");

${fixed ? `  const fresh = await db.invites.update(inviteId, {
    token: newToken(),
    expiresAt: Date.now() + INVITE_TTL,
  });` : `  const fresh = await createInvite(invite.orgId, invite.email);`}
  await sendInviteEmail(fresh);
  return fresh;
}
`;
const test = (fixed) => `import { expect, test } from "bun:test";
import { addInvite, admin, member, pending, sentEmails } from "../testing";
import { resendInvite } from "./resend";

test("an admin can resend an expired invite", async () => {
  const old = await addInvite({ expired: true });
  const fresh = await resendInvite(admin.id, old.id);
  expect(fresh.expiresAt).toBeGreaterThan(Date.now());
  expect(sentEmails()).toEqual([old.email]);
});
${fixed ? `
test("resending does not add a second invite", async () => {
  const old = await addInvite({ expired: true });
  await resendInvite(admin.id, old.id);
  expect(await pending(old.orgId)).toHaveLength(1);
});
` : ""}
test("a member cannot resend", async () => {
  const old = await addInvite({ expired: true });
  await expect(resendInvite(member.id, old.id)).rejects.toThrow();
});

test("an invite that still works is left alone", async () => {
  const live = await addInvite({ expired: false });
  await expect(resendInvite(admin.id, live.id)).rejects.toThrow();
});
`;
const list = (on) => `import { isExpired } from "../invites/create";
import type { Invite } from "../types";

interface Props {
  invites: Invite[];${on ? "\n  onResend: (id: string) => void;" : ""}
}

export function PendingInvites({ invites${on ? ", onResend" : ""} }: Props) {
  return (
    <ul>
      {invites.map((invite) => (
        <li key={invite.id}>
          {invite.email}
${on ? `          {isExpired(invite) && (
            <button onClick={() => onResend(invite.id)}>Resend</button>
          )}` : `          {isExpired(invite) && <span>Expired</span>}`}
        </li>
      ))}
    </ul>
  );
}
`;

const files = {
  "src/api/invites.ts": [api(false), api(true), api(true)],
  "src/invites/resend.test.ts": [null, test(false), test(true)],
  "src/invites/resend.ts": [null, resend(false), resend(true)],
  "src/members/PendingInvites.tsx": [list(false), list(true), list(true)],
};
/** Lines added and removed, by longest common subsequence. */
const stat = (a, b) => {
  const x = a ? a.split("\n").slice(0, -1) : [], y = b.split("\n").slice(0, -1);
  const t = Array.from({ length: x.length + 1 }, () => Array(y.length + 1).fill(0));
  for (let i = x.length - 1; i >= 0; i--) for (let j = y.length - 1; j >= 0; j--) t[i][j] = x[i] === y[j] ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
  return { additions: y.length - t[0][0], deletions: x.length - t[0][0] };
};
const since = (v) => Object.entries(files).map(([path, f]) => ({ path, ...stat(f[0], f[v]), untracked: f[0] === null }));
/** What the chat changed, before [0] and after [1] the review: the file list and every file's text. */
export const demo = { base: Object.fromEntries(Object.entries(files).map(([p, f]) => [p, f[0]])), list: [since(1), since(2)],
  text: [1, 2].map((v) => Object.fromEntries(Object.entries(files).map(([p, f]) => [p, f[v]]))) };
