/**
 * The page's videos. One plays at a time: the most central window that is nearly all in view. Each plays
 * once and rests on its last frame. Nothing plays off screen, in a hidden tab, when the visitor asks for
 * less motion, or after they pause one (that choice is remembered).
 */
const KEY = "orbit-demos";
const icon = (shapes: string) => `<svg viewBox="0 0 24 24" aria-hidden="true">${shapes}</svg>`;
const PLAY = icon('<path class="solid" d="M7 4l13 8-13 8z"/>');
const PAUSE = icon('<rect class="solid" x="6" y="5" width="3" height="14"/><rect class="solid" x="15" y="5" width="3" height="14"/>');
const AGAIN = icon('<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>');
const FULL = icon('<path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/>');
const phone = window.matchMedia("(max-width: 639px)");
const calm = window.matchMedia("(prefers-reduced-motion: reduce)");

class Player {
  readonly win: HTMLElement;
  /** The window plus the controls around it. */
  private box: HTMLElement;
  private time: HTMLElement | null;
  private name: string;
  readonly main: boolean;
  private small = document.createElement("button");
  private full = document.createElement("button");
  private big: HTMLButtonElement | null;
  private steps: HTMLButtonElement[];
  private starts: number[];
  private raf = 0;

  constructor(readonly video: HTMLVideoElement, private hold: (v: boolean) => void, private solo: (p: Player) => void, private next: () => void) {
    this.win = video.closest<HTMLElement>(".win")!;
    this.box = video.closest<HTMLElement>(".demo-video") ?? this.win;
    this.time = this.box.querySelector(".dv-time");
    this.name = this.win.dataset.title ?? "";
    this.big = this.box.querySelector(".dv-play");
    this.main = !!this.big;
    this.steps = [...this.box.querySelectorAll<HTMLButtonElement>(".dv-steps button")];
    this.starts = this.steps.map((b) => Number(b.dataset.at));
    video.controls = false;
    this.small.type = "button";
    this.small.className = "demo-toggle";
    if (this.main) {
      const tools = this.box.querySelector(".dv-controls")!;
      tools.prepend(this.small);
      if (document.fullscreenEnabled) {
        this.full.type = "button";
        this.full.className = "demo-toggle dv-full";
        this.full.innerHTML = `${FULL}<span>Full screen</span>`;
        this.full.title = "Full screen";
        this.full.addEventListener("click", () => {
          this.source();
          void video.requestFullscreen().then(() => { video.controls = true; if (!video.ended) this.play(); }).catch(() => {});
        });
        tools.append(this.full);
      }
    } else {
      // Never inside the window: a button there reads as part of the app.
      const arrow = this.win.closest(".product")?.querySelector(".p-top .arrow");
      if (arrow) arrow.before(this.small);
      else this.win.after(this.small);
    }

    this.big?.addEventListener("click", () => this.start());
    this.small.addEventListener("click", () => { if (video.paused) this.start(); else { hold(true); video.pause(); } });
    this.steps.forEach((b, i) => b.addEventListener("click", () => {
      const jump = () => { video.currentTime = this.starts[i] + 0.01; this.start(); };
      this.source();
      if (video.readyState) jump();
      else { video.addEventListener("loadedmetadata", jump, { once: true }); video.load(); }
    }));
    video.addEventListener("play", () => { this.label(); this.raf ||= requestAnimationFrame(this.loop); });
    video.addEventListener("playing", () => video.classList.add("on"));
    for (const e of ["pause", "seeked"]) video.addEventListener(e, () => this.label());
    video.addEventListener("ended", () => { this.label(); this.next(); });
    this.label();
  }

  /** Small windows have a tighter crop for phones; picked once, when first needed. */
  private source() {
    const v = this.video;
    if (!v.getAttribute("src")) v.src = (phone.matches && v.dataset.phone) || v.dataset.src!;
  }

  private loop = () => {
    this.paint();
    this.raf = this.video.paused ? 0 : requestAnimationFrame(this.loop);
  };

