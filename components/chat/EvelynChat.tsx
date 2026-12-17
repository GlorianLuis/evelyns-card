"use client";

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import Image from "next/image";
import { ArrowUp, RotateCcw, Settings, Square } from "lucide-react";
import { play } from "@/lib/sound/sfx";
import { runAcrossAis, type Route } from "@/lib/ai/run";
import { FriendlyError } from "@/lib/ai/types";
import { CHAT_CONTEXT_MESSAGES, CHAT_SYSTEM_PROMPT } from "@/lib/chat/prompt";
import { loadChat, newId, saveChat, type ChatEntry } from "@/lib/chat/history";
import ChatText from "./ChatText";
import "./styles/chat.css";

type Props = {
  className?: string;
  // true once the chosen ai's key works
  ready: boolean;
  // which ai and model answer, e.g. "Gemini · Auto"
  status: string;
  getRoutes: () => Route[];
  onOpenSettings: () => void;
};

// tapping one fills the box, so she can finish the sentence with her topic
const SUGGESTIONS = [
  { label: "Quiz Me", text: "Quiz me on " },
  { label: "Explain Simply", text: "Explain this simply: " },
  { label: "Make a Mnemonic", text: "Give me a mnemonic for " },
];
// how many models auto tries on each ai, same as for reviewers
const TRIES = 3;
// generous, because some models think quietly before they write
const FIRST_WORD_WITHIN = 45_000;

