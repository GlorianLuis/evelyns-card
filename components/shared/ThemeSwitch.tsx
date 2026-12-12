"use client";

import { useEffect, useState, type MouseEvent } from "react";
import { flushSync } from "react-dom";
import { Moon, Sun } from "lucide-react";
import { applyTheme, currentTheme, type Theme } from "@/lib/theme/theme";
import "./styles/toggles.css";

// a small sun/moon switch; the theme itself is set before paint by the script in the layout (ark, 2026-12-13)
export default function ThemeSwitch() {
  const [theme, setTheme] = useState<Theme>("light");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the real theme is only known in the browser
    setTheme(currentTheme());
  }, []);

  const dark = theme === "dark";

  function toggle(event: MouseEvent<HTMLButtonElement>) {
    const next: Theme = dark ? "light" : "dark";
    const change = () => {
      applyTheme(next);
      flushSync(() => setTheme(next));
    };
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const root = document.documentElement;

    // a pink-white circle grows out of the switch to reveal the new theme
    if (!reduced && typeof document.startViewTransition === "function") {
      const box = event.currentTarget.getBoundingClientRect();
      const x = box.left + box.width / 2;
      const y = box.top + box.height / 2;
      const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      const transition = document.startViewTransition(change);
      transition.ready
        .then(() =>
          root.animate(
            { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
            { duration: 650, easing: "cubic-bezier(0.4, 0, 0.2, 1)", pseudoElement: "::view-transition-new(root)" },
          ),
        )
        .catch(() => {});
      return;
    }

    // older browsers: a short color fade
    if (!reduced) {
      root.classList.add("theme-fading");
      setTimeout(() => root.classList.remove("theme-fading"), 500);
    }
    change();
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label="Dark mode"
      data-sfx="toggle"
      className={`theme-switch ${dark ? "is-dark" : ""}`}
      onClick={toggle}
    >
      <span className="theme-track" aria-hidden="true">
        <Sun className="theme-sun" size={14} strokeWidth={2.4} />
        <Moon className="theme-moon" size={14} strokeWidth={2.4} />
        <span className="theme-knob" />
      </span>
    </button>
  );
}
