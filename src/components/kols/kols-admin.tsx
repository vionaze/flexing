"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { KolCaptcha } from "./kol-captcha";
import { KolFields } from "./kol-fields";
import { KolAvatar } from "./kol-avatar";
import { KolAvatarUploader } from "./kol-avatar-upload";
import {
  formatRate,
  formToKolPayload,
  kolToForm,
  type KolFormState,
} from "@/lib/kol-form";
import { KOL_RATE_TYPES, type PublicKol } from "@/lib/types";

function sortByNickname(items: PublicKol[]): PublicKol[] {
  return [...items].sort((a, b) =>
    a.nickname.localeCompare(b.nickname, "en", { sensitivity: "base" })
  );
}

function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en", {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function AdminLogin() {
  const router = useRouter();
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
      const res = await fetch("/api/kols/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password, captcha }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(data.error ?? "Login failed");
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
    <main className="aura kols-shell relative flex min-h-dvh items-center justify-center overflow-hidden px-5 sm:px-6">
      <div className="relative z-10 w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="flex items-center justify-center gap-2.5">
            <span className="text-xl font-bold uppercase tracking-[0.16em]">
              FEYBER
            </span>
            <span className="label">KOL admin</span>
          </div>
          <h1 className="display mt-6 text-3xl">Roster admin</h1>
        </div>

        <div className="bento p-7">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label
                htmlFor="kols-admin-password"
                className="label mb-2.5 block !text-text-3"
              >
                Admin password
              </label>
              <input
                id="kols-admin-password"
                type="password"
                className="field"
                placeholder="••••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoFocus
                autoComplete="current-password"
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
              disabled={pending || !password}
            >
              {pending ? "Checking…" : "Log in"}
            </button>
          </form>
        </div>

        <p className="mt-8 text-center text-xs text-text-4">Private area</p>
      </div>
    </main>
  );
}

