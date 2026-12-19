"use client";

import { useState } from "react";
import Link from "next/link";
import { KolCaptcha } from "./kol-captcha";
import { KolFields } from "./kol-fields";
import {
  emptyKolForm,
  formatRate,
  formToKolPayload,
  type KolFormState,
} from "@/lib/kol-form";
import { KOL_RATE_TYPES, type PublicKol } from "@/lib/types";

function PasswordWarning() {
  return (
    <div className="rounded-2xl border border-amber/35 bg-amber-soft p-4">
      <p className="text-sm font-semibold text-amber-hot">
        Save your nickname and password.
      </p>
      <p className="mt-1 text-xs leading-relaxed text-text-2">
        Your nickname is your login username. You&apos;ll need both it and your
        password to open, edit, or delete your KOL profile. We only store a
        hashed version of the password and can&apos;t recover it, so if you lose
        it, ask us to remove the profile and register again.
      </p>
    </div>
  );
}

export function KolsRegisterForm() {
  const [form, setForm] = useState<KolFormState>(emptyKolForm);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [created, setCreated] = useState<PublicKol | null>(null);
  const [acknowledged, setAcknowledged] = useState(false);
  const [captchaKey, setCaptchaKey] = useState(0);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords don't match.");
      return;
    }

    const captcha = new FormData(e.currentTarget).get("altcha");
    if (typeof captcha !== "string" || captcha.length === 0) {
      setError("Complete the human verification first.");
      return;
    }

    setPending(true);
    try {
      const res = await fetch("/api/kols", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formToKolPayload(form),
          password,
          captcha,
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(data.error ?? "Failed to save profile.");
        if (res.status === 403 || res.status === 409 || res.status >= 500) {
          setCaptchaKey((key) => key + 1);
        }
        return;
      }

      setCreated(data.kol as PublicKol);
      setPassword("");
      setConfirm("");
    } catch {
      setError("Network error. Please try again.");
      setCaptchaKey((key) => key + 1);
    } finally {
      setPending(false);
    }
  }

  if (created) {
    return (
      <section className="relative z-10 mx-auto w-full max-w-2xl px-6 py-12 md:py-16">
        <div className="card-flat p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="chip chip-success">Profile saved</span>
            <span className="chip chip-web3">Pending admin approval</span>
          </div>
          <h1 className="display mt-5 text-3xl sm:text-4xl">
            Profile saved, {created.nickname}.
          </h1>
          <p className="mt-3 text-text-2">
            Admin will review your profile before it goes live.
          </p>
          <div className="mt-5 rounded-2xl border border-aura/35 bg-si-soft p-4">
            <p className="text-sm font-semibold text-aura">Not public yet.</p>
            <p className="mt-1 text-xs leading-relaxed text-text-2">
              Your profile will appear on the KOL roster and agency page only
              after FEYBER approves it. You can open and edit it right now
              without typing your password again.
            </p>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-bg-2/60 px-4 py-3">
            <span className="label !text-text-3">Your username</span>
            <span className="font-mono text-sm text-text">
              {created.nickname}
            </span>
          </div>

          <div className="mt-4">
            <PasswordWarning />
          </div>

          <label className="mt-5 flex items-start gap-3 text-sm text-text-2">
            <input
              type="checkbox"
              checked={acknowledged}
              onChange={(e) => setAcknowledged(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[var(--amber)]"
            />
            <span>I have saved my nickname and password somewhere safe.</span>
          </label>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              href="/kols/profil"
              className={`btn btn-primary ${acknowledged ? "" : "pointer-events-none opacity-45"}`}
              aria-disabled={!acknowledged}
              tabIndex={acknowledged ? 0 : -1}
            >
              Open my profile <span aria-hidden>→</span>
            </Link>
            <Link href="/kols" className="btn btn-ghost">
              Back to roster
            </Link>
          </div>

          <div className="mt-8 border-t border-border/70 pt-5">
            <p className="label !text-text-4">Your listed rates</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {KOL_RATE_TYPES.filter(({ key }) => created.rates[key]).map(
                ({ key, label }) => {
                  const rate = created.rates[key];
                  if (!rate) return null;
                  return (
                    <div
                      key={key}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-bg-2/60 px-4 py-2.5 text-sm"
                    >
                      <span className="text-text-2">{label}</span>
                      <span className="font-mono text-text">
                        {formatRate(rate)}
                      </span>
                    </div>
                  );
                }
              )}
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="relative z-10 mx-auto w-full max-w-3xl px-6 py-12 md:py-16">
      <p className="label">KOL registration</p>
      <h1 className="display mt-3 text-[clamp(2.3rem,5.2vw,3.6rem)] leading-[1.05]">
        Join the{" "}
        <span className="bg-gradient-to-r from-[#c084fc] to-[#fbbf24] bg-clip-text text-transparent">
          roster
        </span>
      </h1>
      <p className="mt-3 max-w-xl text-text-2">
        Tell agencies what you create and your rates. After you save, admin
        will review your profile before it appears on the roster and agency
        page.
      </p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-5">
        <div className="card-flat p-5 sm:p-7">
          <KolFields
            value={form}
            onChange={setForm}
            disabled={pending}
            idPrefix="register"
          />
        </div>

        <div className="card-flat p-5 sm:p-7">
          <h2 className="label !text-text-3">Your password</h2>
          <p className="mt-1 text-xs text-text-4">
            Choose your own password to open, edit, or delete this profile
            later. Minimum 8 characters.
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="register-password"
                className="label mb-2 block !text-text-3"
              >
                Password
              </label>
              <input
                id="register-password"
                name="password"
                className="field"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete="new-password"
                minLength={8}
                required
              />
            </div>
            <div>
              <label
                htmlFor="register-password-confirm"
                className="label mb-2 block !text-text-3"
              >
                Confirm password
              </label>
              <input
                id="register-password-confirm"
                name="passwordConfirm"
                className="field"
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="••••••••"
                autoComplete="new-password"
                minLength={8}
                required
              />
            </div>
          </div>
          <div className="mt-4">
            <PasswordWarning />
          </div>
        </div>

        <div className="card-flat p-5 sm:p-7">
          <h2 className="label !text-text-3">Human verification</h2>
          <p className="mt-1 text-xs text-text-4">
            Quick privacy-friendly proof-of-work check — no image puzzles.
          </p>
          <div className="mt-3">
            <KolCaptcha key={captchaKey} />
          </div>
        </div>

        {error && (
          <p className="rounded-xl border border-danger/35 bg-danger/10 px-4 py-3 text-sm text-danger">
            {error}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/kols" className="btn btn-ghost">
            ← Back to roster
          </Link>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={pending}
          >
            {pending ? "Saving…" : "Save profile"}
          </button>
        </div>
      </form>
    </section>
  );
}
