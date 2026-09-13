"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { Resource, ResourceField } from "@/lib/manifest";

type PublicFormProps = {
  moduleKey: string;
  resource: Resource;
  title: string;
  description?: string;
  submitLabel?: string;
  options?: Record<string, Array<{ value: string; label: string; payload?: unknown }>>;
  headingLevel?: "h1" | "h2";
  defaults?: Record<string, string | number | boolean>;
};

function inputType(field: ResourceField) {
  if (field.key === "phone") return "tel";
  if (field.key.endsWith("_time")) return "time";
  if (["email", "url", "number", "date", "time"].includes(field.type)) return field.type;
  if (field.type === "datetime") return "datetime-local";
  return "text";
}

function Field({ field, idPrefix, options, defaultValue }: { field: ResourceField; idPrefix: string; options?: Array<{ value: string; label: string; payload?: unknown }>; defaultValue?: string | number | boolean }) {
  const id = `${idPrefix}-${field.key}`;
  if (field.type === "relation" && !options?.length) {
    return <label htmlFor={id}><span>{field.label}</span><select id={id} disabled><option>No options available</option></select><small>This request is not available yet. Please contact the team for help.</small></label>;
  }
  if (field.type === "json" && options?.length) {
    return <fieldset className="form-wide form-options"><legend>{field.label}{field.required ? " *" : ""}</legend>{options.map((option) => <label key={option.value}><input name={field.key} type="checkbox" value={JSON.stringify(option.payload ?? { id: option.value })} /><span>{option.label}</span></label>)}</fieldset>;
  }
  if (field.type === "boolean") {
    return <label className="form-check" htmlFor={id}><input id={id} name={field.key} type="checkbox" value="true" defaultChecked={defaultValue === true} /><span>{field.label}</span></label>;
  }
  if ((field.type === "select" && field.options?.length) || options?.length) {
    const choices = options ?? field.options?.map(([value, label]) => ({ value, label })) ?? [];
    return <label htmlFor={id}><span>{field.label}{field.required ? " *" : ""}</span><select id={id} name={field.key} required={field.required} defaultValue={defaultValue === undefined ? "" : String(defaultValue)}><option value="">Choose an option</option>{choices.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}</select>{field.help_text ? <small>{field.help_text}</small> : null}</label>;
  }
  if (field.key === "items" && !options?.length) return <label className="form-wide" htmlFor={id}><span>What would you like to order?</span><textarea id={id} name={field.key} rows={4} required placeholder="One item per line. Include quantities or any special requests." /><small>This sends an order request. Availability and the final price must be confirmed by the team.</small></label>;
  if (field.type === "textarea" || field.type === "json") {
    return <label className="form-wide" htmlFor={id}><span>{field.label}{field.required ? " *" : ""}</span><textarea id={id} name={field.key} required={field.required} rows={field.type === "json" ? 3 : 5} placeholder={field.type === "json" ? "Add the requested details" : undefined} defaultValue={defaultValue === undefined ? "" : String(defaultValue)} />{field.help_text ? <small>{field.help_text}</small> : null}</label>;
  }
  return <label htmlFor={id}><span>{field.key === "customer" ? "Your name" : field.label}{field.required ? " *" : ""}</span><input id={id} name={field.key} type={inputType(field)} required={field.required} step={field.type === "number" ? field.key === "rating" ? 1 : "any" : undefined} min={field.key === "rating" ? 1 : undefined} max={field.key === "rating" ? 5 : undefined} defaultValue={defaultValue === undefined || typeof defaultValue === "boolean" ? "" : defaultValue} />{field.help_text ? <small>{field.help_text}</small> : null}</label>;
}

export function PublicForm({ moduleKey, resource, title, description, submitLabel = "Submit", options = {}, headingLevel = "h2", defaults = {} }: PublicFormProps) {
  const idPrefix = useId().replaceAll(":", "");
  const Heading = headingLevel;
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [message, setMessage] = useState("");
  const messageRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (message && (state === "sent" || state === "error")) messageRef.current?.focus();
  }, [message, state]);
  const allowed = new Set(resource.public_create_fields ?? []);
  const fields = (resource.fields ?? []).filter((field) => allowed.has(field.key) && field.type !== "file" && field.key !== "source"
    && !(field.type === "relation" && !field.required && !options[field.key]?.length)
    && !(field.type === "json" && !field.required && field.key !== "items" && !options[field.key]?.length));
  const unavailable = fields.some((field) => field.type === "relation" && field.required && !options[field.key]?.length);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (unavailable || state === "sending") return;
    setState("sending");
    setMessage("");
    const form = event.currentTarget;
    const formData = new FormData(form);
    const missingChoice = fields.find((field) => field.required && field.type === "json" && options[field.key]?.length && !formData.getAll(field.key).length);
    if (missingChoice) {
      setState("error");
      setMessage(`Choose at least one option for ${missingChoice.label.toLowerCase()}.`);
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
      setMessage(result.mock ? "Mock submission accepted. Nothing was sent or saved." : "Thank you. Your request has been received.");
      return;
    }
    const body = await response.json().catch(() => ({})) as { detail?: string };
    setState("error");
    setMessage(body.detail ?? "We could not send this request. Please try again.");
    } catch {
      setState("error");
      setMessage("We could not confirm delivery. Your details are still here. Check your connection before trying again.");
    }
  }

  if (!fields.length) return null;
  return <section className="section form-section">
    <div className="form-intro"><Heading>{title}</Heading>{description ? <p>{description}</p> : null}</div>
    <form className="public-form" onSubmit={submit} aria-busy={state === "sending"}>
      <div className="form-grid">{fields.map((field) => <Field field={field} idPrefix={idPrefix} options={options[field.key]} defaultValue={defaults[field.key]} key={field.key} />)}</div>
      <button type="submit" disabled={state === "sending" || unavailable}>{state === "sending" ? "Sending…" : submitLabel}<span aria-hidden="true">↗</span></button>
      {unavailable ? <p className="form-message" role="status">This request is currently unavailable because there are no options to choose from.</p> : null}
      {message ? <p ref={messageRef} tabIndex={-1} className={`form-message ${state}`} role={state === "error" ? "alert" : "status"}>{message}</p> : null}
    </form>
  </section>;
}
