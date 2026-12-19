"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { KolCaptcha } from "./kol-captcha";
import { KolFields } from "./kol-fields";
import {
  formToKolPayload,
  kolToForm,
  type KolFormState,
} from "@/lib/kol-form";
import type { PublicKol } from "@/lib/types";

function KolLogin() {
  const router = useRouter();
  const [nickname, setNickname] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [captchaKey, setCaptchaKey] = useState(0);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const captcha = new FormData(e.currentTarget).get("altcha");
    if (typeof captcha !== "string" || captcha.length === 0) {
      setError("Complete the human verification first.");
      return;
    }

    setPending(true);

    try {
      const res = await fetch("/api/kols/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nickname, password, captcha }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(data.error ?? "Failed to open profile.");
        if (res.status === 401 || res.status === 403 || res.status >= 500) {
          setCaptchaKey((key) => key + 1);
        }
        return;
      }

      setPassword("");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
      setCaptchaKey((key) => key + 1);
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="relative z-10 mx-auto w-full max-w-md px-6 py-14 md:py-20">
      <p className="label">KOL access</p>
      <h1 className="display mt-3 text-4xl leading-tight sm:text-5xl">
        Open your profile
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-text-2">
        Use your nickname (which is also your username) and your password. Both
        are required.
      </p>

      <div className="card-flat mt-7 p-6 sm:p-7">
        <p className="label !text-text-4">Username &amp; password</p>
        <form onSubmit={handleSubmit} className="mt-4 space-y-5">
          <div>
            <label
              htmlFor="kol-login-nickname"
              className="label mb-2 block !text-text-3"
            >
              Nickname / username
            </label>
            <input
              id="kol-login-nickname"
              name="username"
              className="field"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="Your nickname (username)"
              autoComplete="username"
              required
            />
          </div>
          <div>
            <label
              htmlFor="kol-login-password"
              className="label mb-2 block !text-text-3"
            >
              Password
            </label>
            <input
              id="kol-login-password"
              name="password"
              className="field"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
              required
            />
          </div>
          <div>
            <p className="label mb-2 !text-text-3">Human verification</p>
            <KolCaptcha key={captchaKey} />
          </div>

          {error && (
            <p className="rounded-xl border border-danger/35 bg-danger/10 px-3.5 py-2.5 text-sm text-danger">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="btn btn-primary w-full"
            disabled={pending || !nickname || !password}
          >
            {pending ? "Opening…" : "Open my profile"}
          </button>
        </form>
      </div>

      <p className="mt-6 text-center text-xs leading-relaxed text-text-4">
        Lost your password? We can&apos;t recover it. Email{" "}
        <a
          href="mailto:me@feyber.asia"
          className="text-text-2 underline decoration-border-strong underline-offset-4"
        >
          me@feyber.asia
        </a>{" "}
        and we&apos;ll help you remove the old profile so you can register again.
      </p>
      <p className="mt-4 text-center text-sm text-text-3">
        New here?{" "}
        <Link
          href="/kols/daftar"
          className="text-text underline decoration-border-strong underline-offset-4"
        >
          Register as a KOL
        </Link>
      </p>
    </section>
  );
}

function KolEditor({ kol }: { kol: PublicKol }) {
  const router = useRouter();
  const [form, setForm] = useState<KolFormState>(() => kolToForm(kol));
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  function flash(message: string) {
    setNotice(message);
    window.setTimeout(() => setNotice(null), 3500);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setPending(true);

    try {
      const res = await fetch(`/api/kols/${kol.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formToKolPayload(form)),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(data.error ?? "Failed to save profile.");
        return;
      }

      flash("Profile saved.");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setPending(false);
    }
  }

  async function handleDelete() {
    setError(null);
    setDeleting(true);

    try {
      const res = await fetch(`/api/kols/${kol.id}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(data.error ?? "Failed to delete profile.");
        setConfirmDelete(false);
        return;
      }

      router.push("/kols");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setDeleting(false);
    }
  }

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/kols/auth/logout", { method: "POST" });
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <section className="relative z-10 mx-auto w-full max-w-3xl px-6 py-12 md:py-16">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="label">KOL profile</p>
          <h1 className="display mt-2 text-3xl sm:text-4xl">
            {kol.nickname}
          </h1>
          <p className="mt-2 text-sm text-text-2">
            Edit your roster profile below. Your changes go live as soon as you
            save.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/kols" className="btn btn-ghost btn-sm">
            View roster
          </Link>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={handleLogout}
            disabled={loggingOut}
          >
            {loggingOut ? "Closing…" : "Close profile"}
          </button>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-bg-2/60 px-4 py-3">
        <span
          className={`chip ${
            kol.status === "approved" ? "chip-success" : "chip-web3"
          }`}
        >
          {kol.status === "approved" ? "Approved" : "Pending approval"}
        </span>
        <p className="text-xs text-text-3">
          {kol.status === "approved"
            ? "Your profile is live on the roster and agency page."
            : "Your profile is hidden from the roster and agency page until admin approves it."}
        </p>
      </div>

      <div className="mt-6 rounded-2xl border border-amber/30 bg-amber-soft p-4">
        <p className="text-sm font-semibold text-amber-hot">
          Keep your nickname and password safe.
        </p>
        <p className="mt-1 text-xs leading-relaxed text-text-2">
          Your nickname is your login username. You&apos;ll need it together
          with your password to open this profile again. We can&apos;t recover a
          lost password — contact me@feyber.asia if that happens.
        </p>
      </div>

      <form onSubmit={handleSave} className="mt-5 space-y-5">
        <div className="card-flat p-5 sm:p-7">
          <KolFields
            value={form}
            onChange={setForm}
            disabled={pending}
            idPrefix="profile"
          />
        </div>

        {error && (
          <p className="rounded-xl border border-danger/35 bg-danger/10 px-4 py-3 text-sm text-danger">
            {error}
          </p>
        )}
        {notice && (
          <p className="rounded-xl border border-success/35 bg-success/10 px-4 py-3 text-sm text-success">
            {notice}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => setConfirmDelete(true)}
            disabled={pending || deleting}
          >
            Delete profile
          </button>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={pending}
          >
            {pending ? "Saving…" : "Save changes"}
          </button>
        </div>

        {confirmDelete && (
          <div className="rounded-2xl border border-danger/35 bg-danger/10 p-4">
            <p className="text-sm font-semibold text-danger">
              Delete this profile permanently?
            </p>
            <p className="mt-1 text-xs leading-relaxed text-text-2">
              Your roster listing and access will be removed. This can&apos;t be
              undone. You can register again with a new profile and password
              afterwards.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={handleDelete}
                disabled={deleting}
              >
                {deleting ? "Deleting…" : "Yes, delete profile"}
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setConfirmDelete(false)}
                disabled={deleting}
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </form>
    </section>
  );
}

export function KolsProfileClient({ kol }: { kol: PublicKol | null }) {
  return kol ? <KolEditor kol={kol} /> : <KolLogin />;
}
