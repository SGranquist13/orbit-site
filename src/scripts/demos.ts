/**
 * Pointer demos on app windows: a drawn pointer moves and clicks while the window steps through real
 * frames of the app. One plays at a time (the most central one on screen), twice per visit into view,
 * then rests on its last frame. Nothing runs off screen, in a hidden tab, under reduced motion or
 * while paused.
 */
type Step = ["wait", number] | ["move", string, number] | ["frame", number] | ["click"];
const hold = (ms: number): Step => ["wait", ms];
const to = (point: string, ms: number): Step => ["move", point, ms];
const show = (i: number): Step => ["frame", i];
const click: Step = ["click"];

const SCRIPTS: Record<string, Step[]> = {
  // New chat, task typed, agent at work, its answer, Orbit's check running then passed, Ship.
  hero: [hold(700), to("input", 1000), click, show(1), hold(450), show(2), hold(450), to("start", 800), click, show(3), to("aside", 900), hold(700), show(4), hold(1500), show(5), hold(1600), to("ship", 900), click, show(6), hold(700), to("go", 800), show(7), hold(350), click, to("aside", 900), show(8), hold(900)],
  toolbox: [hold(800), to("go", 1200), show(1), hold(450), click, show(2), hold(300), to("aside", 900), show(3), hold(1200), show(4), hold(1400), show(5), hold(900)],
  record: [hold(500), to("plan", 900), hold(550), to("tested", 350), hold(450), to("reviewed", 350), hold(450), to("decisions", 350), hold(550), to("copy", 900), show(1), hold(400), click, show(2), hold(700), to("aside", 900), hold(400)],
  approval: [hold(1500), to("allow", 1300), show(1), hold(800), click, show(2), hold(300), to("aside", 900), hold(1500)],
};
const PLAYS = 2;
const REST = 3000;
const KEY = "orbit-demos";
const START = [0.74, 0.82];
/** Where the pointer goes after a click, clear of the text. */
const ASIDE = [0.94, 0.78];

type Variant = { frames: { src: string; srcset: string }[]; points: Record<string, number[]> };

const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

class Demo {
  plays = 0;
  t = 0;
  private script: Step[];
  private set: Record<string, Variant | null>;
  private variant = "";
  private frames: HTMLImageElement[] = [];
  private loading: Promise<unknown> | null = null;
  private ready = false;
  private pointer: HTMLElement;
  private ring: HTMLElement;
  readonly length: number;

  constructor(readonly el: HTMLElement) {
    this.script = SCRIPTS[el.dataset.demo!];
    this.set = JSON.parse(el.dataset.demoSet!);
    this.length = this.script.reduce((n, s) => n + (s[0] === "wait" ? s[1] : s[0] === "move" ? s[2] : 0), 0);
    el.insertAdjacentHTML("beforeend", '<span class="demo-ring" aria-hidden="true"></span><svg class="demo-pointer" aria-hidden="true" viewBox="0 0 18 22"><path d="M1.5 1.5v16l4-3.6 2.8 6.4 3.3-1.5-2.8-6.2 5.6-.4z" fill="#f4f4f5" stroke="#0b0b0d" stroke-width="1.3" stroke-linejoin="round"/></svg>');
    this.ring = el.querySelector<HTMLElement>(".demo-ring")!;
    this.pointer = el.querySelector<HTMLElement>(".demo-pointer")!;
    this.state("idle");
  }

  state(s: string) { this.el.dataset.state = s; }

  private current() {
    if ("s" in this.set && window.matchMedia("(max-width: 639px)").matches) return "s";
    if ("m" in this.set && window.matchMedia("(max-width: 1023px)").matches) return "m";
    return "d";
  }

  /** False where this size of screen only gets the still. */
  get playable() { return !!this.set[this.current()]; }

  /** Fetches the later frames, once, just before they are needed. */
  load(): boolean {
    const v = this.current();
    if (v !== this.variant) {
      this.variant = v;
      this.ready = false;
      this.frames.forEach((f) => f.remove());
      this.frames = this.set[v]!.frames.map(({ src, srcset }) => {
        const img = document.createElement("img");
        img.className = "frame";
        img.alt = "";
        img.setAttribute("aria-hidden", "true");
        img.sizes = this.el.dataset.sizes!;
        img.srcset = srcset;
        img.src = src;
        this.el.insertBefore(img, this.ring);
        return img;
      });
      const mine = (this.loading = Promise.all(this.frames.map((f) => f.decode())).then(
        () => { if (this.loading === mine) this.ready = true; },
        () => { if (this.loading === mine) this.variant = ""; },
      ));
    }
    return this.ready;
  }

  private frame(i: number) {
    this.frames.forEach((f, n) => f.classList.toggle("on", n < i));
    this.el.dataset.frame = String(i);
  }

