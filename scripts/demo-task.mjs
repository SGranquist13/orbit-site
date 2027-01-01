// The sample change in the home page's review video: admins can resend an expired invite. The first version
// passes its tests but leaves the old invite behind; the second is what the agent pushes after the review.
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

export const BASE = "mb0000000000000000000000000000000000base"; // the mock's merge base
export const V1 = "4f1c9a2e00000000000000000000000000000000", V2 = "b7d03e5100000000000000000000000000000000";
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
const between = (i, j) => Object.entries(files).filter(([, v]) => v[i] !== v[j])
  .map(([path, v]) => ({ path, previousPath: null, ...stat(v[i], v[j]), status: v[i] === null ? "added" : "modified", viewed: false }));
export const demo = {
  base: BASE, v1: V1, v2: V2, all1: between(0, 1), all2: between(0, 2), since: between(1, 2),
  blobs: Object.entries(files).flatMap(([p, v]) => [[`${BASE}:${p}`, v[0]], [`${V1}:${p}`, v[1]], [`${V2}:${p}`, v[2]]]),
};
