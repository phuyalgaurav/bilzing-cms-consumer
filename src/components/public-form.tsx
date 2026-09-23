"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { Resource, ResourceField } from "@/lib/manifest";
import { fieldFromPublicError, publicFormChrome, publicFormDescription, publicFormFieldError, publicFormFieldLabel, publicFormGroups, publicFormGuidance, publicFormLocale, publicFormOptionRequired, publicFormRateLimit, publicFormSubmitLabel, publicFormSuccess, publicFormWorkflow, type PublicFormWorkflow } from "@/lib/form-workflow";

type PublicFormProps = {
  moduleKey: string;
  resource: Resource;
  title: string;
  description?: string;
  submitLabel?: string;
  options?: Record<string, Array<{ value: string; label: string; payload?: unknown }>>;
  headingLevel?: "h1" | "h2";
  defaults?: Record<string, string | number | boolean>;
  workflow?: PublicFormWorkflow;
  locale?: string;
};

function inputType(field: ResourceField) {
  if (field.key === "phone") return "tel";
  if (field.key.endsWith("_time")) return "time";
  if (["email", "url", "number", "date", "time"].includes(field.type)) return field.type;
  if (field.type === "datetime") return "datetime-local";
  return "text";
}

function Field({ field, idPrefix, options, defaultValue, invalid = false, locale = "en" }: { field: ResourceField; idPrefix: string; options?: Array<{ value: string; label: string; payload?: unknown }>; defaultValue?: string | number | boolean; invalid?: boolean; locale?: string }) {
  const id = `${idPrefix}-${field.key}`;
  const label = publicFormFieldLabel(field.key, field.label, locale);
  const copy = publicFormChrome(locale);
  if (field.type === "relation" && !options?.length) {
    return <label htmlFor={id}><span>{label}</span><select id={id} disabled><option>{copy.noOptions}</option></select><small>{copy.relationUnavailable}</small></label>;
  }
  if (field.type === "json" && options?.length) {
    return <fieldset className="form-wide form-options" aria-invalid={invalid || undefined} aria-required={field.required || undefined}><legend>{label}{field.required ? " *" : ""}</legend>{options.map((option) => <label key={option.value}><input name={field.key} type="checkbox" value={JSON.stringify(option.payload ?? { id: option.value })} /><span>{option.label}</span></label>)}</fieldset>;
  }
  if (field.type === "boolean") {
    return <label className="form-check" htmlFor={id}><input id={id} name={field.key} type="checkbox" value="true" required={field.required} aria-invalid={invalid || undefined} defaultChecked={defaultValue === true} /><span>{label}{field.required ? " *" : ""}</span></label>;
  }
  if ((field.type === "select" && field.options?.length) || options?.length) {
    const choices = options ?? field.options?.map(([value, label]) => ({ value, label })) ?? [];
    return <label htmlFor={id}><span>{label}{field.required ? " *" : ""}</span><select id={id} name={field.key} required={field.required} aria-invalid={invalid || undefined} defaultValue={defaultValue === undefined ? "" : String(defaultValue)}><option value="">{copy.chooseOption}</option>{choices.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}</select>{field.help_text ? <small>{field.help_text}</small> : null}</label>;
  }
  if (field.key === "items" && !options?.length) return <label className="form-wide" htmlFor={id}><span>What would you like to order?</span><textarea id={id} name={field.key} rows={4} required placeholder="One item per line. Include quantities or any special requests." /><small>This sends an order request. Availability and the final price must be confirmed by the team.</small></label>;
  if (field.type === "textarea" || field.type === "json") {
    return <label className="form-wide" htmlFor={id}><span>{label}{field.required ? " *" : ""}</span><textarea id={id} name={field.key} required={field.required} aria-invalid={invalid || undefined} rows={field.type === "json" ? 3 : 5} placeholder={field.type === "json" ? "Add the requested details" : undefined} defaultValue={defaultValue === undefined ? "" : String(defaultValue)} />{field.help_text ? <small>{field.help_text}</small> : null}</label>;
  }
  return <label htmlFor={id}><span>{field.key === "customer" ? (publicFormLocale(locale) === "ne" ? "तपाईंको नाम" : "Your name") : label}{field.required ? " *" : ""}</span><input id={id} name={field.key} type={inputType(field)} required={field.required} aria-invalid={invalid || undefined} step={field.type === "number" ? field.key === "rating" ? 1 : "any" : undefined} min={field.key === "rating" ? 1 : undefined} max={field.key === "rating" ? 5 : undefined} defaultValue={defaultValue === undefined || typeof defaultValue === "boolean" ? "" : defaultValue} />{field.help_text ? <small>{field.help_text}</small> : null}</label>;
}

