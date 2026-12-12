"use client";

import { useState } from "react";
import { Check, Eye, EyeOff, LoaderCircle, Settings2, Sparkles } from "lucide-react";
import { PROVIDERS } from "@/lib/ai/providers";
import { AUTO_MODEL, type ModelOption, type Provider, type ProviderId } from "@/lib/ai/types";
import type { KeyState } from "./ReviewerMaker";
import ModelSelect from "./ModelSelect";
import "./styles/ai-picker.css";

export type PickerProps = {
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
  // the picker can show on the form and in settings at once, so their ids must differ
  idPrefix?: string;
};

export default function AiPicker(props: PickerProps) {
  const { provider, providerId, onProvider, apiKey, onKey, keyState, keyError, models, modelId, onModel, idPrefix = "" } = props;
  const keyId = `${idPrefix}api-key`;
  const statusId = `${idPrefix}key-status`;
  const modelFieldId = `${idPrefix}model`;
  const [showKey, setShowKey] = useState(false);
  const showError = keyState === "bad" && keyError;
  const autoList = provider.rankForReviewer(models);
  const autoPick = autoList[0];
  const autoIds = new Set(autoList.map((m) => m.id));

  return (
    <>
      <fieldset className="field ai-switch">
        <legend className="field-label">Which AI?</legend>
        <div className="ai-options">
          {PROVIDERS.map((p) => (
            <label key={p.id} className={`ai-option ${p.id === providerId ? "is-on" : ""}`}>
              <input type="radio" name={`${idPrefix}provider`} value={p.id} checked={p.id === providerId} onChange={() => onProvider(p.id)} />
              {p.name}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="field">
        <div className="field-row">
          <label htmlFor={keyId} className="field-label">
            {provider.name} API key
          </label>
          <a className="field-link" href={provider.keyUrl} target="_blank" rel="noreferrer">
            {provider.id === "gemini" ? "Get a Free Key" : "Get a Key"}
          </a>
        </div>
        <div className={`key-box ${showError ? "has-error" : ""}`}>
          <input
            id={keyId}
            className="key-input"
            type={showKey ? "text" : "password"}
            value={apiKey}
            onChange={(event) => onKey(event.target.value)}
            placeholder={provider.keyPlaceholder}
            autoComplete="off"
            spellCheck={false}
            aria-invalid={Boolean(showError)}
            aria-describedby={statusId}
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
        <p id={statusId} className={showError ? "field-error" : "field-help"} role={showError ? "alert" : undefined}>
          {showError ? keyError : keyState === "checking" ? "Checking your key…" : "Your key stays on this device."}
        </p>
      </div>

      {keyState === "ok" && models.length > 0 && (
        <div className="field">
          <label htmlFor={modelFieldId} className="field-label">
            Model
          </label>
          <ModelSelect
            id={modelFieldId}
            value={modelId}
            onChange={onModel}
            options={[
              {
                value: AUTO_MODEL,
                label: "Auto",
                hint: autoPick ? `${provider.autoLabel} · starts with ${autoPick.label}` : `No ${provider.autoBadge.toLowerCase()} model found. Pick one below.`,
              },
              ...models.map((m) => ({ value: m.id, label: m.label, badge: autoIds.has(m.id) ? provider.autoBadge : undefined })),
            ]}
          />
        </div>
      )}
    </>
  );
}

type SummaryProps = {
  provider: Provider;
  keyState: KeyState;
  models: ModelOption[];
  modelId: string;
  onOpen: () => void;
};

// once a key works, the form only shows which AI is in use; tapping it opens settings (ark, 2026-12-13)
export function AiSummary({ provider, keyState, models, modelId, onOpen }: SummaryProps) {
  const chosen = models.find((m) => m.id === modelId);
  const autoPick = provider.rankForReviewer(models)[0];
  const modelText =
    keyState !== "ok" ? "Checking your key…" : chosen ? chosen.label : `Auto${autoPick ? ` · ${autoPick.label}` : ""}`;

  return (
    <button type="button" className="ai-summary" onClick={onOpen} aria-haspopup="dialog">
      <span className="ai-summary-icon" aria-hidden="true">
        {keyState === "ok" ? <Sparkles size={18} /> : <LoaderCircle className="key-spin" size={18} />}
      </span>
      <span className="ai-summary-text">
        <strong>{provider.name}</strong>
        <span className="ai-summary-model">{modelText}</span>
      </span>
      <span className="ai-summary-edit">
        <Settings2 size={18} aria-hidden="true" />
        Change
      </span>
    </button>
  );
}
