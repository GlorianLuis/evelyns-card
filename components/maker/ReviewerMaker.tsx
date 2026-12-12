"use client";

import { useEffect, useRef, useState } from "react";
import { Settings } from "lucide-react";
import Mascot, { type Mood } from "@/components/shared/Mascot";
import Decor from "@/components/shared/Decor";
import Toggles from "@/components/shared/Toggles";
import { play } from "@/lib/sound/sfx";
import LessonDrop, { type MakeMode } from "./LessonDrop";
import AiPicker, { AiSummary, type PickerProps } from "./AiPicker";
import AiSettings from "./AiSettings";
import CheerBubble, { HELLOS } from "./CheerBubble";
import EvelynChat from "@/components/chat/EvelynChat";
import MakingProgress from "./MakingProgress";
import ReviewerResult from "./ReviewerResult";
import { PROVIDERS, getProvider } from "@/lib/ai/providers";
import { runAcrossAis, type Route } from "@/lib/ai/run";
import { AUTO_MODEL, FriendlyError, type LessonPdf, type ModelOption, type ProviderId } from "@/lib/ai/types";
import { cleanReviewerHtml, looksComplete } from "@/lib/reviewer/clean-html";
import { reviewerTitle, type ReviewerOutcome } from "@/lib/reviewer/outcome";
import { loadSettings, saveSettings } from "@/lib/storage/settings";
import "@/components/shared/styles/button.css";
import "./styles/maker.css";

export type KeyState = "empty" | "checking" | "ok" | "bad";

type Stage = "form" | "making" | "done";

const MAX_FILE = 15 * 1024 * 1024;
const MAX_COMBINED = 15 * 1024 * 1024;
const MAX_FILES = 10;
// how many models auto mode tries before giving up
const AUTO_TRIES = 3;

function readBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.onerror = () => reject(new FriendlyError(`Couldn't open "${file.name}". Try choosing it again.`));
    reader.readAsDataURL(file);
  });
}

function friendlyMessage(error: unknown) {
  return error instanceof FriendlyError ? error.message : "Something went wrong while making the reviewer. Try again.";
}

