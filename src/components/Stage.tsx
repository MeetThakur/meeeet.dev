"use client";

import { useEffect, useRef, useState } from "react";
import type { Stats } from "../data/defaultStats";
import type { Skill } from "../world/types";
import type { World } from "../world/world";

const nav = [
  ["About", "about"],
  ["Ratings", "ratings"],
  ["Projects", "projects"],
  ["Skills", "skills"],
  ["Contact", "contact"],
] as const;

/* Runs the wall: draws the marble run over the page, slides the page under it, and keeps
   links, keyboard focus and resizing working while it does. Without WebGL, or with reduced
   motion set, none of this mounts and the page is an ordinary painted page. */
export function Stage({ stats, skills, children }: { stats: Stats; skills: Skill[]; children: React.ReactNode }) {
  const wall = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const world = useRef<World | null>(null);
  const board = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState(false);
  const [sound, setSound] = useState(false);
  const [auto, setAuto] = useState(false);
  const [here, setHere] = useState("");

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const w = wall.current!, c = canvas.current!;
    let gone = false, off = () => {};

    (async () => {
      await document.fonts.ready;
      const { World, tallest } = await import("../world/world");
      if (gone) return;
      document.documentElement.classList.add("run");
      history.scrollRestoration = "manual";
      let W: World;
      try {
        W = new World({
          canvas: c, wall: w, stats, skills,
          onReady: () => setLive(true),
          onFail: () => {
            off();
            setLive(false);
          },
          onBand: () => {
            const bands = [...w.querySelectorAll<HTMLElement>("[data-paint]")];
            const top = -w.getBoundingClientRect().top + innerHeight * 0.4;
            let b = bands[0];
            for (const el of bands) if (el.offsetTop <= top) b = el;
            setHere(b.dataset.part ?? "");
          },
        });
      } catch {
        document.documentElement.classList.remove("run");
        return;
      }
      world.current = W;

      // The board steps aside on the way down, and comes back when you turn round or reach for it
      let seen = scrollY, turn = 0;
      const tuck = (on: boolean) => board.current?.classList.toggle("is-tucked", on);
      const scrolled = () => {
        const d = scrollY - seen;
        seen = scrollY;
        turn = Math.sign(d) === Math.sign(turn) ? turn + d : d;
        if (W.auto || scrollY < innerHeight * 0.3 || turn < -30) tuck(false);
        else if (turn > 50) tuck(true);
      };
      const move = (e: PointerEvent) => {
        W.point(e.clientX, e.clientY);
        if (e.pointerType === "mouse" && e.clientY > innerHeight - 90) tuck(false);
        const free = e.pointerType === "mouse" && !(e.target as Element).closest("a,button,input,textarea,label");
        document.documentElement.classList.toggle("can-press", free && W.touches(e.clientX, e.clientY));
      };
      let down = { x: 0, y: 0 };
      const press = (e: PointerEvent) => (down = { x: e.clientX, y: e.clientY });
      const click = (e: MouseEvent) => {
        if ((e.target as Element).closest("a,button,input,textarea,label")) return;
        if (Math.hypot(e.clientX - down.x, e.clientY - down.y) < 8) W.press(e.clientX, e.clientY);
      };
      const halt = () => W.stop();
      const key = (e: KeyboardEvent) => {
        if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " ", "Escape"].includes(e.key)) W.stop();
      };
      const posted = () => W.posted();
      const goTo = (id: string, smooth = true) => {
        const el = document.getElementById(id);
        if (!el) return;
        W.stop();
        const y = el.getBoundingClientRect().top - w.getBoundingClientRect().top;
        scrollTo({ top: W.scrollFor(id === "top" ? 0 : y), behavior: smooth ? "smooth" : "auto" });
      };
      const link = (e: MouseEvent) => {
        const a = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
        if (!a) return;
        e.preventDefault();
        const id = a.hash.slice(1), to = document.getElementById(id);
        history.replaceState(null, "", a.hash);
        goTo(id);
        // the next Tab carries on from here, as it would after an ordinary jump
        to?.setAttribute("tabindex", "-1");
        to?.focus({ preventScroll: true });
      };
      // Tabbing to something off screen brings its part of the wall into view
      const focus = (e: FocusEvent) => {
        const el = e.target as HTMLElement;
        w.scrollTop = 0;
        w.parentElement!.scrollTop = 0;
        if (el.matches("section")) return;
        const r = el.getBoundingClientRect();
        if (r.top > 90 && r.bottom < innerHeight - 40) return;
        const y = r.top - w.getBoundingClientRect().top;
        scrollTo({ top: W.scrollFor(y - innerHeight * 0.4) });
      };
      let width = innerWidth, height = tallest(), timer = 0;
      const resize = () => {
        // a phone's address bar or keyboard is not a new layout
        const h = tallest();
        if (innerWidth === width && h === height) return;
        width = innerWidth;
        height = h;
        clearTimeout(timer);
        timer = window.setTimeout(() => {
          const at = scrollY / Math.max(1, W.length);
          W.layout();
          scrollTo(0, at * W.length);
        }, 120);
      };
      addEventListener("scroll", scrolled, { passive: true });
      addEventListener("pointermove", move, { passive: true });
      addEventListener("pointerdown", press, { passive: true });
      addEventListener("click", click);
      document.addEventListener("click", link);
      addEventListener("wheel", halt, { passive: true });
      addEventListener("touchstart", halt, { passive: true });
      addEventListener("keydown", key);
      w.addEventListener("focusin", focus);
      addEventListener("resize", resize);
      addEventListener("letter:posted", posted);
      if (location.hash.length > 1) goTo(location.hash.slice(1), false);
      off = () => {
        off = () => {};
        world.current = null;
        clearTimeout(timer);
        removeEventListener("scroll", scrolled);
        removeEventListener("pointermove", move);
        removeEventListener("pointerdown", press);
        removeEventListener("click", click);
        document.removeEventListener("click", link);
        removeEventListener("wheel", halt);
        removeEventListener("touchstart", halt);
        removeEventListener("keydown", key);
        w.removeEventListener("focusin", focus);
        removeEventListener("resize", resize);
        removeEventListener("letter:posted", posted);
        W.dispose();
        document.documentElement.classList.remove("run");
        document.body.style.height = "";
        w.style.transform = "";
      };
    })();
    return () => {
      gone = true;
      off();
    };
  }, [stats, skills]);

  return (
    <>
      <a className="skip" href="#about">Skip to content</a>
      <div className="frame">
        <div className="wall" ref={wall}>{children}</div>
      </div>
      <canvas className={`stage${live ? " is-live" : ""}`} ref={canvas} aria-hidden="true" />
      <div className="board" ref={board}>
        <nav aria-label="Main">
          <ul>
            {nav.map(([name, id]) => (
              <li key={id}>
                <a href={`#${id}`} aria-current={here === id ? "true" : undefined}>{name}</a>
              </li>
            ))}
          </ul>
        </nav>
        {live && (
          <div className="board__switches" role="group" aria-label="Marble run">
            <button
              type="button"
              aria-pressed={auto}
              onClick={() => {
                const W = world.current!;
                if (auto) return W.stop();
                setAuto(true);
                W.play(() => setAuto(false));
              }}
            >
              <i aria-hidden="true" />
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d={auto ? "M6 4h4.500v16H6zM13.500 4H18v16h-4.500z" : "M6 3.500 20 12 6 20.500z"} /></svg>
              <span>Let it run</span>
            </button>
            <button
              type="button"
              aria-pressed={sound}
              onClick={() => {
                world.current!.sound.enable(!sound);
                setSound(!sound);
              }}
            >
              <i aria-hidden="true" />
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d={`M3 9h4l6-5v16l-6-5H3z${sound ? "M15.500 8a5.500 5.500 0 0 1 0 8zM17.500 4.500a9.500 9.500 0 0 1 0 15l-1-1.700a7.500 7.500 0 0 0 0-11.600z" : "M15.200 9.700l1.400-1.400L19 10.600l2.300-2.300 1.400 1.400L20.400 12l2.300 2.300-1.400 1.400L19 13.400l-2.400 2.300-1.400-1.400L17.600 12z"}`} /></svg>
              <span>Sound</span>
            </button>
          </div>
        )}
      </div>
    </>
  );
}
