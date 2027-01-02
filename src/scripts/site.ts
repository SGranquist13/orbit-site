import { initDemoVideos } from "./demo-video";
import { initOrbits } from "./orbit";

const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
initOrbits(reduced);
initDemoVideos();

/* Phone menu: close it once a link is chosen, or on Escape or an outside tap. */
const menu = document.querySelector<HTMLDetailsElement>("[data-menu]");
if (menu) {
  menu.addEventListener("click", (e) => {
    if ((e.target as Element).closest("a")) menu.open = false;
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && menu.open) {
      menu.open = false;
      menu.querySelector("summary")?.focus();
    }
  });
  document.addEventListener("pointerdown", (e) => {
    if (!menu.contains(e.target as Node)) menu.open = false;
  });
}

/* Features page: mark the chapter in view in the side index and the phone chip bar. */
const chapters = [...document.querySelectorAll<HTMLElement>("[data-chapter]")];
if (chapters.length) {
  const links = [...document.querySelectorAll<HTMLAnchorElement>("[data-index]")];
  const track = document.querySelector<HTMLElement>("[data-chips-track]");
  let current = "";
  const update = () => {
    let id = chapters[0].dataset.chapter!;
    for (const c of chapters) if (c.getBoundingClientRect().top < window.innerHeight * 0.35) id = c.dataset.chapter!;
    if (id === current) return;
    current = id;
    for (const a of links) {
      const on = a.dataset.index === id;
      if (on) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
      if (on && track?.contains(a)) track.scrollTo({ left: a.offsetLeft - track.clientWidth / 2 + a.clientWidth / 2 });
    }
  };
  window.addEventListener("scroll", update, { passive: true });
  update();
}
