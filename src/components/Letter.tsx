"use client";

import { useEffect, useRef, useState } from "react";

const ENDPOINT = "https://formspree.io/f/mlgwqolj";

/* The form is the letter. Posting it drops an envelope into the box on the wall. */
export function Letter({ email }: { email: string }) {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "failed">("idle");
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const send = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    setState("sending");
    try {
      const res = await fetch(ENDPOINT, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } });
      if (!res.ok) throw new Error(String(res.status));
      form.reset();
      setState("sent");
      dispatchEvent(new Event("letter:posted"));
    } catch {
      setState("failed");
    }
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      location.href = `mailto:${email}`;
    }
  };

  return (
    <>
      <form className="letter" onSubmit={send}>
        <label>
          <span>Your name</span>
          <input name="name" autoComplete="name" required />
        </label>
        <label>
          <span>Your email</span>
          <input name="email" type="email" autoComplete="email" required />
        </label>
        <label>
          <span>What&apos;s it about?</span>
          <textarea name="message" rows={3} required />
        </label>
        <button className="btn" type="submit" disabled={state === "sending"}>{state === "sending" ? "Posting" : "Post it"}</button>
        <p role="status">
          {state === "sent" && "Posted. It's in my inbox, and I usually reply within a day."}
          {state === "failed" && `That didn't go through. Try again, or write to ${email}.`}
        </p>
      </form>
      <p className="mail">
        <a href={`mailto:${email}`}>{email}</a>
        <button type="button" onClick={copy}><span aria-live="polite">{copied ? "Copied" : "Copy"}</span></button>
      </p>
    </>
  );
}