export default function ReviewerMaker() {
  const [stage, setStage] = useState<Stage>("form");
  const [files, setFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState("");
  const [mode, setMode] = useState<MakeMode>("each");

  const [providerId, setProviderId] = useState<ProviderId>("gemini");
  const [keys, setKeys] = useState<Partial<Record<ProviderId, string>>>({});
  const [savedModels, setSavedModels] = useState<Partial<Record<ProviderId, string>>>({});
  const [models, setModels] = useState<ModelOption[]>([]);
  const [modelId, setModelId] = useState(AUTO_MODEL);
  const [keyState, setKeyState] = useState<KeyState>("empty");
  const [keyError, setKeyError] = useState("");
  // true once this provider's key is known to work (or was saved before): the form then hides the AI fields
  const [keyReady, setKeyReady] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  // on narrow screens only one of the two shows at a time; wide screens show both side by side
  const [view, setView] = useState<"card" | "chat">("card");
  // what the page showed when settings opened: it stays as is behind the panel until it closes (ark, 2026-12-13)
  const [frozen, setFrozen] = useState<{
    keyReady: boolean;
    pickerProps: PickerProps;
    mood: Mood;
  } | null>(null);

  const [progress, setProgress] = useState({
    words: 0,
    step: 1,
    steps: 1,
    lessonName: "",
    modelLabel: "",
    switchNote: "",
  });
  const [makeError, setMakeError] = useState("");
  const [outcomes, setOutcomes] = useState<ReviewerOutcome[]>([]);

  const abortRef = useRef<AbortController | null>(null);
  const loadedRef = useRef(false);
  const provider = getProvider(providerId);
  const apiKey = keys[providerId] ?? "";

  // restore the last choices from this browser
  useEffect(() => {
    const saved = loadSettings();
    /* eslint-disable react-hooks/set-state-in-effect -- reading localStorage has to wait for the browser */
    if (saved.provider) setProviderId(saved.provider);
    if (saved.mode) setMode(saved.mode);
    setKeys(saved.keys ?? {});
    setSavedModels(saved.models ?? {});
    setKeyReady(Boolean(saved.keys?.[saved.provider ?? "gemini"]?.trim()));
    setLoaded(true);
    /* eslint-enable react-hooks/set-state-in-effect */
    loadedRef.current = true;
  }, []);

  useEffect(() => {
    if (loadedRef.current) saveSettings({ provider: providerId, keys, models: savedModels, mode });
  }, [providerId, keys, savedModels, mode]);

  // check the key by listing the models it can use, a moment after typing stops
  useEffect(() => {
    const key = apiKey.trim();
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      if (key.length < 12) {
        setKeyState("empty");
        setKeyReady(false);
        setModels([]);
        return;
      }
      setKeyState("checking");
      setKeyError("");
      try {
        const list = await provider.listModels(key, controller.signal);
        if (controller.signal.aborted) return;
        if (!list.length) throw new FriendlyError("This key works, but it can't use any models that read PDFs.");
        setModels(list);
        const remembered = savedModels[providerId];
        setModelId(remembered && list.some((m) => m.id === remembered) ? remembered : AUTO_MODEL);
        setKeyState("ok");
        setKeyReady(true);
        play("key");
      } catch (error) {
        if (controller.signal.aborted) return;
        setModels([]);
        setKeyState("bad");
        // a saved key that stopped working comes back onto the form so it can be fixed
        setKeyReady(false);
        setKeyError(error instanceof FriendlyError ? error.message : "Couldn't check that key. Check your internet connection.");
      }
    }, 600);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
    // savedModels is read once per check on purpose; re-checking on every model pick would be wasteful
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiKey, providerId]);

  function addFiles(picked: File[]) {
    setMakeError("");
    if (!picked.length) return;
    const problems: string[] = [];
    const next = [...files];
    for (const file of picked) {
      const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
      if (!isPdf) problems.push(`"${file.name}" isn't a PDF.`);
      else if (file.size > MAX_FILE) problems.push(`"${file.name}" is over 15 MB.`);
      else if (next.some((f) => f.name === file.name && f.size === file.size)) continue;
      else if (next.length >= MAX_FILES) problems.push(`Only ${MAX_FILES} lessons at a time.`);
      else next.push(file);
    }
    if (next.length > files.length) play("add");
    if (problems.length) play("error");
    setFiles(next);
    setFileError([...new Set(problems)].join(" "));
  }

  function removeFile(index: number) {
    setFiles((prev) => prev.filter((_, i) => i !== index));
    setFileError("");
  }

  function chooseModel(id: string) {
    setModelId(id);
    setSavedModels((prev) => ({ ...prev, [providerId]: id }));
  }

  async function make() {
    setMakeError("");
    // say what's missing and take them there, instead of a disabled button
    if (!files.length) {
      play("error");
      setFileError("Choose at least one lesson PDF first.");
      document.getElementById("lesson-input")?.focus();
      return;
    }
    const combined = mode === "combined" && files.length > 1;
    if (combined && files.reduce((sum, f) => sum + f.size, 0) > MAX_COMBINED) {
      play("error");
      setFileError("Together these PDFs are over 15 MB. Choose One Each, or remove a lesson.");
      return;
    }
    if (keyState !== "ok" && keyReady) {
      play("error");
      setMakeError("Still checking your key. Try again in a second.");
      return;
    }
    if (keyState !== "ok") {
      play("error");
      setKeyError(
        keyState === "checking"
          ? "Still checking your key. Try again in a second."
          : keyError || `Paste your ${provider.name} API key first.`,
      );
      setKeyState(keyState === "checking" ? "checking" : "bad");
      document.getElementById("api-key")?.focus();
      return;
    }

    const routes = buildRoutes();
    const candidates = routes[0].candidates ?? [];
    const jobs = combined ? [files] : files.map((f) => [f]);

    const controller = new AbortController();
    abortRef.current = controller;
    play("start");
    setStage("making");
    const done: ReviewerOutcome[] = [];

    for (const [index, job] of jobs.entries()) {
      if (controller.signal.aborted) break;
      const names = job.map((f) => f.name);
      const title = reviewerTitle(names);
      let words = 0;
      setProgress({
        words: 0,
        step: index + 1,
        steps: jobs.length,
        lessonName: combined ? `${names.length} lessons` : names[0],
        modelLabel: candidates[0]?.label ?? "",
        switchNote: "",
      });

      try {
        const pdfs: LessonPdf[] = await Promise.all(job.map(async (f) => ({ name: f.name, base64: await readBase64(f) })));
        const { raw, model } = await runAcrossAis({
          routes,
          call: (ai, key, m, onText) =>
            ai.generate({
              apiKey: key,
              model: m,
              pdfs,
              onText,
              signal: controller.signal,
            }),
          tries: AUTO_TRIES,
          signal: controller.signal,
          onModel: (m, ai, switchedFrom) => {
            words = 0;
            setProgress((p) => ({
              ...p,
              words: 0,
              modelLabel: m.label,
              switchNote: switchedFrom ? `${switchedFrom.name} ran out for now, so ${ai.name} took over.` : p.switchNote,
            }));
          },
          onText: (chunk) => {
            words += chunk.split(/\s+/).filter(Boolean).length;
            setProgress((p) => ({ ...p, words }));
          },
        });
        if (!/<html|<body|<h1|<table/i.test(raw)) {
          throw new FriendlyError("The AI didn't send back a reviewer. Try again, or pick another model.");
        }
        done.push({
          ok: true,
          title,
          ...cleanReviewerHtml(raw),
          truncated: !looksComplete(raw),
          modelLabel: model.label,
        });
      } catch (error) {
        if (controller.signal.aborted) break;
        // with one reviewer, go back to the form; with several, keep going and show this one as failed
        if (jobs.length === 1) {
          play("error");
          setMakeError(friendlyMessage(error));
          setStage("form");
          abortRef.current = null;
          return;
        }
        done.push({ ok: false, title, error: friendlyMessage(error) });
      }
    }

    abortRef.current = null;
    // stopping keeps the reviewers that were already finished
    if (done.some((o) => o.ok)) {
      play("success");
      setOutcomes(done);
      setStage("done");
    } else {
      if (!controller.signal.aborted && done[0] && !done[0].ok) {
        play("error");
        setMakeError(done[0].error);
      }
      setStage("form");
    }
  }

  // the chosen ai first, then every other ai with a saved key as a backup, free gemini first
  function buildRoutes(): Route[] {
    const chosen = models.find((m) => m.id === modelId);
    const candidates = chosen ? [chosen] : provider.rankForReviewer(models).slice(0, AUTO_TRIES);
    return [
      { provider, apiKey: apiKey.trim(), candidates },
      ...PROVIDERS.flatMap((p) => {
        const key = keys[p.id]?.trim();
        return p.id !== providerId && key ? [{ provider: p, apiKey: key }] : [];
      }),
    ];
  }

  function cancel() {
    abortRef.current?.abort();
  }

  function startOver() {
    setOutcomes([]);
    setFiles([]);
    setStage("form");
  }

  const pickerProps: PickerProps = {
    provider,
    providerId,
    onProvider: (id: ProviderId) => {
      setProviderId(id);
      setKeyError("");
      setKeyReady(Boolean(keys[id]?.trim()));
    },
    apiKey,
    onKey: (value: string) => setKeys((prev) => ({ ...prev, [providerId]: value })),
    keyState,
    keyError,
    models,
    modelId,
    onModel: chooseModel,
  };

  function openSettings() {
    setFrozen({ keyReady, pickerProps, mood });
    setSettingsOpen(true);
  }

  function closeSettings() {
    setSettingsOpen(false);
    setFrozen(null);
  }

  // behind the open settings panel, the form keeps what it showed before
  const formReady = frozen ? frozen.keyReady : keyReady;
  const formPicker = frozen ? frozen.pickerProps : pickerProps;

  const backups = PROVIDERS.filter((p) => p.id !== providerId && keys[p.id]?.trim()).map((p) => p.name);

  // her face follows what is happening
  const mood: Mood = stage === "making" ? "sleepy" : makeError || fileError || keyState === "bad" ? "crying" : "happy";

  if (stage === "done" && outcomes.length) {
    return (
      <main className="maker maker-result">
        <ReviewerResult outcomes={outcomes} onNew={startOver} />
      </main>
    );
  }

  const chosenModel = models.find((m) => m.id === modelId);
  const chatStatus = `${provider.name} · ${chosenModel ? chosenModel.label : "Auto"}`;

  return (
    <main className={`maker show-${view}`}>
      <Decor />
      <div className="maker-switch" role="tablist" aria-label="Show">
        {(["card", "chat"] as const).map((v) => (
          <button
            key={v}
            type="button"
            role="tab"
            aria-selected={view === v}
            aria-controls={v === "card" ? "maker-main" : "maker-chat"}
            className={`maker-switch-tab ${view === v ? "is-on" : ""}`}
            onClick={() => setView(v)}
          >
            {v === "card" ? "Card" : "Chat"}
          </button>
        ))}
      </div>
      <Toggles className="maker-toggles">
        {stage === "form" && (
          <button type="button" className="toggle-chip" onClick={openSettings} aria-label="Settings" aria-haspopup="dialog">
            <span className="toggle-face" aria-hidden="true">
              <Settings size={18} strokeWidth={2.2} />
            </span>
          </button>
        )}
      </Toggles>
      <div className="maker-stage">
        <div className="maker-main" id="maker-main">
          <Mascot className="maker-mascot" mood={frozen?.mood ?? mood} size={120} />
          <section className="maker-card" aria-labelledby="maker-title">
            <header className="maker-head">
              <h1 id="maker-title" className="maker-title">
                Evelyn&rsquo;s Card
              </h1>
              <p className="maker-sub">Turn lesson PDFs into reviewers.</p>
            </header>

            {stage === "making" ? (
              <MakingProgress {...progress} onCancel={cancel} />
            ) : (
              <div className="maker-form">
                {makeError && (
                  <p className="maker-alert" role="alert">
                    {makeError}
                  </p>
                )}
                <LessonDrop files={files} error={fileError} mode={mode} onAdd={addFiles} onRemove={removeFile} onMode={setMode} />
                {loaded &&
                  (formReady ? (
                    <AiSummary
                      provider={formPicker.provider}
                      keyState={formPicker.keyState}
                      models={formPicker.models}
                      modelId={formPicker.modelId}
                      onOpen={openSettings}
                    />
                  ) : (
                    <AiPicker {...formPicker} />
                  ))}
                <button type="button" className="button button-primary button-wide" onClick={make} data-sfx="none">
                  {files.length > 1 && mode === "each" ? `Make ${files.length} Reviewers` : "Make My Reviewer"}
                </button>
              </div>
            )}
          </section>
        </div>
        <EvelynChat
          className="maker-chat"
          ready={keyState === "ok"}
          status={chatStatus}
          getRoutes={buildRoutes}
          onOpenSettings={openSettings}
        />
      </div>
      <footer className="maker-foot">Made with love for Eve</footer>
      <CheerBubble className="maker-cheer" opening={HELLOS} />
      <AiSettings open={settingsOpen} onClose={closeSettings}>
        <AiPicker {...pickerProps} idPrefix="settings-" />
        <p className="settings-backup">
          {backups.length
            ? `Backup: ${backups.join(" and ")}. If ${provider.name} runs out, it takes over by itself.`
            : `Tip: save a key for another AI too. If ${provider.name} runs out, that one takes over by itself.`}
        </p>
      </AiSettings>
    </main>
  );
}
