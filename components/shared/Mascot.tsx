import Image from "next/image";
import "./styles/mascot.css";

export type Mood = "happy" | "sleepy" | "crying";

const ALT: Record<Mood, string> = {
  happy: "",
  sleepy: "",
  crying: "",
};

// evelyn's mascot, with a face for each moment: happy on the form, sleepy while the
// reviewer is being written, crying when something goes wrong (ark, 2026-12-13)
export default function Mascot({ mood = "happy", size = 110, className = "" }: { mood?: Mood; size?: number; className?: string }) {
  return (
    <Image
      key={mood}
      className={`mascot is-${mood} ${className}`}
      src={`/mascot/${mood}.png`}
      alt={ALT[mood]}
      width={size}
      height={size}
      priority={mood === "happy"}
      draggable={false}
    />
  );
}
