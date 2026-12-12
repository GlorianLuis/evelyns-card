"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { applyTheme, currentTheme, type Theme } from "@/lib/theme/theme";
import "./styles/theme-switch.css";

// a small sun/moon switch; the theme itself is set before paint by the script in the layout (ark, 2026-12-13)
export default function ThemeSwitch({ className = "" }: { className?: string }) {
  const [theme, setTheme] = useState<Theme>("light");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the real theme is only known in the browser
    setTheme(currentTheme());
  }, []);

  const dark = theme === "dark";

  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label="Dark mode"
      className={`theme-switch ${dark ? "is-dark" : ""} ${className}`}
      onClick={() => {
        const next: Theme = dark ? "light" : "dark";
        applyTheme(next);
        setTheme(next);
      }}
    >
      <span className="theme-track" aria-hidden="true">
        <Sun className="theme-sun" size={14} strokeWidth={2.4} />
        <Moon className="theme-moon" size={14} strokeWidth={2.4} />
        <span className="theme-knob" />
      </span>
    </button>
  );
}