  /** Draws the demo as it stands `this.t` ms into a play. */
  draw() {
    const points = this.set[this.variant]!.points;
    let at = 0, frame = 0, clicked = -1e9;
    let from = START, pos = START;
    for (const s of this.script) {
      if (at > this.t) break;
      if (s[0] === "frame") frame = s[1];
      else if (s[0] === "click") clicked = at;
      else if (s[0] === "wait") at += s[1];
      else {
        const goal = points[s[1]] ?? ASIDE;
        const k = ease(Math.min(1, (this.t - at) / s[2]));
        // A gentle arc: the path bows a little to one side of the straight line.
        const bow = Math.sin(Math.PI * k) * 0.09;
        pos = [from[0] + (goal[0] - from[0]) * k - (goal[1] - from[1]) * bow, from[1] + (goal[1] - from[1]) * k + (goal[0] - from[0]) * bow];
        from = goal;
        at += s[2];
      }
    }
    this.frame(frame);
    const since = this.t - clicked;
    const left = `${(pos[0] * 100).toFixed(2)}%`, top = `${(pos[1] * 100).toFixed(2)}%`;
    Object.assign(this.pointer.style, { left, top, transform: since < 160 ? "scale(.86)" : "" });
    this.pointer.classList.add("on");
    const r = since / 420;
    Object.assign(this.ring.style, r >= 0 && r < 1 ? { left, top, opacity: String(0.8 * (1 - r)), transform: `scale(${0.3 + 0.7 * r})` } : { opacity: "0" });
  }

  /** Advances by `dt` ms. Returns false once the last play is over. */
  tick(dt: number) {
    if (!this.load()) { this.state("loading"); return true; }
    this.state("playing");
    this.t += dt;
    if (this.t >= this.length + REST && this.plays + 1 < PLAYS) { this.plays++; this.t = 0; }
    this.draw();
    if (this.t >= this.length && this.plays + 1 >= PLAYS) {
      this.plays = PLAYS;
      this.pointer.classList.remove("on");
      this.state("done");
      return false;
    }
    return true;
  }

  get done() { return this.plays >= PLAYS; }

  /** Back to the still first frame. */
  reset() {
    this.t = 0;
    this.frame(0);
    this.pointer.classList.remove("on");
    this.ring.style.opacity = "0";
    this.state("idle");
  }
}

export function initDemos() {
  const els = [...document.querySelectorAll<HTMLElement>("[data-demo]")];
  if (!els.length || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const demos = els.map((el) => new Demo(el));
  let paused = false;
  try { paused = localStorage.getItem(KEY) === "paused"; } catch { /* storage off */ }
  let active: Demo | null = null;
  let raf = 0;
  let last = 0;

  const loop = (now: number) => {
    raf = 0;
    // A long frame (a stalled tab) never skips the demo ahead.
    const dt = Math.min(100, last ? now - last : 0);
    last = now;
    if (!active || paused || document.hidden) return;
    if (active.tick(dt)) raf = requestAnimationFrame(loop);
    else later(); // its turn is over: another window beside it may be waiting
  };
  const run = () => {
    if (!raf && active && !active.done && !paused && !document.hidden) { last = 0; raf = requestAnimationFrame(loop); }
  };
  const halt = () => { cancelAnimationFrame(raf); raf = 0; };

  /* The most central window that is mostly on screen gets to play. */
  const pick = () => {
    demos.forEach((d, i) => { if (buttons[i]) buttons[i].hidden = !d.playable; });
    const vh = window.innerHeight;
    let best: Demo | null = null;
    let near = Infinity;
    for (const d of demos) {
      const r = d.el.getBoundingClientRect();
      const seen = Math.min(r.bottom, vh) - Math.max(r.top, 0);
      if (seen <= 0 || !d.playable) {
        if (d.plays || d.t) { d.plays = 0; d.reset(); }
        continue;
      }
      if (d.done || seen < 0.6 * Math.min(r.height, vh)) continue;
      const off = Math.abs((r.top + r.bottom) / 2 - vh / 2);
      // The one already playing keeps the floor unless another is clearly more central.
      const score = d === active ? off - 80 : off;
      if (score < near) { near = score; best = d; }
    }
    if (best === active) return run();
    halt();
    if (active && !active.done) active.reset();
    active = best;
    run();
  };

  let queued = 0;
  const later = () => { queued ||= requestAnimationFrame(() => { queued = 0; pick(); }); };
  window.addEventListener("scroll", later, { passive: true });
  window.addEventListener("resize", later);
  document.addEventListener("visibilitychange", () => (document.hidden ? halt() : run()));

  const buttons = demos.map((d) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "demo-toggle";
    d.el.closest(".win")!.querySelector(".bar")!.append(b);
    b.addEventListener("click", () => {
      paused = !paused;
      try { localStorage.setItem(KEY, paused ? "paused" : "playing"); } catch { /* storage off */ }
      label();
      if (paused) { halt(); if (active) active.state(active.done ? "done" : "paused"); }
      else {
        // Play also restarts the demo you pressed it on once it has finished.
        if (d.done) { d.plays = 0; d.reset(); }
        halt();
        if (active && active !== d && !active.done) active.reset();
        active = d;
        run();
      }
    });
    return b;
  });
  const label = () => {
    for (const b of buttons)
      b.innerHTML = paused
        ? '<svg viewBox="0 0 8 9" aria-hidden="true"><path d="M0 0l8 4.5L0 9z"/></svg><span>Play demo</span>'
        : '<svg viewBox="0 0 8 9" aria-hidden="true"><path d="M0 0h2.6v9H0zM5.4 0H8v9H5.4z"/></svg><span>Pause demo</span>';
  };
  label();
  pick();
}
