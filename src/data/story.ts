// The pinned product story on the home page. Tags follow FEATURES.md for v0.5.0: untagged = Available,
// "Preview" = built and usable, still being validated. `shot` is a file in src/assets/raw.
import type { Tag } from "./features";

export interface StoryItem {
  title: string;
  body: string;
  kbd: string[];
  shot: string;
  alt: string;
  tag?: Tag;
}

export const story: StoryItem[] = [
  {
    title: "One task, one worktree.",
    body: "Start a chat and Orbit cuts a fresh branch and worktree for it. Claude Code and Codex run side by side in their own checkouts, with what needs you listed first in the sidebar.",
    kbd: ["Ctrl N"],
    shot: "orbit-workspace.png",
    alt: "A chat in Orbit, with other chats grouped in the sidebar by whether they need you, are working or are recent.",
  },
  {
    title: "Approve the plan first.",
    body: "Agent Toolbox writes a plan and waits. After you approve it, an agent makes the change in its own worktree, Orbit runs your tests and read-only reviewers check the diff.",
    kbd: [],
    shot: "orbit-plan.png",
    alt: "Agent Toolbox with a plan ready to read and an Implement plan button.",
    tag: "Preview",
  },
  {
    title: "See the whole fleet.",
    body: "Mission control puts approvals and failures first, then what is running, what is ready for review and what is queued.",
    kbd: ["Alt 4", "Alt 8"],
    shot: "orbit-mission-control.png",
    alt: "Mission control with requests, running agents, finished work and a backlog.",
    tag: "Preview",
  },
  {
    title: "Only what needs you.",
    body: "The Inbox collects every agent that asked a question, failed or finished, plus pull requests with failing checks. The new mail-style layout, with one line per chat, is in Preview.",
    kbd: ["Alt 1", "J", "K", "E", "S"],
    shot: "orbit-inbox.png",
    alt: "The Inbox listing chats that need you and chats that finished.",
  },
  {
    title: "Say what agents may do.",
    body: "Risky actions an agent forwards wait in the Inbox for your answer. New installs also choose an access level before the first agent starts (Preview).",
    kbd: [],
    shot: "orbit-approval.png",
    alt: "An agent asking whether it can run a publish command, with Allow and Don't allow buttons.",
  },
  {
    title: "From fix to merge.",
    body: "Ship shows the draft PR, check status, review state and changed files. Fix checks and Address comments hand the work back to the agent.",
    kbd: ["Ctrl Shift G"],
    shot: "orbit-ship.png",
    alt: "The Ship panel with a failing check, a Fix checks button and the changed files.",
  },
  {
    title: "It works on a schedule.",
    body: "Routines send a message on a schedule, and Simplify tidies code one checked refactor at a time.",
    kbd: ["Alt 3"],
    shot: "orbit-routines.png",
    alt: "The Routines page with five routines switched on.",
  },
];
