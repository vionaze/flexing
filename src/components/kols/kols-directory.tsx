"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Reveal } from "@/components/parallax";
import {
  KOL_RATE_TYPES,
  type KolRateType,
  type PublicKol,
} from "@/lib/types";
import { formatRate } from "@/lib/kol-form";

const HIRE_EMAIL = "me@feyber.asia";
const HIRE_WHATSAPP = "6285128008805";

type Mode = "roster" | "agency";

interface HireSelection {
  type: KolRateType;
  price: string;
}

type RateTypeMeta = (typeof KOL_RATE_TYPES)[number];

function availableRateTypes(kol: PublicKol): readonly RateTypeMeta[] {
  const offered = KOL_RATE_TYPES.filter(({ key }) => kol.rates[key]);
  return offered.length > 0 ? offered : KOL_RATE_TYPES;
}

function defaultSelection(kol: PublicKol): HireSelection {
  return { type: availableRateTypes(kol)[0].key, price: "" };
}

function rateTypeLabel(type: KolRateType): string {
  return KOL_RATE_TYPES.find((item) => item.key === type)?.label ?? type;
}

function initialFor(nickname: string): string {
  return nickname.trim().charAt(0).toUpperCase() || "?";
}

export function KolsDirectory({ kols }: { kols: PublicKol[] }) {
  const sorted = useMemo(
    () =>
      [...kols].sort((a, b) =>
        a.nickname.localeCompare(b.nickname, "en", { sensitivity: "base" })
      ),
    [kols]
  );

  const [mode, setMode] = useState<Mode>("roster");
  const [selected, setSelected] = useState<Record<string, HireSelection>>({});
  const [agencyName, setAgencyName] = useState("");
  const [contact, setContact] = useState("");
  const [notes, setNotes] = useState("");
  const [showValidation, setShowValidation] = useState(false);

  const selectedList = sorted.filter((kol) => selected[kol.id]);

  function toggleSelect(kol: PublicKol) {
    setSelected((prev) => {
      if (prev[kol.id]) {
        const next = { ...prev };
        delete next[kol.id];
        return next;
      }
      return { ...prev, [kol.id]: defaultSelection(kol) };
    });
  }

  function hire(kol: PublicKol) {
    setSelected((prev) =>
      prev[kol.id] ? prev : { ...prev, [kol.id]: defaultSelection(kol) }
    );
    setMode("agency");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function updateSelection(id: string, patch: Partial<HireSelection>) {
    setSelected((prev) =>
      prev[id] ? { ...prev, [id]: { ...prev[id], ...patch } } : prev
    );
  }

  const invalidType = selectedList.some((kol) => {
    const selection = selected[kol.id];
    return !availableRateTypes(kol).some(({ key }) => key === selection.type);
  });
  const invalidOffer = selectedList.some((kol) => {
    const price = Number(selected[kol.id].price);
    return !Number.isFinite(price) || price <= 0;
  });

  let validationError: string | null = null;
  if (selectedList.length === 0) {
    validationError = "Pick at least one KOL above to start a brief.";
  } else if (!agencyName.trim()) {
    validationError = "Add your agency or brand name.";
  } else if (invalidType) {
    validationError =
      "Choose a post type that every selected KOL offers.";
  } else if (invalidOffer) {
    validationError = "Enter an offer price for every selected KOL.";
  }
  const ready = validationError === null;

  function buildMessage(): string {
    const lines = [
      "Hi FEYBER, I'd like to hire KOLs from your roster.",
      "",
      `Agency: ${agencyName.trim() || "—"}`,
    ];
    if (contact.trim()) lines.push(`Contact: ${contact.trim()}`);
    lines.push("", "KOLs:");
    selectedList.forEach((kol, index) => {
      const selection = selected[kol.id];
      const rate = kol.rates[selection.type];
      const offer = Number(selection.price);
      lines.push(
        `${index + 1}. ${kol.nickname} — ${rateTypeLabel(selection.type)} — offer $${offer}` +
          (rate ? ` (listed ${formatRate(rate)})` : "")
      );
    });
    if (notes.trim()) lines.push("", `Notes: ${notes.trim()}`);
    return lines.join("\n");
  }

  const message = ready ? buildMessage() : "";
  const subject = `KOL hiring inquiry${agencyName.trim() ? ` — ${agencyName.trim()}` : ""}`;
  const emailHref = ready
    ? `mailto:${HIRE_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`
    : "#";
  const waHref = ready
    ? `https://wa.me/${HIRE_WHATSAPP}?text=${encodeURIComponent(message)}`
    : "#";

  function guardSend(e: React.MouseEvent<HTMLAnchorElement>) {
    if (!ready) {
      e.preventDefault();
      setShowValidation(true);
    }
  }

  return (
    <>
      {/* ============ HERO ============ */}
      <section className="relative z-10 mx-auto w-full max-w-6xl px-6 pb-9 pt-12 md:pt-16">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <div className="absolute -left-24 top-4 h-64 w-64 rounded-full bg-si/10 blur-3xl" />
          <div className="absolute right-0 top-24 h-56 w-56 rounded-full bg-web3/10 blur-3xl" />
        </div>

        <Reveal mount>
          <div className="relative flex flex-wrap items-end justify-between gap-7">
            <div className="min-w-0">
              <p className="label">Roster · managed by FEYBER</p>
              <h1 className="display mt-4 text-[clamp(2.8rem,7vw,5rem)] uppercase leading-[0.98]">
                The KOL{" "}
                <span className="relative inline-block">
                  <span className="bg-gradient-to-r from-[#c084fc] to-[#fbbf24] bg-clip-text text-transparent">
                    roster
                  </span>
                  <svg
                    aria-hidden
                    className="absolute -bottom-2 left-0 h-2.5 w-full"
                    viewBox="0 0 200 12"
                    fill="none"
                    preserveAspectRatio="none"
                  >
                    <path
                      d="M2 9c32-6 64-6 98-3s72 2 98-3"
                      stroke="#c084fc"
                      strokeWidth="4"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
              </h1>
              <p className="mt-5 max-w-xl text-lg leading-relaxed text-text-2">
                AI creators represented by FEYBER. Browse the roster, or switch
                to the agency view to build a hiring brief with formats and
                offers.
              </p>
            </div>

            <div className="flex flex-col items-start gap-3 sm:items-end">
              <span className="chip chip-si">
                <span className="dot-si" /> {sorted.length} KOL
                {sorted.length === 1 ? "" : "s"}
              </span>
              <span className="label !text-text-4">rates in USD</span>
            </div>
          </div>

          <div className="relative mt-7 flex flex-wrap items-center gap-3">
            <Link href="/kols/daftar" className="btn btn-primary">
              Register as KOL
            </Link>
            <Link href="/kols/profil" className="btn btn-ghost">
              Open my profile
            </Link>
          </div>

          <div className="relative mt-8 flex flex-wrap items-center gap-4">
            <div className="inline-flex rounded-full border border-border bg-bg-2/80 p-1">
              <button
                type="button"
                onClick={() => setMode("roster")}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                  mode === "roster"
                    ? "bg-white text-[#141414]"
                    : "text-text-3 hover:text-text"
                }`}
              >
                KOL roster
              </button>
              <button
                type="button"
                onClick={() => setMode("agency")}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                  mode === "agency"
                    ? "bg-white text-[#141414]"
                    : "text-text-3 hover:text-text"
                }`}
              >
                Agency · hire
              </button>
            </div>
            <span className="text-xs text-text-4">
              {mode === "roster"
                ? "Profiles with their listed formats and rates."
                : "Compact A–Z list, pick KOLs, add format + offer."}
            </span>
          </div>
        </Reveal>
      </section>

      {/* ============ CONTENT ============ */}
      <section className="relative z-10 mx-auto w-full max-w-6xl px-6 pb-16">
        {mode === "roster" ? (
          <>
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="label">The roster</p>
                <h2 className="display mt-2 text-3xl">
                  KOLs under FEYBER
                </h2>
              </div>
              <span className="chip">{sorted.length} profiles</span>
            </div>

            {sorted.length === 0 ? (
              <div className="card-flat flex flex-col items-center gap-4 px-8 py-16 text-center">
                <span className="display text-4xl text-text-4">00</span>
                <div>
                  <h3 className="display text-2xl">No KOLs yet</h3>
                  <p className="mt-1 text-sm text-text-2">
                    Be the first AI creator on the roster.
                  </p>
                </div>
                <Link href="/kols/daftar" className="btn btn-primary btn-sm">
                  Register as KOL
                </Link>
              </div>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {sorted.map((kol, index) => (
                  <article
                    key={kol.id}
                    className="lift flex h-full flex-col gap-4 rounded-[1.25rem] border border-border bg-surface/60 p-5 backdrop-blur-xl"
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-gradient-to-br from-si/30 via-bg-2 to-web3/20 font-semibold text-text">
                        {initialFor(kol.nickname)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="display truncate text-xl leading-tight">
                            {kol.nickname}
                          </h3>
                          <span className="chip chip-si">{kol.category}</span>
                        </div>
                        {kol.socials.length > 0 && (
                          <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1">
                            {kol.socials.map((social) => (
                              <a
                                key={social.url}
                                href={social.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[0.72rem] text-text-3 transition-colors hover:text-text"
                              >
                                {social.platform} <span aria-hidden>↗</span>
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                      <span className="font-mono text-[0.68rem] text-text-4">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                    </div>

                    {kol.bio && (
                      <p className="text-sm leading-relaxed text-text-2">
                        {kol.bio}
                      </p>
                    )}

                    <dl className="grid grid-cols-2 gap-2">
                      {KOL_RATE_TYPES.filter(({ key }) => kol.rates[key]).map(
                        ({ key, short }) => {
                          const rate = kol.rates[key];
                          if (!rate) return null;
                          return (
                            <div
                              key={key}
                              className="rounded-xl border border-border bg-bg-2/60 px-3 py-2"
                            >
                              <dt className="label !text-text-4">{short}</dt>
                              <dd className="mt-0.5 font-mono text-sm text-text">
                                {formatRate(rate)}
                              </dd>
                            </div>
                          );
                        }
                      )}
                    </dl>

                    <div className="mt-auto border-t border-border/70 pt-4">
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => hire(kol)}
                      >
                        Hire {kol.nickname} <span aria-hidden>→</span>
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </>
        ) : (
          <>
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="label">Agency view</p>
                <h2 className="display mt-2 text-3xl">Hire KOLs</h2>
                <p className="mt-2 max-w-xl text-sm text-text-2">
                  Compact A–Z list. Pick KOLs, choose the format and your
                  offer, then send the brief by email or WhatsApp.
                </p>
              </div>
              <span className="chip">Sorted A–Z</span>
            </div>

            <div className="grid gap-5 lg:grid-cols-[1fr_370px] lg:items-start">
              <div className="rounded-[1.25rem] border border-border bg-surface/40 p-4 sm:p-5">
                {sorted.length === 0 ? (
                  <div className="px-4 py-12 text-center">
                    <p className="text-text-2">No KOLs on the roster yet.</p>
                    <Link
                      href="/kols/daftar"
                      className="btn btn-primary btn-sm mt-4"
                    >
                      Register as KOL
                    </Link>
                  </div>
                ) : (
                  <ul className="divide-y divide-border/70">
                    {sorted.map((kol, index) => {
                      const selection = selected[kol.id];
                      return (
                        <li key={kol.id} className="py-3">
                          <label className="flex min-w-0 cursor-pointer items-center gap-3">
                            <input
                              type="checkbox"
                              checked={Boolean(selection)}
                              onChange={() => toggleSelect(kol)}
                              className="h-4 w-4 shrink-0 accent-[var(--aura)]"
                            />
                            <span className="w-6 shrink-0 font-mono text-[0.68rem] text-text-4">
                              {String(index + 1).padStart(2, "0")}
                            </span>
                            <span className="display min-w-0 truncate text-lg">
                              {kol.nickname}
                            </span>
                            <span className="chip chip-si shrink-0">
                              {kol.category}
                            </span>
                            <span className="ml-auto hidden shrink-0 text-xs text-text-4 sm:inline">
                              {kol.rates.post
                                ? `Post ${formatRate(kol.rates.post)}`
                                : `${Object.keys(kol.rates).length} format${
                                    Object.keys(kol.rates).length === 1
                                      ? ""
                                      : "s"
                                  }`}
                            </span>
                          </label>

                          {selection && (
                            <div className="mt-3 grid gap-3 rounded-2xl border border-border bg-bg-2/60 p-3 sm:grid-cols-[1fr_150px] sm:pl-[3.25rem]">
                              <div>
                                <label
                                  htmlFor={`hire-type-${kol.id}`}
                                  className="label mb-1.5 block !text-text-3"
                                >
                                  Post type
                                </label>
                                <select
                                  id={`hire-type-${kol.id}`}
                                  className="field"
                                  value={selection.type}
                                  onChange={(e) =>
                                    updateSelection(kol.id, {
                                      type: e.target.value as KolRateType,
                                    })
                                  }
                                >
                                  {availableRateTypes(kol).map(
                                    ({ key, label }) => (
                                      <option key={key} value={key}>
                                        {label}
                                      </option>
                                    )
                                  )}
                                </select>
                              </div>
                              <div>
                                <label
                                  htmlFor={`hire-offer-${kol.id}`}
                                  className="label mb-1.5 block !text-text-3"
                                >
                                  Your offer (USD)
                                </label>
                                <input
                                  id={`hire-offer-${kol.id}`}
                                  className="field"
                                  type="number"
                                  inputMode="numeric"
                                  min={0}
                                  step={1}
                                  value={selection.price}
                                  onChange={(e) =>
                                    updateSelection(kol.id, {
                                      price: e.target.value,
                                    })
                                  }
                                  placeholder="Offer"
                                />
                              </div>
                              <p className="text-xs text-text-4 sm:col-span-2">
                                {kol.rates[selection.type]
                                  ? `Listed rate for ${rateTypeLabel(selection.type)}: ${formatRate(kol.rates[selection.type]!)}`
                                  : "No listed rate for this format."}
                              </p>
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              <aside className="rounded-[1.25rem] border border-border bg-surface/50 p-5 backdrop-blur-xl lg:sticky lg:top-24">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="display text-2xl">Hiring brief</h3>
                  <span className="chip">{selectedList.length} selected</span>
                </div>

                {selectedList.length > 0 && (
                  <ul className="mt-4 space-y-2">
                    {selectedList.map((kol) => {
                      const selection = selected[kol.id];
                      return (
                        <li
                          key={kol.id}
                          className="flex items-center justify-between gap-3 rounded-xl border border-border bg-bg-2/60 px-3 py-2 text-xs"
                        >
                          <span className="min-w-0 truncate text-text-2">
                            {kol.nickname}
                          </span>
                          <span className="shrink-0 font-mono text-text">
                            {rateTypeLabel(selection.type)} ·{" "}
                            {selection.price.trim()
                              ? `$${selection.price}`
                              : "—"}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                )}

                <div className="mt-4 space-y-4">
                  <div>
                    <label
                      htmlFor="hire-agency"
                      className="label mb-1.5 block !text-text-3"
                    >
                      Agency / brand *
                    </label>
                    <input
                      id="hire-agency"
                      className="field"
                      value={agencyName}
                      onChange={(e) => setAgencyName(e.target.value)}
                      placeholder="Your agency or brand"
                      autoComplete="organization"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="hire-contact"
                      className="label mb-1.5 block !text-text-3"
                    >
                      Contact <span className="normal-case tracking-normal">(optional)</span>
                    </label>
                    <input
                      id="hire-contact"
                      className="field"
                      value={contact}
                      onChange={(e) => setContact(e.target.value)}
                      placeholder="Email or WhatsApp"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="hire-notes"
                      className="label mb-1.5 block !text-text-3"
                    >
                      Notes / brief <span className="normal-case tracking-normal">(optional)</span>
                    </label>
                    <textarea
                      id="hire-notes"
                      className="field min-h-[92px] resize-y"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Campaign, deadline, deliverables…"
                      rows={3}
                    />
                  </div>
                </div>

                {showValidation && !ready && validationError && (
                  <p className="mt-4 rounded-xl border border-danger/35 bg-danger/10 px-3.5 py-2.5 text-xs text-danger">
                    {validationError}
                  </p>
                )}

                <div className="mt-5 grid gap-2.5">
                  <a
                    href={emailHref}
                    className={`btn btn-primary ${ready ? "" : "opacity-45"}`}
                    aria-disabled={!ready}
                    tabIndex={ready ? 0 : -1}
                    onClick={guardSend}
                  >
                    Send via email
                  </a>
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`btn btn-ghost ${ready ? "" : "opacity-45"}`}
                    aria-disabled={!ready}
                    tabIndex={ready ? 0 : -1}
                    onClick={guardSend}
                  >
                    Send via WhatsApp
                  </a>
                </div>
                <p className="mt-3 text-[0.7rem] leading-relaxed text-text-4">
                  Email opens your mail app with the brief pre-filled, addressed
                  to {HIRE_EMAIL}. WhatsApp opens a chat with +62 851-2800-8805.
                </p>
              </aside>
            </div>
          </>
        )}
      </section>

      <footer className="relative z-10 mx-auto w-full max-w-6xl px-6 pb-12">
        <div className="flex items-center justify-between border-t border-border/70 pt-8">
          <Link
            href="/"
            className="text-sm text-text-4 transition-colors hover:text-text"
          >
            ← Home
          </Link>
          <p className="label">FEYBER</p>
        </div>
      </footer>
    </>
  );
}
