import { useEffect, useRef, useState } from "react";

// The defaults match --left and --right in globals.css.
const SIZES = { left: { start: 300, min: 220, max: 520 }, right: { start: 380, min: 300, max: 640 } };

/** The edge of a side panel: drag it, use the arrow keys, or double-click to go back to the default width. */
export function Handle({ side, label }: { side: "left" | "right"; label: string }) {
  const { start, min, max } = SIZES[side];
  const key = `docx-rule-checker.${side}`;
  const [width, setWidth] = useState<number | null>(null); // null is the default width
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const saved = Number(localStorage.getItem(key));
    if (saved) setWidth(saved);
  }, [key]);
  useEffect(() => {
    const app = ref.current!.closest<HTMLElement>(".app")!;
    if (width === null) app.style.removeProperty(`--${side}`);
    else app.style.setProperty(`--${side}`, `${width}px`);
  }, [side, width]);

  function resize(next: number | null) {
    const value = next === null ? null : Math.round(Math.min(max, Math.max(min, next)));
    setWidth(value);
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, String(value));
  }

  return (
    <div
      ref={ref}
      className="handle"
      role="separator"
      tabIndex={0}
      aria-orientation="vertical"
      aria-label={label}
      aria-valuenow={width ?? start}
      aria-valuemin={min}
      aria-valuemax={max}
      onPointerDown={(event) => event.currentTarget.setPointerCapture(event.pointerId)}
      onPointerMove={(event) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId))
          resize(side === "left" ? event.clientX : window.innerWidth - event.clientX);
      }}
      onDoubleClick={() => resize(null)}
      onKeyDown={(event) => {
        const step = { ArrowLeft: -16, ArrowRight: 16 }[event.key];
        if (step) resize((width ?? start) + (side === "left" ? step : -step));
      }}
    />
  );
}