export function PublicForm({ moduleKey, resource, title, description, submitLabel = "Submit", options = {}, headingLevel = "h2", defaults = {}, workflow: workflowOverride, locale: localeValue = "en" }: PublicFormProps) {
  const locale = publicFormLocale(localeValue);
  const copy = publicFormChrome(locale);
  const idPrefix = useId().replaceAll(":", "");
  const Heading = headingLevel;
  const workflow = workflowOverride ?? publicFormWorkflow(moduleKey, resource.key);
  const guidanceId = `${idPrefix}-guidance`;
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [message, setMessage] = useState("");
  const [invalidField, setInvalidField] = useState("");
  const [step, setStep] = useState(0);
  const messageRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (message && !invalidField && (state === "sent" || state === "error")) messageRef.current?.focus();
  }, [invalidField, message, state]);
  const allowed = new Set(resource.public_create_fields ?? []);
  const fields = (resource.fields ?? []).filter((field) => allowed.has(field.key) && field.type !== "file" && field.key !== "source"
    && !(field.type === "relation" && !field.required && !options[field.key]?.length)
    && !(field.type === "json" && !field.required && field.key !== "items" && !options[field.key]?.length));
  const unavailable = fields.some((field) => field.type === "relation" && field.required && !options[field.key]?.length);
  const groups = publicFormGroups(workflow, fields, locale);
  const staged = fields.length >= 8 && groups.length > 1;
  const activeStep = Math.min(step, Math.max(0, groups.length - 1));
  const stepForField = (fieldKey: string) => Math.max(0, groups.findIndex((group) => group.fields.some((field) => field.key === fieldKey)));

  function advance(event: React.MouseEvent<HTMLButtonElement>) {
    const fieldset = event.currentTarget.closest("fieldset");
    const missingChoice = groups[activeStep]?.fields.find((field) => field.required && field.type === "json" && options[field.key]?.length
      && !fieldset?.querySelector<HTMLInputElement>(`input[name="${CSS.escape(field.key)}"]:checked`));
    if (missingChoice) {
      setState("error"); setMessage(publicFormOptionRequired(publicFormFieldLabel(missingChoice.key, missingChoice.label, locale), locale)); setInvalidField(missingChoice.key);
      fieldset?.querySelector<HTMLInputElement>(`input[name="${CSS.escape(missingChoice.key)}"]`)?.focus();
      return;
    }
    const invalid = fieldset?.querySelector<HTMLElement>(":invalid");
    if (invalid) { invalid.focus(); (invalid as HTMLInputElement).reportValidity?.(); return; }
    setStep((current) => Math.min(groups.length - 1, current + 1));
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (unavailable || state === "sending") return;
    const form = event.currentTarget;
    const firstInvalid = form.querySelector<HTMLElement>(":invalid");
    if (firstInvalid) {
      const fieldName = firstInvalid.getAttribute("name") ?? "";
      setStep(stepForField(fieldName));
      window.requestAnimationFrame(() => { firstInvalid.focus(); (firstInvalid as HTMLInputElement).reportValidity?.(); });
      return;
    }
    setState("sending");
    setMessage("");
    setInvalidField("");
    const formData = new FormData(form);
    const missingChoice = fields.find((field) => field.required && field.type === "json" && options[field.key]?.length && !formData.getAll(field.key).length);
    if (missingChoice) {
      setState("error");
      setMessage(publicFormOptionRequired(publicFormFieldLabel(missingChoice.key, missingChoice.label, locale), locale));
      setInvalidField(missingChoice.key);
      setStep(stepForField(missingChoice.key));
      form.querySelector<HTMLInputElement>(`input[name="${CSS.escape(missingChoice.key)}"]`)?.focus();
      return;
    }
    const payload: Record<string, unknown> = {};
    if (allowed.has("source")) payload.source = "website";
    for (const field of fields) {
      const raw = formData.get(field.key);
      if (field.type === "json" && options[field.key]?.length) {
        payload[field.key] = formData.getAll(field.key).flatMap((value) => {
          if (typeof value !== "string") return [];
          try { return [JSON.parse(value) as unknown]; } catch { return []; }
        });
        continue;
      }
      if (field.type === "boolean") payload[field.key] = raw === "true";
      else if (typeof raw === "string" && raw.trim()) {
        if (field.key === "items" && !options[field.key]?.length) payload[field.key] = raw.split("\n").map((name) => name.trim()).filter(Boolean).map((name) => ({ name, quantity: 1 }));
        else if (field.type === "number") payload[field.key] = Number(raw);
        else if (field.type === "json") {
          try { payload[field.key] = JSON.parse(raw); }
          catch { payload[field.key] = raw; }
        } else payload[field.key] = raw.trim();
      }
    }
    try {
    const response = await fetch("/api/public-submit", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ module: moduleKey, resource: resource.key, payload }),
      signal: AbortSignal.timeout(20000),
    });
    if (response.ok) {
      form.reset();
      setState("sent");
      const result = await response.json().catch(() => ({})) as { mock?: boolean };
      setMessage(result.mock ? (locale === "ne" ? "डेमो अनुरोध स्वीकार भयो। केही पठाइएको वा सुरक्षित गरिएको छैन।" : "Mock submission accepted. Nothing was sent or saved.") : publicFormSuccess(workflow, locale));
      return;
    }
    const body = await response.json().catch(() => ({})) as { detail?: string; retry_after_seconds?: number; rate_limit?: { retry_after_seconds?: number } };
    const retryAfter = body.retry_after_seconds ?? body.rate_limit?.retry_after_seconds;
    const responseMessage = response.status === 429 && typeof retryAfter === "number"
      ? publicFormRateLimit(retryAfter, locale)
      : body.detail ?? copy.genericFailure;
    const responseField = fieldFromPublicError(responseMessage, allowed);
    setState("error");
    setMessage(responseField ? publicFormFieldError(locale) : responseMessage);
    setInvalidField(responseField);
    if (responseField) {
      setStep(stepForField(responseField));
      window.requestAnimationFrame(() => form.querySelector<HTMLElement>(`[name="${CSS.escape(responseField)}"]`)?.focus());
    }
    } catch {
      setState("error");
      setMessage(copy.connectionFailure);
    }
  }

  if (!fields.length) return null;
  return <section className="section form-section">
    <div className="form-intro"><Heading>{publicFormSubmitLabel(title, locale)}</Heading>{description ? <p>{publicFormDescription(description, locale)}</p> : null}<div className="form-assurance" id={guidanceId}><p>{publicFormGuidance(workflow, locale)}</p><p><strong>{copy.beforeSend}</strong> {copy.requiredHint}</p></div></div>
    <form className="public-form" lang={locale} noValidate onSubmit={submit} onInput={(event) => { if ((event.target as HTMLInputElement).name === invalidField) setInvalidField(""); }} aria-busy={state === "sending"} aria-describedby={guidanceId}>
      {staged ? <p className="form-progress" aria-live="polite">{copy.step(activeStep + 1, groups.length, groups[activeStep]?.label ?? "")}</p> : null}
      {groups.map((group, groupIndex) => <fieldset className="form-group" hidden={staged && groupIndex !== activeStep} key={group.key}>
        <legend>{group.label}</legend>
        <div className="form-grid">{group.fields.map((field) => <Field field={field} idPrefix={idPrefix} options={options[field.key]} defaultValue={defaults[field.key]} invalid={invalidField === field.key} locale={locale} key={field.key} />)}</div>
        {staged ? <div className="form-step-actions">
          {groupIndex > 0 ? <button className="form-back" type="button" onClick={() => setStep((current) => Math.max(0, current - 1))}>{locale === "ne" ? "अघिल्लो" : "Back"}</button> : null}
          {groupIndex < groups.length - 1 ? <button type="button" onClick={advance}>{locale === "ne" ? "अर्को" : "Continue"} <span aria-hidden="true">→</span></button> : <button type="submit" disabled={state === "sending" || unavailable}>{state === "sending" ? copy.sending : publicFormSubmitLabel(submitLabel, locale)}<span aria-hidden="true">↗</span></button>}
        </div> : null}
      </fieldset>)}
      {!staged ? <button type="submit" disabled={state === "sending" || unavailable}>{state === "sending" ? copy.sending : publicFormSubmitLabel(submitLabel, locale)}<span aria-hidden="true">↗</span></button> : null}
      {unavailable ? <p className="form-message" role="status">{copy.unavailable}</p> : null}
      {message ? <p ref={messageRef} tabIndex={-1} className={`form-message ${state}`} role={state === "error" ? "alert" : "status"}>{message}</p> : null}
    </form>
  </section>;
}
