import ThemeSwitch from "./ThemeSwitch";
import SoundSwitch from "./SoundSwitch";
import "./styles/toggles.css";

// the sound and light/dark switches, kept together wherever they appear
export default function Toggles({ className = "" }: { className?: string }) {
  return (
    <div className={`toggles ${className}`}>
      <SoundSwitch />
      <ThemeSwitch />
    </div>
  );
}
