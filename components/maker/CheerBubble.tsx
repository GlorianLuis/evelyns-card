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
  "Oo, mahal ka nga. Tatanong ka pa eh!",
  "Pasensiya ka na, etong presence lang mabibigay ko most of the time.",
  "Bat ang itim ko naman dito sa website mo be? Bidang-bida ka nanaman ah!",
  "Ahh so maitim talaga ako tapos ikaw yung Melody na maputi?",
  "Ikaw na bida, ako na lang taga-cheer. Okay lang, basta ikaw.",
  "Kahit nakasimangot ako dito, proud talaga ako sa'yo.",
  "Wag mo na ako tignan, yung lesson mo tignan mo! Hehe.",
  "Hindi ako galit ha, ganito lang talaga mukha ko.",
  "Miss mo na ako no? Review ka muna, usap tayo mamaya.",
  "Isang page pa, tapos ako naman isipin mo.",
  "Sana all binabasa. Ako kaya, kailan mo babasahin?",
  "Kahit di ako makasama sa review, nandito lang ako sa gilid.",
  "Ang ganda mo pa rin kahit puyat, pero matulog ka na rin ha.",
  "Pag pumasa ka, libre mo 'ko. Joke, ako na manlilibre.",
  "Mas mahirap pa ba 'tong exam mo kaysa intindihin ako? Kaya mo 'yan!",
  "Di ako marunong mag-review pero marunong ako mag-cheer!",
  "Ikaw ang Melody ko, ako ang Badtz-Maru mo. Bagay tayo diba?",
  "Focus muna be, ako na bahala sa kilig mamaya.",
  "Huy, nag-cellphone ka na naman. Balik sa review!",
  "Isang tingin mo lang dito, solve na araw ko.",
];

// hellos for the main page, before any reviewer is made (ark, 2026-12-13)
export const HELLOS = [
  "Hi ganda! Ready ka na mag-review?",
  "Upload mo na lesson mo be, ako bahala!",
  "Hello be! Kaya natin 'to today.",
  "Study date tayo? Ikaw review, ako cheer!",
];

// what ark says when she closes his note: he goes sad until she taps him (ark, 2026-12-13)
const SAD_NOTE = "Bakit mo naman ako inalis? Click mo 'ko para mabalik.";

// after a while the bubble tucks away and only ark stays; tapping him says something new
const SHOW_MS = 9000;

function pick(from: string[], except?: string) {
  const options = from.filter((c) => c !== except);
  return options[Math.floor(Math.random() * options.length)];
}

type Props = {
  // what the first note is picked from; taps after that pick from these and the cheers
  opening?: string[];
  className?: string;
};

export default function CheerBubble({ opening = CHEERS, className = "" }: Props) {
  const [message, setMessage] = useState("");
  const [open, setOpen] = useState(false);
  const [sad, setSad] = useState(false);
  // the "click me!" sign shows until the first tap, then she knows
  const [tapped, setTapped] = useState(false);

  // pop in a moment after the reviewer shows up
  useEffect(() => {
    const timer = setTimeout(() => {
      setMessage(pick(opening));
      setOpen(true);
    }, 700);
    return () => clearTimeout(timer);
    // only the first note on arrival; changing the list later shouldn't pop it again
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => setOpen(false), SHOW_MS);
    return () => clearTimeout(timer);
  }, [open, message]);

  if (!message) return null;

  function closeNote() {
    setSad(true);
    setMessage(SAD_NOTE);
    setOpen(true);
  }

  function tapArk() {
    play("add");
    setTapped(true);
    setSad(false);
    setMessage(pick(opening === CHEERS ? CHEERS : [...opening, ...CHEERS], message));
    setOpen(true);
  }

  return (
    <aside className={`cheer ${sad ? "is-sad" : ""} ${className}`} aria-label="A note from ark">
      {open && (
        <div className="cheer-bubble" key={message}>
          <p aria-live="polite">{message}</p>
          {!sad && (
            <button type="button" className="cheer-close" onClick={closeNote} aria-label="Close note" data-sfx="remove">
              <X size={16} />
            </button>
          )}
        </div>
      )}
      <button
        type="button"
        className={`cheer-me ${tapped || sad ? "" : "is-new"}`}
        data-sfx="none"
        aria-label={sad ? "Bring ark back" : "Another note from ark"}
        onClick={tapArk}
      >
        {/* both faces load up front, so the sad one shows without a blank moment */}
        <span className="cheer-face">
          <Image className="cheer-happy" src="/cheer/ark.png" alt="" width={56} height={56} loading="eager" />
          <Image className="cheer-sad" src="/cheer/ark-sad.png" alt="" width={56} height={56} loading="eager" />
        </span>
        {!tapped && !sad && (
          <span className="cheer-hint" aria-hidden="true">
            Click me!
          </span>
        )}
      </button>
    </aside>
  );
}
