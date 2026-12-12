"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { X } from "lucide-react";
import { play } from "@/lib/sound/sfx";
import "./styles/cheer-bubble.css";

// little notes from ark after a reviewer is made (ark, 2026-12-13)
const CHEERS = [
  "Galing galing naman!",
  "Nice one be!",
  "Keep it up ganda, review ka maigi!",
  "Kaya mo 'yan be!",
  "Proud ako sa'yo, ganda!",
  "Pahinga ka rin ha, inom ka tubig!",
  "Ang sipag naman ng ganda ko!",
  "Konting push pa be, malapit na!",
  "Ikaw pa, ang talino mo kaya!",
  "Basa basa lang be, kayang kaya 'yan!",
  "Go lang ganda, laban!",
  "Isa-isang lesson lang, okay lang 'yan be!",
  "Galing mo talaga, proud ako sa'yo!",
  "Review ka maigi ha, may treat ka sa'kin pag tapos!",
  "Wag ka ma-stress be, nandito lang ako!",
  "Ace mo 'yan ganda, sure ako!",
];

// after a while the bubble tucks away and only ark stays; tapping him says something new
const SHOW_MS = 9000;

function pick(except?: string) {
  const options = CHEERS.filter((c) => c !== except);
  return options[Math.floor(Math.random() * options.length)];
}

export default function CheerBubble() {
  const [message, setMessage] = useState("");
  const [open, setOpen] = useState(false);
  const [gone, setGone] = useState(false);
  // the "click me!" sign shows until the first tap, then she knows
  const [tapped, setTapped] = useState(false);

  // pop in a moment after the reviewer shows up
  useEffect(() => {
    const timer = setTimeout(() => {
      setMessage(pick());
      setOpen(true);
    }, 700);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => setOpen(false), SHOW_MS);
    return () => clearTimeout(timer);
  }, [open, message]);

  if (gone || !message) return null;

  return (
    <aside className="cheer" aria-label="A note from ark">
      {open && (
        <div className="cheer-bubble" key={message}>
          <p aria-live="polite">{message}</p>
          <button type="button" className="cheer-close" onClick={() => setGone(true)} aria-label="Close note" data-sfx="remove">
            <X size={16} />
          </button>
        </div>
      )}
      <button
        type="button"
        className={`cheer-me ${tapped ? "" : "is-new"}`}
        data-sfx="none"
        aria-label="Another note from ark"
        onClick={() => {
          play("add");
          setTapped(true);
          setMessage(pick(message));
          setOpen(true);
        }}
      >
        <span className="cheer-face">
          <Image src="/cheer/ark.png" alt="" width={56} height={56} />
        </span>
        {!tapped && (
          <span className="cheer-hint" aria-hidden="true">
            Click me!
          </span>
        )}
      </button>
    </aside>
  );
}