// evelyn's chat: a study buddy beside the card, using the same ai and key (ark, 2026-12-13)
export default function EvelynChat({ className = "", ready, status, getRoutes, onOpenSettings }: Props) {
  const [entries, setEntries] = useState<ChatEntry[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [switchNote, setSwitchNote] = useState("");
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const stickRef = useRef(true);

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- the saved chat is only known in the browser */
    setEntries(loadChat());
    setLoaded(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  // save once a reply is finished, not on every streamed word
  useEffect(() => {
    if (loaded && !busy) saveChat(entries);
  }, [entries, busy, loaded]);

  // keep the newest message in view while it's being written, unless she scrolled up to read
  useEffect(() => {
    const log = logRef.current;
    if (log && stickRef.current) log.scrollTop = log.scrollHeight;
  }, [entries]);

  // the chat can't scroll while another feature is showing, so catch up when it appears
  useEffect(() => {
    const log = logRef.current;
    if (!log) return;
    const observer = new ResizeObserver(() => {
      if (stickRef.current) log.scrollTop = log.scrollHeight;
    });
    observer.observe(log);
    return () => observer.disconnect();
  }, []);

  useEffect(() => () => abortRef.current?.abort(), []);

  function onScroll() {
    const log = logRef.current;
    if (log) stickRef.current = log.scrollHeight - log.scrollTop - log.clientHeight < 60;
  }

  async function send(text: string, history: ChatEntry[]) {
    const question = text.trim();
    if (!question || busy) return;
    if (!ready) {
      play("error");
      onOpenSettings();
      return;
    }

    const userEntry: ChatEntry = { id: newId(), role: "user", text: question };
    const reply: ChatEntry = { id: newId(), role: "assistant", text: "" };
    const base = [...history.filter((m) => !m.error), userEntry];
    setEntries([...base, reply]);
    setDraft("");
    setSwitchNote("");
    setBusy(true);
    stickRef.current = true;

    const controller = new AbortController();
    abortRef.current = controller;
    const messages = base.slice(-CHAT_CONTEXT_MESSAGES).map((m) => ({ role: m.role, text: m.text }));
    let written = "";
    const show = (value: string, error = false) =>
      setEntries((prev) => prev.map((m) => (m.id === reply.id ? { ...m, text: value, error } : m)));

    try {
      const { raw } = await runAcrossAis({
        routes: getRoutes(),
        tries: TRIES,
        signal: controller.signal,
        firstWordWithin: FIRST_WORD_WITHIN,
        call: (ai, apiKey, model, onText, signal) =>
          ai.chat({
            apiKey,
            model,
            system: CHAT_SYSTEM_PROMPT,
            messages,
            onText,
            signal,
          }),
        onModel: (_model, ai, switchedFrom) => {
          written = "";
          if (switchedFrom) setSwitchNote(`${switchedFrom.name} ran out for now, so ${ai.name} is answering.`);
        },
        onText: (chunk) => {
          written += chunk;
          show(written);
        },
      });
      const final = raw.trim() || "Hmm, I couldn't think of an answer. Try asking another way?";
      show(final);
      play("key");
    } catch (error) {
      if (controller.signal.aborted) {
        // stopping keeps what was already written
        if (written) show(written);
        else setEntries(history.filter((m) => !m.error).concat(userEntry));
      } else {
        play("error");
        show(error instanceof FriendlyError ? error.message : "Something went wrong. Check your internet and try again.", true);
      }
    } finally {
      abortRef.current = null;
      setBusy(false);
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void send(draft, entries);
  }

  // enter sends, shift+enter makes a new line
  function onKey(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void send(draft, entries);
    }
  }

  function retry() {
    const lastUser = [...entries].reverse().find((m) => m.role === "user");
    if (!lastUser) return;
    const index = entries.lastIndexOf(lastUser);
    void send(lastUser.text, entries.slice(0, index));
  }

  function clearChat() {
    abortRef.current?.abort();
    setEntries([]);
    setSwitchNote("");
    inputRef.current?.focus();
  }

  return (
    <section className={`chat ${className}`} aria-labelledby="chat-title">
      <header className="chat-head">
        <Image className="chat-head-face" src="/mascot/happy.png" alt="" width={40} height={40} />
        <div className="chat-head-text">
          <h2 id="chat-title" className="chat-title">
            Evelyn&rsquo;s Chat
          </h2>
          <p className="chat-status">{ready ? status : "Needs an API key"}</p>
        </div>
        {entries.length > 0 && (
          <button type="button" className="chat-icon-button" onClick={clearChat} aria-label="New Chat" title="New Chat" data-sfx="remove">
            <RotateCcw size={20} />
          </button>
        )}
      </header>

      <div className="chat-log" ref={logRef} onScroll={onScroll} aria-live="polite">
        {entries.length === 0 ? (
          <div className="chat-empty">
            <p className="chat-empty-title">Hi Eve!</p>
            {ready ? (
              <>
                <p>Ask me anything about your lessons. I can explain, quiz you, or make a mnemonic.</p>
                <div className="chat-chips">
                  {SUGGESTIONS.map((s) => (
                    <button
                      key={s.label}
                      type="button"
                      className="chat-chip"
                      onClick={() => {
                        setDraft(s.text);
                        inputRef.current?.focus();
                      }}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <>
                <p>Add your API key first, then we can chat. It&rsquo;s the same key the card uses.</p>
                <button type="button" className="button button-secondary button-small" onClick={onOpenSettings}>
                  <Settings size={18} aria-hidden="true" />
                  Open Settings
                </button>
              </>
            )}
          </div>
        ) : (
          entries.map((m) => (
            <div key={m.id} className={`chat-row is-${m.role} ${m.error ? "is-error" : ""}`}>
              <div className="chat-bubble">
                {m.role === "assistant" && !m.text ? (
                  <span className="chat-typing" aria-label="Thinking">
                    <span />
                    <span />
                    <span />
                  </span>
                ) : m.role === "assistant" && !m.error ? (
                  <ChatText text={m.text} />
                ) : (
                  <p>{m.text}</p>
                )}
                {m.error && (
                  <button type="button" className="chat-retry" onClick={retry}>
                    Try Again
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {switchNote && <p className="chat-switch">{switchNote}</p>}

      <form className="chat-input" onSubmit={onSubmit}>
        <label htmlFor="chat-box" className="visually-hidden">
          Message
        </label>
        <textarea
          id="chat-box"
          ref={inputRef}
          className="chat-box"
          rows={1}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={onKey}
          placeholder={ready ? "Ask about your lesson…" : "Add your key in Settings first"}
          enterKeyHint="send"
        />
        {busy ? (
          <button type="button" className="chat-send is-stop" onClick={() => abortRef.current?.abort()} aria-label="Stop" data-sfx="none">
            <Square size={16} fill="currentColor" />
          </button>
        ) : (
          <button type="submit" className="chat-send" aria-label="Send" disabled={!draft.trim()}>
            <ArrowUp size={22} />
          </button>
        )}
      </form>
    </section>
  );
}
