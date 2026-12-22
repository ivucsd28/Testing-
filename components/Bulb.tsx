"use client";
import { useEffect, useRef } from "react";
import { COLS, ROWS, renderBulb } from "@/lib/bulb";

const mix = (a: number, b: number, v: number) => Math.round(a + (b - a) * v);

/** The SIC website's light bulb, drawn in characters. It flickers on, then turns slowly on its cord. */
export function Bulb() {
  const root = useRef<HTMLDivElement>(null);
  const glow = useRef<HTMLElement>(null);
  useEffect(() => {
    const [metal, glass, wire] = [...root.current!.children] as HTMLElement[];
    const halo = glow.current!;
    const draw = (t: number, v: number) => {
      const r = renderBulb(t, v);
      metal.textContent = r.metal; glass.textContent = r.glass; wire.textContent = r.wire;
      const box = root.current!.getBoundingClientRect(), page = halo.parentElement!.getBoundingClientRect();
      halo.style.left = `${box.left - page.left + (r.globe[0] / COLS) * box.width}px`; halo.style.top = `${box.top - page.top + (r.globe[1] / ROWS) * box.height}px`;
      halo.style.opacity = String(v);
      metal.style.color = `rgba(241,236,255,${0.3 + 0.22 * v})`;
      glass.style.color = `rgba(${mix(190, 255, v)},${mix(185, 170, v)},${mix(205, 80, v)},${0.42 + 0.58 * v})`;
      glass.style.textShadow = v < 0.02 ? "none" : `0 0 4px rgba(255,140,40,${0.7 * v}),0 0 12px rgba(255,100,15,${0.4 * v})`;
      wire.style.color = `rgba(${mix(150, 255, v)},${mix(130, 226, v)},${mix(120, 170, v)},${0.55 + 0.45 * v})`;
      wire.style.textShadow = v < 0.02 ? "none" : `0 0 3px rgba(255,200,120,${v}),0 0 10px rgba(255,130,30,${0.8 * v})`;
    };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { draw(0, 1); return; }
    const light = (ms: number) => ms < 80 ? .4 : ms < 170 ? 0 : ms < 240 ? .55 : ms < 330 ? .12 : 1 - .3 * (1 - Math.min(1, (ms - 330) / 900)) ** 3;
    let frame = 0, start = 0, last = 0, seen = true;
    const eye = new IntersectionObserver(([e]) => { seen = e.isIntersecting; });
    eye.observe(root.current!);
    const step = (now: number) => {
      frame = requestAnimationFrame(step);
      start ||= now;
      if (!seen || now - last < 33) return; // 30 frames a second is plenty for characters
      last = now;
      draw((now - start) / 1000, light(now - start));
    };
    frame = requestAnimationFrame(step);
    return () => { cancelAnimationFrame(frame); eye.disconnect(); };
  }, []);
  return <><div className="glow" aria-hidden="true"><i className="halo" ref={glow} /></div><div className="bulb" ref={root} aria-hidden="true"><pre /><pre /><pre /></div></>;
}