  private paint() {
    const t = this.video.currentTime;
    const end = this.video.duration || Infinity;
    const s = Math.floor(t + 0.05); // the last frame is a hair short of the full second
    if (this.time) this.time.firstChild!.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
    const now = this.starts.findLastIndex((s) => t >= s);
    this.steps.forEach((b, i) => {
      const to = this.starts[i + 1] ?? end;
      b.style.setProperty("--p", String(t ? Math.max(0, Math.min(1, (t - this.starts[i]) / (to - this.starts[i]))) : 0));
      if (i === now && t > 0) b.setAttribute("aria-current", "step");
      else b.removeAttribute("aria-current");
    });
  }

  label() {
    const v = this.video;
    this.small.hidden = this.full.hidden = this.main && phone.matches;
    this.small.innerHTML = v.ended ? `${AGAIN}<span>Watch again</span>` : v.paused ? `${PLAY}<span>Play video</span>` : `${PAUSE}<span>Pause video</span>`;
    this.small.title = this.small.textContent ?? "";
    if (!this.main) this.small.setAttribute("aria-label", `${this.small.textContent}: ${this.name}`);
    // The large button is the way in; once it has started, the small one is enough.
    if (this.big) this.big.hidden = !phone.matches && (!v.paused || v.currentTime > 0);
    this.paint();
  }

  /** How much of the window shows, as a share of what could. */
  seen() {
    const r = this.win.getBoundingClientRect();
    return (Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)) / Math.min(r.height, innerHeight);
  }
  away() {
    const r = this.win.getBoundingClientRect();
    return Math.abs((r.top + r.bottom) / 2 - innerHeight / 2);
  }
  /** On a phone the main video waits for a tap: it is only readable full screen. */
  get waiting() { return !this.video.ended && !(this.main && phone.matches) && this.seen() > 0.85; }

  play() {
    this.source();
    this.solo(this);
    void this.video.play().catch(() => this.label());
  }

  private start() {
    this.hold(false);
    const v = this.video;
    if (this.main && phone.matches) {
      const inline = () => this.win.querySelector(".dv-screen")!.classList.add("inline");
      v.controls = true;
      if (v.requestFullscreen) v.requestFullscreen().catch(inline);
      else inline();
    } else if (this.seen() < 0.95) this.win.scrollIntoView({ block: "center", behavior: calm.matches ? "auto" : "smooth" });
    this.play();
  }

  leaveFullscreen() {
    if (!this.main || document.fullscreenElement === this.video) return;
    if (!phone.matches) { this.video.controls = false; return; }
    if (this.win.querySelector(".dv-screen.inline")) return;
    this.video.pause();
    this.video.controls = false;
    this.label();
  }
}

export function initDemoVideos() {
  let held = false;
  try { held = localStorage.getItem(KEY) === "paused"; } catch { /* storage off */ }
  const hold = (v: boolean) => {
    held = v;
    try { localStorage.setItem(KEY, v ? "paused" : "playing"); } catch { /* storage off */ }
  };
  const solo = (one: Player) => players.forEach((p) => p !== one && !p.video.paused && p.video.pause());
  const follow = () => {
    if (document.fullscreenElement) return;
    const playing = players.find((p) => !p.video.paused);
    if (playing && playing.seen() > 0.85) return;
    const next = held || calm.matches || document.hidden ? undefined : players.filter((p) => p.waiting).sort((a, b) => a.away() - b.away())[0];
    // A window on its way out plays on until the next one is nearly all in view.
    if (!next && playing && playing.seen() >= 0.45) return;
    if (playing && !playing.win.querySelector(".inline")) playing.video.pause();
    next?.play();
  };
  const players = [...document.querySelectorAll<HTMLVideoElement>("video[data-src]")].map((v) => new Player(v, hold, solo, () => setTimeout(follow, 600)));
  document.addEventListener("fullscreenchange", () => players.forEach((p) => p.leaveFullscreen()));
  document.addEventListener("visibilitychange", () => (document.hidden ? players.forEach((p) => p.video.pause()) : follow()));
  window.addEventListener("scroll", follow, { passive: true });
  window.addEventListener("resize", () => { players.forEach((p) => p.label()); follow(); });
  follow();
}
