"use client";

import { useEffect } from "react";
import { play, type Sfx } from "@/lib/sound/sfx";

// one listener for the whole app: anything clickable makes a soft pop, unless it says
// otherwise with data-sfx (a named sound, or "none" when the code plays its own) (ark, 2026-12-13)
export default function SoundEffects() {
  useEffect(() => {
    function onClick(event: MouseEvent) {
      const target = event.target as Element | null;
      // a label's follow-up click on its hidden input would pop twice
      if (target instanceof HTMLInputElement && event.detail === 0) return;
      const el = target?.closest?.("button, a, label, select, [data-sfx]");
      if (!el) return;
      const name = el.getAttribute("data-sfx") ?? "tap";
      if (name !== "none") play(name as Sfx);
    }
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  return null;
}
