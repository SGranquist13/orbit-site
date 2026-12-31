// What Orbit and Orbit Mobile do, grouped into chapters for /features and the home page index.
// Source of truth: the desktop app's FEATURES.md (and ide_mobile/FEATURES.md for the phone).
// Only built features belong here. Planned items and ideas stay out.
//
// Tags follow FEATURES.md for v0.5.0:
//   no tag    = Available (shipped and verified end to end in the real app)
//   "Preview" = built and usable, still being validated
//
// media.shot is a file in src/assets/raw/. crop is the region to show, as percentages of the
// 2560x1600 (desktop) or 1170x2532 (phone) capture: [left, top, width, height].

export type Tag = "Preview";

export interface Feature {
  title: string;
  body: string;
  keys?: string[][]; // each inner array is one shortcut, e.g. [["Ctrl", "N"]]
  tag?: Tag;
}

export interface Chapter {
  id: string;
  title: string;
  lead: string;
  media: { shot: string; crop?: [number, number, number, number]; alt: string; phone?: string };
  features: Feature[];
}

export const chapters: Chapter[] = [
  {
    id: "merge",
    title: "Before you merge",
    lead: "What was planned, what Orbit ran, who reviewed it and what is still open.",
    media: { shot: "orbit-record.png", crop: [23, 13, 54, 74], alt: "The Change record dialog: an approved plan, commands Orbit ran that passed, a review by a different agent, approval requests, and what is still open" },
    features: [
      { title: "Change record", body: "The approved plan, what Orbit tested and reviewed, approval requests and what is still open. Save it, or copy it into a pull request. It shows what Orbit stored and what it can't show.", tag: "Preview" },
      { title: "Checks before Ship", body: "Orbit runs your check command before Ship. Off, warn or block, with Ship anyway when you decide to." },
      { title: "A check command per repo", body: "Detected automatically or set by you, with a timeout. Installs dependencies once if a worktree needs them." },
      { title: "Checks after every turn", body: "Run your checks when a turn changed files, with optional automatic fix retries.", tag: "Preview" },
      { title: "Plan first", body: "One message runs read-only, so the agent plans and edits no files. With Codex, MCP servers from your own Codex settings still load and are not limited.", tag: "Preview" },
      { title: "Preflight", body: "Before you ship, a check of the boundaries you changed against their consumers in this repo and attached projects, with a risk verdict and the callers it found." },
      { title: "AI review after Ship", body: "An optional read-only Claude pass over the PR diff. Send findings to the agent or post them to the PR.", tag: "Preview" },
    ],
  },
  {
    id: "toolbox",
    title: "Agent Toolbox",
    lead: "Approve the plan, then have it built, tested and reviewed. In Preview.",
    media: { shot: "orbit-plan.png", alt: "Agent Toolbox with a plan ready to read: files, steps and risks, and an Implement plan button" },
    features: [
      { title: "Plan, approve, then build", body: "Describe a task and read the plan. Nothing is changed before you choose Implement plan.", tag: "Preview" },
      { title: "Its own worktree", body: "The run works in a separate worktree from the project's base branch, so you can keep working in yours.", tag: "Preview" },
      { title: "Tests that Orbit runs", body: "Your test commands run in order. If one fails, the reviewers are skipped and the failure goes back to the agent.", tag: "Preview" },
      { title: "Read-only reviewers", body: "Each review lane reads the plan and the diff, not the chat. Findings above your threshold go back for a fix.", tag: "Preview" },
      { title: "Limits you set", body: "Quick, Standard or Thorough, with your own caps on passes, tokens and minutes.", tag: "Preview" },
      { title: "You choose the last step", body: "Open a draft PR, commit on this computer, fix what is left or ask for a follow-up. A run with no findings is not proof the change is correct.", tag: "Preview" },
      { title: "Your way of working", body: "Toolboxes hold guidance, commands, review lanes and limits. Start from a template, or import and export YAML.", tag: "Preview" },
      { title: "From a chat", body: "/toolbox plan, implement and stop work in any project chat.", tag: "Preview" },
    ],
  },
  {
    id: "fleet",
    title: "Mission control",
    lead: "See what needs you, what is running and what is waiting for review.",
    media: { shot: "orbit-mission-control.png", alt: "Mission control with approvals and failures first, running agents, finished work and a backlog" },
    features: [
      { title: "Mission control", body: "Requests and failures first, then running tasks, work ready for review and the queue.", keys: [["Alt", "4"]], tag: "Preview" },
      { title: "Board", body: "The same work as columns: Backlog, Running, Needs you, Review and Done.", keys: [["Alt", "8"]], tag: "Preview" },
      { title: "Bulk actions", body: "Select several chats to message, sync, ship, archive or dismiss them at once.", tag: "Preview" },
      { title: "Conflict forecast", body: "Which live workspaces will really conflict, on which files, with a suggested merge order.", tag: "Preview" },
      { title: "Start after", body: "Queue a task to start when another one merges or finishes.", tag: "Preview" },
      { title: "Backlog", body: "A per-repo backlog, started by Orbit when the fleet is idle and both plans have headroom. Off by default.", tag: "Preview" },
      { title: "Remote workspaces", body: "Chat, changes and Ship on an SSH host or in a Docker container. The Code view, terminal and preview stay local.", tag: "Preview" },
    ],
  },
  {
    id: "inbox",
    title: "Inbox",
    lead: "It reads like mail, with one line for each chat.",
    media: { shot: "orbit-inbox.png", alt: "The Inbox listing chats that need you and chats that finished" },
    features: [
      { title: "Attention inbox", body: "What finished, failed, asked you something, or has failing checks or requested changes.", keys: [["Alt", "1"]] },
      { title: "Works like mail", body: "Open a chat beside the list and reply in its thread. Dismiss it, snooze it, or move with j and k.", keys: [["J"], ["K"], ["E"], ["S"]], tag: "Preview" },
      { title: "Suggested replies", body: "Next steps from rules and from a small model, sent with one click or a number key." },
      { title: "Every chat", body: "The All chats tab shows each workspace and what it is doing.", tag: "Preview" },
      { title: "Build this plan", body: "When a Planner finishes, hand its plan to a Builder from the inbox.", tag: "Preview" },
      { title: "Library", body: "Search finished and archived work and restore archived workspaces.", tag: "Preview" },
      { title: "Weekly digest", body: "What merged, what is stuck and where tokens went. Off by default.", tag: "Preview" },
    ],
  },
  {
    id: "control",
    title: "Access and approvals",
    lead: "You choose what agents may do before the first one starts.",
    media: { shot: "orbit-access.png", crop: [22, 8, 56, 82], alt: "First run setup: Claude Code, Codex, Git and GitHub found, and the choice between Ask me first, Edit without asking and Just do it" },
    features: [
      { title: "Choose before the first run", body: "A new install asks whether agents should ask first, edit without asking or just do it. Existing installs keep their settings.", tag: "Preview" },
      { title: "Approvals inbox", body: "When the CLI forwards a risky action, answer it from the Inbox or Mission control. Configure the rules in Settings > Agents." },
      { title: "Project trust", body: "A newly added repository runs no agents, checks, scripts or terminals until you trust it." },
      { title: "Read-only roles", body: "Planner and Reviewer are held to read-only by the agent's sandbox and tool allowlist, not only by the prompt." },
      { title: "Limited automation", body: "Slack and automatic review comment tasks start with limited access unless you allow more.", tag: "Preview" },
      { title: "Welcome and sample project", body: "A short tour, then one page to check Git and the agent CLIs and open a folder or a sample project.", tag: "Preview" },
    ],
  },
  {
    id: "agents",
    title: "Chats and agents",
    lead: "Claude Code and Codex, side by side, each in its own worktree.",
    media: { shot: "orbit-workspace.png", alt: "A chat fixing a crash, with a failing check card and the prompt box" },
    features: [
      { title: "Claude Code and Codex", body: "Both streamed live, with text, thinking and tool calls folded into groups. Real CLIs, your own accounts." },
      { title: "One worktree per task", body: "Each workspace is a git worktree on its own branch. Agents never touch your main checkout." },
      { title: "New chat", body: "Choose a project and agent and write the task. Options holds goals, splitting, templates and issues.", keys: [["Ctrl", "N"]], tag: "Preview" },
      { title: "Follow-ups and interrupts", body: "Stop a turn with Esc, carry on, and resume after a restart.", keys: [["Esc"]] },
      { title: "Steer mid-turn", body: "Codex takes a message as a steer; Claude queues it." },
      { title: "Images and files", body: "Paste, drop or attach them. Images reach the agent natively; files arrive as paths." },
      { title: "Context and cost", body: "A context meter, per-turn tokens and cost, and a usage report." },
      { title: "Agent plan", body: "The agent's own todo list at the end of the chat, with progress in the sidebar.", tag: "Preview" },
      { title: "How much to show", body: "Just the answers, steps, or everything the agent sends.", keys: [["Ctrl", "O"]], tag: "Preview" },
      { title: "Model and effort", body: "Pick both from one menu in the prompt box. Model lists come from the agent CLIs.", tag: "Preview" },
      { title: "Best of N", body: "Run one prompt as two to four attempts, compare them and keep one.", tag: "Preview" },
      { title: "Dictation", body: "Use the mic button or hold the shortcut. Speech recognition runs on your computer.", keys: [["Ctrl", "Shift", "Space"]], tag: "Preview" },
      { title: "Hands-free and read-aloud", body: "Talk, pause, and it sends. Replies are read back with a voice that runs on your computer.", tag: "Preview" },
      { title: "Sidebar", body: "Needs you, Working, Recent and Projects. Pin the chats you return to.", tag: "Preview" },
      { title: "Unread markers", body: "A workspace that finishes while you are elsewhere stays marked." },
      { title: "Desktop notifications", body: "When an agent finishes or fails and the window is in the background.", tag: "Preview" },
      { title: "Archive and restore", body: "Archiving removes the worktree and keeps the branch." },
      { title: "Clean up merged work", body: "Find worktrees of merged branches, with a dry run first." },
      { title: "Open in your editor", body: "VS Code, Cursor, Zed, Windsurf or JetBrains.", tag: "Preview" },
      { title: "Worktree setup", body: "Per-repo setup and run scripts, with ignored files such as .env copied in.", tag: "Preview" },
    ],
  },
  {
    id: "code",
    title: "Code view",
    lead: "An editor that follows the agent.",
    media: { shot: "orbit-code-watch.png", alt: "Code view in Watch mode with the files the agent edited open" },
    features: [
      { title: "A real editor", body: "Explorer, tabs, quick open, find and replace, themed for both app themes.", keys: [["Alt", "2"]] },
      { title: "Watch mode", body: "Follows the agent as it edits, with gutter marks and a timeline for each turn." },
      { title: "Integrated terminal", body: "Several tabs, in your own shell.", keys: [["Ctrl", "`"]] },
      { title: "Project search", body: "Regex, case, whole word and globs.", keys: [["Ctrl", "Shift", "F"]] },
      { title: "Git gutter and diffs", body: "Side-by-side against HEAD or the base branch." },
      { title: "Ask about a selection", body: "Send lines and a question to the workspace's agent.", keys: [["Ctrl", "I"]] },
      { title: "Live typing", body: "See edits stream in as they are written.", tag: "Preview" },
      { title: "Manual mode", body: "Edit by hand; agent changes don't silently overwrite unsaved work.", tag: "Preview" },
      { title: "Diff comments", body: "Comment on lines and send them to the agent as one message.", tag: "Preview" },
      { title: "Time travel", body: "Step through a workspace's turns and see each file as it was.", tag: "Preview" },
    ],
  },
  {
    id: "review",
    title: "Review",
    lead: "Your agents' changes and your pull requests, in one queue.",
    media: { shot: "orbit-review-pr.png", alt: "The Review view on a GitHub pull request with its files and comment threads" },
    features: [
      { title: "One review queue", body: "Local workspaces with changes and pull requests waiting on you.", keys: [["Alt", "6"]], tag: "Preview" },
      { title: "Review your agent's work", body: "A workspace's changes against its base, file by file, with viewed marks." },
      { title: "Comment and send back", body: "Comment on a line or a range, including removed lines, then send it all to the agent.", tag: "Preview" },
      { title: "GitHub pull requests", body: "Comment, suggest changes, reply, resolve, then Comment, Approve or Request changes.", tag: "Preview" },
      { title: "Careful diffs", body: "Unified or split, word-level changes, hidden whitespace, and only what changed since your last review.", tag: "Preview" },
      { title: "Images and Markdown", body: "Image comparisons, and rendered Markdown and SVG.", tag: "Preview" },
      { title: "Check out and merge", body: "Check a PR out into a workspace, request reviewers and merge.", tag: "Preview" },
    ],
  },
  {
    id: "goals",
    title: "Goals and splits",
    lead: "Set the outcome, or split the job between agents.",
    media: { shot: "orbit-split.png", alt: "A task split into parts for Claude and Codex, shown as a card in the chat" },
    features: [
      { title: "Goal mode", body: "An objective and acceptance checks. The agent keeps going within a budget and stops when stuck or when it needs you.", tag: "Preview" },
      { title: "Test-first goals", body: "The agent writes a failing test, Orbit checks that it failed, then the agent implements.", tag: "Preview" },
      { title: "Split into parts", body: "One prompt becomes parts that run on Claude and Codex in parallel, reviewed by the other agent and merged into a lead workspace.", tag: "Preview" },
      { title: "Pair mode", body: "A cheap model reads the agent's edits and leaves short warnings.", tag: "Preview" },
      { title: "Live preview", body: "The worktree's app beside the chat, with a screenshot after each turn.", tag: "Preview" },
    ],
  },
  {
    id: "memory",
    title: "Memory",
    lead: "Notes every agent reads, approved by you.",
    media: { shot: "orbit-memory.png", alt: "The Memory view with a personal note and one suggestion to review" },
    features: [
      { title: "Shared notes", body: "Personal and per-repo notes, in plain Markdown.", keys: [["Alt", "7"]], tag: "Preview" },
      { title: "Suggested notes", body: "After a substantial turn Orbit suggests notes. You approve them.", tag: "Preview" },
      { title: "Hand-off brief", body: "A new session starts with the goal, decisions, what is done and what is left.", tag: "Preview" },
    ],
  },
  {
    id: "profiles",
    title: "Roles and plugins",
    lead: "Give an agent a job, and the tools for it.",
    media: { shot: "orbit-plugins.png", alt: "The Plugins page listing skills, with tabs for MCP servers and installed packs" },
    features: [
      { title: "Six profiles", body: "Builder, Debugger, Planner, Reviewer, Shipper and Ticket writer. Switch mid-session." },
      { title: "Optional roles", body: "Add a role under New chat > Options, or set a default.", tag: "Preview" },
      { title: "shipkit, built in", body: "ship, preflight, fix-ci, address-comments, rebase, write-ticket and start-issue." },
      { title: "Skill packs", body: "Install from a git URL. Enable, disable, update or remove. Codex gets them inlined.", keys: [["/"]] },
      { title: "Plugins page", body: "Skills, MCP servers and installed packs in one place.", tag: "Preview" },
      { title: "Shared MCP servers", body: "Add a server once for Claude and Codex.", tag: "Preview" },
      { title: "Your Claude plugins", body: "Plugins installed for Claude Code work inside Claude workspaces.", tag: "Preview" },
      { title: "Task templates", body: "Reusable tasks with blanks to fill in.", tag: "Preview" },
    ],
  },
  {
    id: "context",
    title: "Context and usage",
    lead: "See what your sessions use.",
    media: { shot: "orbit-usage.png", alt: "Usage settings showing Claude and Codex plan limits and tokens used over fourteen days" },
    features: [
      { title: "Usage report", body: "Tokens, cost and turns, by chat and by agent." },
      { title: "Compact or start fresh", body: "Compact the conversation, or begin a new session in the same workspace." },
      { title: "Plan limits", body: "Claude and Codex five-hour and weekly limits, with a quiet warning near them.", tag: "Preview" },
      { title: "Outcomes", body: "Merge rate, turns and cost per merged PR by agent, model and role.", tag: "Preview" },
      { title: "Run postmortem", body: "Ask why a run went wrong and save the lesson to repo memory.", tag: "Preview" },
      { title: "Search and share", body: "Search every chat, including archived ones, or share a run as one HTML file with secrets and home paths redacted.", tag: "Preview" },
    ],
  },
  {
    id: "folders",
    title: "Across repos",
    lead: "Changes rarely stop at one repository.",
    media: { shot: "orbit-folders.png", alt: "The prompt box menu with Attach folder, scheduling, skills and pair mode" },
    features: [
      { title: "Attach folders", body: "Give an agent other projects to read. Read-only by default." },
      { title: "Related projects", body: "Found from package.json, Cargo.toml, pyproject and go.mod, attached in one click." },
      { title: "Edit across repos", body: "Make an attached project editable and it gets its own worktree and branch." },
      { title: "Always attach", body: "Per repo, the folders that come with every new workspace." },
    ],
  },
  {
    id: "ship",
    title: "Ship and GitHub",
    lead: "From a finished change to a merged pull request.",
    media: { shot: "orbit-ship.png", alt: "The Ship panel showing one failing check, a Fix checks button and the changed files" },
    features: [
      { title: "One-click Ship", body: "Commit, push and open a draft pull request.", keys: [["Ctrl", "Shift", "G"]] },
      { title: "Live PR status", body: "Checks refresh while they run.", tag: "Preview" },
      { title: "Fix checks, address comments, rebase", body: "Each is one button that hands the work back to the agent." },
      { title: "Ready and merge", body: "Merge waits for green checks. Merge method and branch deletion are in Settings." },
      { title: "Issues", body: "Search your repo's issues, then start or plan from one.", keys: [["Alt", "5"]] },
      { title: "Write a ticket", body: "Turn rough notes into a GitHub issue." },
      { title: "Auto-address review comments", body: "The agent fixes new comments, replies and resolves. Off, suggest or auto per repo.", tag: "Preview" },
      { title: "Stacked PRs", body: "Split a large change into a stack and restack as lower PRs merge.", tag: "Preview" },
      { title: "Release helper", body: "For your own repos: version bump, changelog from merged PRs and a tag.", tag: "Preview" },
      { title: "Linear and Slack", body: "Start work from a Linear issue or a Slack mention.", tag: "Preview" },
      { title: "Debug from clipboard", body: "Paste a stack trace or screenshot to start a Debugger.", tag: "Preview" },
    ],
  },
  {
    id: "trunk",
    title: "A clean trunk",
    lead: "Short branches and small commits.",
    media: { shot: "orbit-settings-git.png", alt: "Git settings for save points, checks before Ship and merging" },
    features: [
      { title: "Save points", body: "Orbit commits after every turn with changes and squashes before Ship. Undo last turn rolls one back." },
      { title: "Rewind or branch", body: "Return to an earlier turn, or branch a new workspace from it.", tag: "Preview" },
      { title: "Tidy after merge", body: "Archive the chat, remove the worktree and delete the branch, each a setting." },
      { title: "Auto-sync", body: "Idle workspaces move onto the latest base; conflicts land in the inbox.", tag: "Preview" },
      { title: "Overlap detection", body: "See when two live workspaces touch the same files.", tag: "Preview" },
      { title: "Written by a model", body: "Save-point messages and PR descriptions written from the change.", tag: "Preview" },
    ],
  },
  {
    id: "simplify",
    title: "Simplify",
    lead: "Make the code simpler without changing what it does.",
    media: { shot: "orbit-simplify.png", alt: "The Simplify panel listing candidates with risk levels" },
    features: [
      { title: "A read-only find pass", body: "It lists what could be simpler, with a reason and a risk level." },
      { title: "Applied one at a time", body: "Orbit runs your checks, then commits each change or puts it back." },
      { title: "Weekly simplify", body: "A routine that opens a draft PR with the week's cleanups.", tag: "Preview" },
    ],
  },
  {
    id: "routines",
    title: "Routines",
    lead: "Work that runs on a schedule.",
    media: { shot: "orbit-routines.png", alt: "The Routines page with five routines switched on" },
    features: [
      { title: "Scheduled messages", body: "Once, hourly, daily, weekdays, weekly or cron.", keys: [["Alt", "3"]] },
      { title: "Fresh or standing", body: "Each run gets a new workspace, or keeps the same one." },
      { title: "Run now, and history", body: "Trigger a routine and see past runs." },
      { title: "Catches up", body: "Runs while Orbit is open. Missed runs catch up once." },
    ],
  },
  {
    id: "models",
    title: "Local models",
    lead: "Run the small background jobs on your own machine.",
    media: { shot: "orbit-settings-models.png", alt: "Model settings with the default model and per-task choices" },
    features: [
      { title: "Ollama or any OpenAI-compatible server", body: "Use it for suggestions, names, commit messages, summaries and PR drafts, with fallback to Claude.", tag: "Preview" },
      { title: "Connection and tasks", body: "See status and installed models, test, and choose per task.", tag: "Preview" },
      { title: "Names from your first prompt", body: "Off by default.", tag: "Preview" },
      { title: "Agents on local models", body: "Experimental. Works best with larger, tool-capable models.", tag: "Preview" },
    ],
  },
  {
    id: "mobile",
    title: "Orbit Mobile",
    lead: "The fleet, in your pocket. The iPhone app isn't publicly released yet; the desktop side is in Preview.",
    media: { shot: "mobile-workspaces.png", phone: "mobile-activity.png", alt: "Orbit Mobile's workspaces dashboard and a workspace's activity timeline" },
    features: [
      { title: "Pair with a QR code", body: "Scan the code in Orbit's settings.", tag: "Preview" },
      { title: "End-to-end encrypted", body: "Messages are encrypted after the pairing handshake.", tag: "Preview" },
      { title: "Live transcripts", body: "Follow every workspace, with file edits as hunks.", tag: "Preview" },
      { title: "Send and stop", body: "Answer an agent or interrupt a turn.", tag: "Preview" },
      { title: "Push when a turn finishes", body: "The notification carries the name and status only.", tag: "Preview" },
    ],
  },
  {
    id: "craft",
    title: "Look and keys",
    lead: "Quiet by design, usable from the keyboard.",
    media: { shot: "orbit-settings-shortcuts.png", alt: "The keyboard shortcuts page in Orbit's settings" },
    features: [
      { title: "Void and Paper", body: "A dark theme and a light one.", keys: [["Ctrl", "K"], ["Ctrl", "T"]], tag: "Preview" },
      { title: "Colour means something", body: "The interface is greyscale. Colour shows status." },
      { title: "VS Code keybindings", body: "Rebind any command, with a warning when two keys collide.", tag: "Preview" },
      { title: "Search everything", body: "Commands, workspaces, skills and transcript matches.", keys: [["Ctrl", "Shift", "P"]], tag: "Preview" },
      { title: "Focus mode", body: "Hide everything but the chat.", keys: [["Ctrl", "K"], ["Z"]] },
      { title: "Ship panel on request", body: "It opens only when you ask." },
      { title: "Jump by number", body: "The first nine workspaces are one shortcut away.", keys: [["Ctrl", "1–9"]] },
      { title: "Diagnostics and reports", body: "Copy diagnostics, or build a problem report you read first. Orbit sends nothing.", tag: "Preview" },
    ],
  },
];

// Counts, all derived from the list above. Preview features are included and labelled.
export const featureCount = chapters.reduce((n, c) => n + c.features.length, 0);
export const previewCount = chapters.reduce((n, c) => n + c.features.filter((f) => f.tag === "Preview").length, 0);
export const areaCount = chapters.length;
