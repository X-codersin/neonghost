"use client";

import { useState, type FormEvent } from "react";

type Field = "name" | "email" | "subject" | "message";
type Values = Record<Field, string>;
type Errors = Partial<Record<Field, string>>;

const emptyValues: Values = { name: "", email: "", subject: "", message: "" };

function validate(values: Values): Errors {
  const errors: Errors = {};
  if (values.name.trim().length < 2) errors.name = "Enter your name (at least 2 characters).";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) errors.email = "Enter a valid email address.";
  if (values.subject.trim().length < 3) errors.subject = "Enter a subject (at least 3 characters).";
  if (values.message.trim().length < 20) errors.message = "Write at least 20 characters so your message has enough context.";
  return errors;
}

export default function ContactForm() {
  const [values, setValues] = useState<Values>(emptyValues);
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState("");

  function update(field: Field, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setStatus("");
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = validate(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      setStatus("Please fix the highlighted fields.");
      const firstInvalid = Object.keys(nextErrors)[0];
      event.currentTarget.querySelector<HTMLElement>(`[name="${firstInvalid}"]`)?.focus();
      return;
    }
    setStatus("All fields are valid. This frontend-only form cannot deliver messages, so nothing was sent or saved. Please contact @neonghostt on Instagram.");
  }

  return <>
    <p className="contact-notice"><strong>CONTACT CHANNEL STATUS</strong> — This form is frontend-only. It validates your message in this browser but does not send or store it. For a real response, message <a href="https://www.instagram.com/neonghostt/" target="_blank" rel="noreferrer">@neonghostt on Instagram</a>.</p>
    <form className="contact-form" onSubmit={submit} noValidate>
      <TextField field="name" label="Name" autoComplete="name" value={values.name} error={errors.name} onChange={update}/>
      <TextField field="email" label="Email" type="email" autoComplete="email" value={values.email} error={errors.email} onChange={update}/>
      <TextField field="subject" label="Subject" value={values.subject} error={errors.subject} onChange={update}/>
      <div className="contact-field">
        <label htmlFor="contact-message">Message</label>
        <textarea id="contact-message" name="message" rows={6} value={values.message} aria-invalid={Boolean(errors.message)} aria-describedby={errors.message ? "contact-message-error" : undefined} onChange={(event) => update("message", event.target.value)}/>
        {errors.message && <span className="field-error" id="contact-message-error">{errors.message}</span>}
      </div>
      {status && <p className={`contact-status ${Object.keys(errors).length ? "contact-status-error" : ""}`} role={Object.keys(errors).length ? "alert" : "status"} aria-live="polite">{status}</p>}
      <button className="contact-submit" type="submit">SUBMIT MESSAGE <span aria-hidden="true">↗</span></button>
    </form>
  </>;
}

function TextField({ field, label, type = "text", autoComplete, value, error, onChange }: { field: Exclude<Field, "message">; label: string; type?: string; autoComplete?: string; value: string; error?: string; onChange: (field: Field, value: string) => void }) {
  return <div className="contact-field">
    <label htmlFor={`contact-${field}`}>{label}</label>
    <input id={`contact-${field}`} name={field} type={type} autoComplete={autoComplete} value={value} aria-invalid={Boolean(error)} aria-describedby={error ? `contact-${field}-error` : undefined} onChange={(event) => onChange(field, event.target.value)}/>
    {error && <span className="field-error" id={`contact-${field}-error`}>{error}</span>}
  </div>;
}
