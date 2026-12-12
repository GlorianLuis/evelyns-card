"use client";

import { useState } from "react";
import { Check, Eye, EyeOff, LoaderCircle } from "lucide-react";
import { PROVIDERS } from "@/lib/ai/providers";
import { AUTO_MODEL, type ModelOption, type Provider, type ProviderId } from "@/lib/ai/types";
import type { KeyState } from "./ReviewerMaker";
import "./styles/ai-picker.css";

type Props = {
  provider: Provider;
  providerId: ProviderId;
  onProvider: (id: ProviderId) => void;
  apiKey: string;
  onKey: (value: string) => void;
  keyState: KeyState;
  keyError: string;
  models: ModelOption[];
  modelId: string;
  onModel: (id: string) => void;
};

export default function AiPicker(props: Props) {
  const { provider, providerId, onProvider, apiKey, onKey, keyState, keyError, models, modelId, onModel } = props;
  const [showKey, setShowKey] = useState(false);
  const showError = keyState === "bad" && keyError;
  const autoPick = provider.rankForReviewer(models)[0];

  return (
    <>
      <fieldset className="field ai-switch">
        <legend className="field-label">Which AI?</legend>
        <div className="ai-options">
          {PROVIDERS.map((p) => (
            <label key={p.id} className={`ai-option ${p.id === providerId ? "is-on" : ""}`}>
              <input type="radio" name="provider" value={p.id} checked={p.id === providerId} onChange={() => onProvider(p.id)} />
              {p.name}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="field">
        <div className="field-row">
          <label htmlFor="api-key" className="field-label">
            {provider.name} API key
          </label>
          <a className="field-link" href={provider.keyUrl} target="_blank" rel="noreferrer">
            {provider.id === "gemini" ? "Get a Free Key" : "Get a Key"}
          </a>
        </div>
        <div className={`key-box ${showError ? "has-error" : ""}`}>
          <input
            id="api-key"
            className="key-input"
            type={showKey ? "text" : "password"}
            value={apiKey}
            onChange={(event) => onKey(event.target.value)}
            placeholder={provider.keyPlaceholder}
            autoComplete="off"
            spellCheck={false}
            aria-invalid={Boolean(showError)}
            aria-describedby="key-status"
          />
          <span className="key-state" aria-hidden="true">
            {keyState === "checking" && <LoaderCircle className="key-spin" size={20} />}
            {keyState === "ok" && <Check className="key-ok" size={20} />}
          </span>
          <button
            type="button"
            className="key-eye"
            onClick={() => setShowKey((v) => !v)}
            aria-label={showKey ? "Hide key" : "Show key"}
          >
            {showKey ? <EyeOff size={20} /> : <Eye size={20} />}
          </button>
        </div>
        <p id="key-status" className={showError ? "field-error" : "field-help"} role={showError ? "alert" : undefined}>
          {showError ? keyError : keyState === "checking" ? "Checking your key…" : "Your key stays on this device."}
        </p>
      </div>

      {keyState === "ok" && models.length > 0 && (
        <div className="field">
          <label htmlFor="model" className="field-label">
            Model
          </label>
          <select id="model" className="model-select" value={modelId} onChange={(event) => onModel(event.target.value)}>
            <option value={AUTO_MODEL}>Auto · best for reviewers{autoPick ? ` (${autoPick.label})` : ""}</option>
            {models.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </div>
      )}
    </>
  );
}
