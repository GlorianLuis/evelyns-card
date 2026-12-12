import type { ReactNode } from "react";
import ThemeSwitch from "./ThemeSwitch";
import SoundSwitch from "./SoundSwitch";
import "./styles/toggles.css";

// the sound and light/dark switches, kept together wherever they appear
export default function Toggles({ className = "", children }: { className?: string; children?: ReactNode }) {
  return (
    <div className={`toggles ${className}`}>
      {children}
      <SoundSwitch />
      <ThemeSwitch />
    </div>
  );
}
