/**
 * The home page's video. It plays once when its window is almost fully in view and nothing asks for less
 * motion, stops when it leaves, and rests on its last frame. Pausing by hand keeps it paused.
 */
const KEY = "orbit-demos"; // shared with the smaller demos
const PLAY = '<svg viewBox="0 0 8 9" aria-hidden="true"><path d="M0 0l8 4.5L0 9z"/></svg>';
const PAUSE = '<svg viewBox="0 0 8 9" aria-hidden="true"><path d="M0 0h2.6v9H0zM5.4 0H8v9H5.4z"/></svg>';

export function initDemoVideo() {
  const win = document.querySelector<HTMLElement>(".demo-video");
  if (!win) return;
  const video = win.querySelector("video")!;
  const screen = win.querySelector<HTMLElement>(".dv-screen")!;
  const big = win.querySelector<HTMLButtonElement>(".dv-play")!;
  const steps = [...win.querySelectorAll<HTMLButtonElement>(".dv-steps button")];
  const starts = steps.map((b) => Number(b.dataset.at));
  const phone = window.matchMedia("(max-width: 639px)");
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  let held = false;
  try { held = localStorage.getItem(KEY) === "paused"; } catch { /* storage off */ }

  video.controls = false;
  big.hidden = false;
  const small = document.createElement("button");
  small.type = "button";
  small.className = "demo-toggle";
  win.querySelector(".bar")!.append(small);

  const paint = () => {
    const t = video.currentTime;
    const end = video.duration || Infinity;
    const now = starts.findLastIndex((s) => t >= s);
    steps.forEach((b, i) => {
      const to = starts[i + 1] ?? end;
      b.style.setProperty("--p", String(t ? Math.max(0, Math.min(1, (t - starts[i]) / (to - starts[i]))) : 0));
      b.toggleAttribute("aria-current", i === now && t > 0);
      if (i === now && t > 0) b.setAttribute("aria-current", "step");
    });
  };
  const label = () => {
    small.hidden = phone.matches;
    small.innerHTML = video.ended ? `${PLAY}<span>Watch again</span>` : video.paused ? `${PLAY}<span>Play video</span>` : `${PAUSE}<span>Pause video</span>`;
    // The large button is the way in; once it has started, the small one is enough.
    big.hidden = !phone.matches && (!video.paused || video.currentTime > 0);
    paint();
  };
  let raf = 0;
  const loop = () => { paint(); raf = video.paused ? 0 : requestAnimationFrame(loop); };
  const play = () => void video.play().catch(label);
  const choose = (v: boolean) => { held = v; };

  const seen = () => {
    const r = win.getBoundingClientRect();
    const shown = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
    return shown / Math.min(r.height, innerHeight);
  };
  const follow = () => {
    if (phone.matches || document.fullscreenElement) return;
    const s = seen();
    if (s < 0.45 && !video.paused) video.pause();
    else if (s > 0.85 && video.paused && !video.ended && !held && !calm.matches && !document.hidden) play();
  };
  const start = () => {
    choose(false);
    if (phone.matches) {
      const v = video as HTMLVideoElement & { webkitEnterFullscreen?: () => void };
      const inline = () => screen.classList.add("inline");
      video.controls = true;
      big.hidden = true;
      if (v.requestFullscreen) v.requestFullscreen().catch(inline);
      else if (v.webkitEnterFullscreen) { inline(); }
      else inline();
    } else if (seen() < 0.95) win.scrollIntoView({ block: "center", behavior: calm.matches ? "auto" : "smooth" });
    play();
  };

  big.addEventListener("click", start);
  small.addEventListener("click", () => { if (video.paused) start(); else { choose(true); video.pause(); } });
  steps.forEach((b, i) => b.addEventListener("click", () => {
    const jump = () => { video.currentTime = starts[i] + 0.01; start(); };
    if (video.readyState) jump();
    else { video.addEventListener("loadedmetadata", jump, { once: true }); video.load(); }
  }));
  video.addEventListener("play", () => { label(); raf ||= requestAnimationFrame(loop); });
  for (const e of ["pause", "ended", "seeked"]) video.addEventListener(e, label);
  document.addEventListener("fullscreenchange", () => {
    if (document.fullscreenElement !== video && phone.matches) { video.pause(); video.controls = false; label(); }
  });
  document.addEventListener("visibilitychange", () => (document.hidden ? video.pause() : follow()));
  window.addEventListener("scroll", follow, { passive: true });
  window.addEventListener("resize", () => { label(); follow(); });
  label();
  follow();
}
