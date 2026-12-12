"use client";

import { useEffect, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { isMuted, play, setMuted } from "@/lib/sound/sfx";
import "./styles/toggles.css";

export default function SoundSwitch() {
  const [on, setOn] = useState(true);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the saved choice is only known in the browser
    setOn(!isMuted());
  }, []);

  return (
    <button
      type="button"
      className="toggle-chip"
      data-sfx="none"
      aria-pressed={on}
      aria-label={on ? "Sound on" : "Sound off"}
      onClick={() => {
        setMuted(on);
        setOn(!on);
        if (!on) play("toggle");
      }}
    >
      <span className="toggle-face" aria-hidden="true">
        {on ? <Volume2 size={18} strokeWidth={2.2} /> : <VolumeX size={18} strokeWidth={2.2} />}
      </span>
    </button>
  );
}