function AdminDashboard({ initialItems }: { initialItems: PublicKol[] }) {
  const router = useRouter();
  const [items, setItems] = useState<PublicKol[]>(() =>
    sortByNickname(initialItems)
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<KolFormState | null>(null);
  const [pending, setPending] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const [statusFilter, setStatusFilter] = useState<
    "all" | "pending" | "approved"
  >("all");
  const [moderatingId, setModeratingId] = useState<string | null>(null);

  function flash(message: string) {
    setNotice(message);
    window.setTimeout(() => setNotice(null), 3500);
  }

  function startEdit(kol: PublicKol) {
    setEditingId(kol.id);
    setForm(kolToForm(kol));
    setConfirmDeleteId(null);
    setError(null);
    setNotice(null);
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(null);
    setError(null);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!editingId || !form) return;
    setError(null);
    setPending(true);

    try {
      const res = await fetch(`/api/kols/${editingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formToKolPayload(form)),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(data.error ?? "Failed to save profile.");
        return;
      }

      const saved = data.kol as PublicKol;
      setItems((prev) =>
        sortByNickname(
          prev.map((item) => (item.id === saved.id ? saved : item))
        )
      );
      setEditingId(null);
      setForm(null);
      flash("Profile saved.");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setPending(false);
    }
  }

  async function handleDelete(id: string) {
    setError(null);
    setDeleting(true);

    try {
      const res = await fetch(`/api/kols/${id}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(data.error ?? "Failed to delete profile.");
        setConfirmDeleteId(null);
        return;
      }

      setItems((prev) => prev.filter((item) => item.id !== id));
      if (editingId === id) {
        setEditingId(null);
        setForm(null);
      }
      setConfirmDeleteId(null);
      flash("Profile deleted.");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setDeleting(false);
    }
  }

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/kols/admin/logout", { method: "POST" });
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  const pendingCount = items.filter(
    (item) => item.status === "pending"
  ).length;
  const approvedCount = items.filter(
    (item) => item.status === "approved"
  ).length;
  const visibleItems = items.filter(
    (item) => statusFilter === "all" || item.status === statusFilter
  );

  async function handleStatus(id: string, status: "pending" | "approved") {
    setError(null);
    setModeratingId(id);
    try {
      const res = await fetch(`/api/kols/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Failed to update status.");
        return;
      }
      const saved = data.kol as PublicKol;
      setItems((prev) =>
        prev.map((item) => (item.id === saved.id ? saved : item))
      );
      flash(
        status === "approved"
          ? "Profile approved."
          : "Profile moved back to pending."
      );
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setModeratingId(null);
    }
  }

  return (
    <main className="aura kols-shell relative min-h-dvh overflow-x-hidden">
      <header className="sticky top-0 z-30 border-b border-border/80 bg-bg/75 backdrop-blur-xl">
        <div className="mx-auto flex min-h-14 w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="h-2 w-2 rounded-full bg-text shadow-[0_0_16px_rgba(255,255,255,0.55)]" />
            <span className="text-sm font-semibold uppercase tracking-[0.22em] sm:text-base">
              FEYBER
            </span>
            <span className="label">KOL admin</span>
          </div>
          <h1 className="sr-only">Roster admin</h1>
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
              {loggingOut ? "Logging out…" : "Log out"}
            </button>
          </div>
        </div>
      </header>

      <section className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <p className="label">Managed profiles</p>
          <span className="chip">Sorted A–Z</span>
        </div>

        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <div className="bento p-5">
            <p className="label">Total KOLs</p>
            <p className="mt-3 font-mono text-5xl leading-none">
              {items.length}
            </p>
          </div>
          <div className="bento p-5">
            <p className="label">Pending</p>
            <p className="mt-3 font-mono text-5xl leading-none text-web3">
              {pendingCount}
            </p>
          </div>
          <div className="bento p-5">
            <p className="label">Approved</p>
            <p className="mt-3 font-mono text-5xl leading-none text-success">
              {approvedCount}
            </p>
          </div>
        </div>

        <div className="mt-4 inline-flex flex-wrap rounded-full border border-border bg-bg-2/70 p-1">
          {(
            [
              { key: "all", label: "All", count: items.length },
              { key: "pending", label: "Pending", count: pendingCount },
              { key: "approved", label: "Approved", count: approvedCount },
            ] as const
          ).map(({ key, label, count }) => (
            <button
              key={key}
              type="button"
              onClick={() => setStatusFilter(key)}
              className={`rounded-full px-3 py-1.5 text-[0.7rem] font-semibold transition-colors ${
                statusFilter === key
                  ? "bg-white text-[#141414]"
                  : "text-text-3 hover:text-text"
              }`}
            >
              {label} ({count})
            </button>
          ))}
        </div>

        {notice && (
          <p className="mt-5 rounded-xl border border-success/35 bg-success/10 px-4 py-3 text-sm text-success">
            {notice}
          </p>
        )}
        {error && (
          <p className="mt-5 rounded-xl border border-danger/35 bg-danger/10 px-4 py-3 text-sm text-danger">
            {error}
          </p>
        )}

        {visibleItems.length === 0 ? (
          <div className="bento mt-6 px-6 py-16 text-center text-text-3">
            {items.length === 0
              ? "No KOLs have registered yet."
              : statusFilter === "pending"
                ? "No profiles waiting for approval."
                : "No approved profiles yet."}
          </div>
        ) : (
          <ul className="mt-6 space-y-3">
            {visibleItems.map((kol) => {
              const isEditing = editingId === kol.id && form !== null;
              const statusChip = (
                <span
                  className={`chip ${
                    kol.status === "approved" ? "chip-success" : "chip-web3"
                  }`}
                >
                  {kol.status === "approved" ? "Approved" : "Pending"}
                </span>
              );
              return (
                <li key={kol.id} className="bento p-5">
                  {isEditing && form ? (
                    <form onSubmit={handleSave} className="space-y-5">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <h3 className="display text-xl">{kol.nickname}</h3>
                        <span className="chip chip-si">{kol.category}</span>
                        {statusChip}
                      </div>
                      <KolAvatarUploader
                        kol={kol}
                        onUpdated={(updated) =>
                          setItems((prev) =>
                            sortByNickname(
                              prev.map((item) =>
                                item.id === updated.id ? updated : item
                              )
                            )
                          )
                        }
                      />
                      <KolFields
                        value={form}
                        onChange={setForm}
                        disabled={pending}
                        idPrefix={`admin-${kol.id}`}
                      />
                      <div className="flex flex-wrap items-center justify-end gap-2">
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={cancelEdit}
                          disabled={pending}
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="btn btn-primary btn-sm"
                          disabled={pending}
                        >
                          {pending ? "Saving…" : "Save changes"}
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <KolAvatar
                              src={kol.avatarUrl}
                              size={40}
                            />
                            <h3 className="display text-xl">{kol.nickname}</h3>
                            <span className="chip chip-si">{kol.category}</span>
                            {statusChip}
                          </div>
                          {kol.bio && (
                            <p className="line-clamp-2 mt-2 max-w-2xl text-xs text-text-3">
                              {kol.bio}
                            </p>
                          )}
                          <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1.5">
                            {kol.socials.map((social) => (
                              <a
                                key={social.url}
                                href={social.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs text-text-3 underline decoration-border-strong underline-offset-2 transition-colors hover:text-text"
                              >
                                {social.platform} ↗
                              </a>
                            ))}
                          </div>
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {KOL_RATE_TYPES.filter(
                              ({ key }) => kol.rates[key]
                            ).map(({ key, short }) => {
                              const rate = kol.rates[key];
                              if (!rate) return null;
                              return (
                                <span
                                  key={key}
                                  className="rounded-full border border-border px-2.5 py-0.5 font-mono text-[0.7rem] text-text-3"
                                >
                                  {short} {formatRate(rate)}
                                </span>
                              );
                            })}
                          </div>
                          <p className="mt-3 text-[0.7rem] text-text-4">
                            Joined {formatDate(kol.createdAt)} · updated{" "}
                            {formatDate(kol.updatedAt)}
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap gap-2">
                        {kol.status === "pending" ? (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => handleStatus(kol.id, "approved")}
                            disabled={moderatingId === kol.id}
                          >
                            {moderatingId === kol.id
                              ? "Approving…"
                              : "Approve"}
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => handleStatus(kol.id, "pending")}
                            disabled={moderatingId === kol.id}
                          >
                            {moderatingId === kol.id
                              ? "Updating…"
                              : "Unapprove"}
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => startEdit(kol)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => setConfirmDeleteId(kol.id)}
                        >
                          Delete
                        </button>
                      </div>

                      {confirmDeleteId === kol.id && (
                        <div className="mt-4 rounded-2xl border border-danger/35 bg-danger/10 p-4">
                          <p className="text-sm font-semibold text-danger">
                            Delete {kol.nickname}&apos;s profile?
                          </p>
                          <p className="mt-1 text-xs text-text-2">
                            This removes the profile and its password access
                            permanently.
                          </p>
                          <div className="mt-3 flex flex-wrap gap-2">
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => handleDelete(kol.id)}
                              disabled={deleting}
                            >
                              {deleting ? "Deleting…" : "Yes, delete"}
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={() => setConfirmDeleteId(null)}
                              disabled={deleting}
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </main>
  );
}

export function KolsAdmin({
  isAdmin,
  initialItems,
}: {
  isAdmin: boolean;
  initialItems: PublicKol[];
}) {
  return isAdmin ? (
    <AdminDashboard initialItems={initialItems} />
  ) : (
    <AdminLogin />
  );
}
