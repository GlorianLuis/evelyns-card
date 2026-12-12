"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Bunny from "@/components/shared/Bunny";
import Decor from "@/components/shared/Decor";
import LessonDrop from "./LessonDrop";
import AiPicker from "./AiPicker";
import MakingProgress from "./MakingProgress";
import ReviewerResult from "./ReviewerResult";
import { getProvider } from "@/lib/ai/providers";
import { FriendlyError, type ModelOption, type ProviderId } from "@/lib/ai/types";
import { cleanReviewerHtml, looksComplete, type CleanReviewer } from "@/lib/reviewer/clean-html";
import { loadSettings, saveSettings } from "@/lib/storage/settings";
import "@/components/shared/styles/button.css";
import "./styles/maker.css";

export type KeyState = "empty" | "checking" | "ok" | "bad";

type Stage = "form" | "making" | "done";

const MAX_BYTES = 15 * 1024 * 1024;

function readBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.onerror = () => reject(new FriendlyError("Couldn't open that file. Try choosing it again."));
    reader.readAsDataURL(file);
  });
}

export default function ReviewerMaker() {
  const [stage, setStage] = useState<Stage>("form");
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState("");

  const [providerId, setProviderId] = useState<ProviderId>("gemini");
  const [keys, setKeys] = useState<Partial<Record<ProviderId, string>>>({});
  const [savedModels, setSavedModels] = useState<Partial<Record<ProviderId, string>>>({});
  const [models, setModels] = useState<ModelOption[]>([]);
  const [modelId, setModelId] = useState("");
  const [keyState, setKeyState] = useState<KeyState>("empty");
  const [keyError, setKeyError] = useState("");

  const [words, setWords] = useState(0);
  const [makeError, setMakeError] = useState("");
  const [result, setResult] = useState<(CleanReviewer & { fileName: string; truncated: boolean }) | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const loadedRef = useRef(false);
  const provider = getProvider(providerId);
  const apiKey = keys[providerId] ?? "";

  // restore the last choices from this browser
  useEffect(() => {
    const saved = loadSettings();
    /* eslint-disable react-hooks/set-state-in-effect -- reading localStorage has to wait for the browser */
    if (saved.provider) setProviderId(saved.provider);
    setKeys(saved.keys ?? {});
    setSavedModels(saved.models ?? {});
    /* eslint-enable react-hooks/set-state-in-effect */
    loadedRef.current = true;
  }, []);

  useEffect(() => {
    if (loadedRef.current) saveSettings({ provider: providerId, keys, models: savedModels });
  }, [providerId, keys, savedModels]);

  // check the key by listing the models it can use, a moment after typing stops
  useEffect(() => {
    const key = apiKey.trim();
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      if (key.length < 12) {
        setKeyState("empty");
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
        const remembered = list.find((m) => m.id === savedModels[providerId]);
        setModelId((remembered ?? provider.pickDefault(list) ?? list[0]).id);
        setKeyState("ok");
      } catch (error) {
        if (controller.signal.aborted) return;
        setModels([]);
        setKeyState("bad");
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

  const chooseFile = useCallback((picked: File | null) => {
    setMakeError("");
    if (!picked) return;
    const isPdf = picked.type === "application/pdf" || picked.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      setFileError("That isn't a PDF. Choose a lesson saved as PDF.");
      return;
    }
    if (picked.size > MAX_BYTES) {
      setFileError("That PDF is over 15 MB. Try splitting it into smaller parts.");
      return;
    }
    setFileError("");
    setFile(picked);
  }, []);

  function chooseModel(id: string) {
    setModelId(id);
    setSavedModels((prev) => ({ ...prev, [providerId]: id }));
  }

  async function make() {
    setMakeError("");
    // say what's missing and take them there, instead of a disabled button
    if (!file) {
      setFileError("Choose a lesson PDF first.");
      document.getElementById("lesson-input")?.focus();
      return;
    }
    if (keyState !== "ok") {
      setKeyError(keyState === "checking" ? "Still checking your key. Try again in a second." : keyError || `Paste your ${provider.name} API key first.`);
      setKeyState(keyState === "checking" ? "checking" : "bad");
      document.getElementById("api-key")?.focus();
      return;
    }
    const model = models.find((m) => m.id === modelId);
    if (!model) return;

    const controller = new AbortController();
    abortRef.current = controller;
    setWords(0);
    setStage("making");

    try {
      const pdfBase64 = await readBase64(file);
      let count = 0;
      const raw = await provider.generate({
        apiKey: apiKey.trim(),
        model,
        pdfBase64,
        fileName: file.name,
        signal: controller.signal,
        onText: (chunk) => {
          count += chunk.split(/\s+/).filter(Boolean).length;
          setWords(count);
        },
      });
      if (!/<html|<body|<h1|<table/i.test(raw)) {
        throw new FriendlyError("The AI didn't send back a reviewer. Try again, or pick another model.");
      }
      setResult({ ...cleanReviewerHtml(raw), fileName: file.name, truncated: !looksComplete(raw) });
      setStage("done");
    } catch (error) {
      if (controller.signal.aborted) {
        setStage("form");
        return;
      }
      setMakeError(error instanceof FriendlyError ? error.message : "Something went wrong while making the reviewer. Try again.");
      setStage("form");
    } finally {
      abortRef.current = null;
    }
  }

  function cancel() {
    abortRef.current?.abort();
  }

  function startOver() {
    setResult(null);
    setFile(null);
    setStage("form");
  }

  if (stage === "done" && result) {
    return (
      <main className="maker maker-result">
        <ReviewerResult result={result} onNew={startOver} />
      </main>
    );
  }

  return (
    <main className="maker">
      <Decor />
      <div className="maker-stage">
        <Bunny className="maker-bunny" size={104} />
        <section className="maker-card" aria-labelledby="maker-title">
          <header className="maker-head">
            <h1 id="maker-title" className="maker-title">
              Evelyn&rsquo;s Card
            </h1>
            <p className="maker-sub">Turn a lesson PDF into a reviewer.</p>
          </header>

          {stage === "making" ? (
            <MakingProgress words={words} providerName={provider.name} fileName={file?.name ?? ""} onCancel={cancel} />
          ) : (
            <div className="maker-form">
              {makeError && (
                <p className="maker-alert" role="alert">
                  {makeError}
                </p>
              )}
              <LessonDrop file={file} error={fileError} onFile={chooseFile} />
              <AiPicker
                provider={provider}
                providerId={providerId}
                onProvider={(id) => {
                  setProviderId(id);
                  setKeyError("");
                }}
                apiKey={apiKey}
                onKey={(value) => setKeys((prev) => ({ ...prev, [providerId]: value }))}
                keyState={keyState}
                keyError={keyError}
                models={models}
                modelId={modelId}
                onModel={chooseModel}
              />
              <button type="button" className="button button-primary button-wide" onClick={make}>
                Make My Reviewer
              </button>
            </div>
          )}
        </section>
        <p className="maker-foot">Made with love for Eve</p>
      </div>
    </main>
  );
}
