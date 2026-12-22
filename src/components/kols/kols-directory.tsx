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
import { KolAvatar } from "./kol-avatar";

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

function startingPrice(kol: PublicKol): number | null {
  const mins = KOL_RATE_TYPES.map(({ key }) => kol.rates[key]?.min).filter(
    (value): value is number => typeof value === "number"
  );
  return mins.length > 0 ? Math.min(...mins) : null;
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
  const [expandedId, setExpandedId] = useState<string | null>(null);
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

  function switchMode(next: Mode) {
    setMode(next);
    setExpandedId(null);
  }

  function hire(kol: PublicKol) {
    setSelected((prev) =>
      prev[kol.id] ? prev : { ...prev, [kol.id]: defaultSelection(kol) }
    );
    switchMode("agency");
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
      <section className="relative z-10 mx-auto w-full max-w-6xl px-5 pb-4 pt-5 sm:px-6 sm:pb-5 sm:pt-8">
        <Reveal mount>
          <div className="grid gap-2 sm:gap-3 lg:grid-cols-12">
            <div className="bento bento-si flex min-h-[96px] flex-col justify-between p-4 lg:col-span-4">
              <p className="label">Roster · AI</p>
              <h1 className="display mt-2 text-[clamp(2.25rem,4vw,3rem)] uppercase leading-[0.84]">
                AI KOLs
              </h1>
            </div>

            <div className="grid grid-cols-2 gap-2 md:grid-cols-4 md:gap-3 lg:col-span-8">
              <div className="bento bento-si flex min-h-[72px] flex-col justify-between gap-2 p-3">
                <div className="flex items-center justify-between gap-3">
                  <p className="label">KOLs</p>
                  <p className="label">USD</p>
                </div>
                <p className="font-mono text-3xl leading-none">
                  {sorted.length}
                </p>
              </div>

              <Link
                href="/kols/register"
                className="bento bento-web3 bento-hover group flex min-h-[72px] min-w-0 flex-col justify-between gap-2 p-3"
              >
                <p className="label">New KOL</p>
                <div className="flex items-end justify-between gap-2">
                  <span className="display text-lg leading-none">
                    Register
                  </span>
                  <span
                    aria-hidden
                    className="text-text-4 transition-transform duration-200 group-hover:translate-x-1"
                  >
                    →
                  </span>
                </div>
              </Link>

              <Link
                href="/kols/profil"
                className="bento bento-hover group flex min-h-[72px] min-w-0 flex-col justify-between gap-2 p-3"
              >
                <p className="label">Access</p>
                <div className="flex items-end justify-between gap-2">
                  <span className="display text-lg leading-none">
                    My profile
                  </span>
                  <span
                    aria-hidden
                    className="text-text-4 transition-transform duration-200 group-hover:translate-x-1"
                  >
                    →
                  </span>
                </div>
              </Link>

              <div className="bento flex min-h-[72px] flex-col justify-between gap-2 p-3">
                <p className="label">View</p>
                <div className="inline-flex w-full rounded-full border border-border bg-bg-2/70 p-1">
                  <button
                    type="button"
                    aria-pressed={mode === "roster"}
                    onClick={() => switchMode("roster")}
                    className={`flex-1 rounded-full px-2 py-1 font-mono text-[0.62rem] uppercase tracking-[0.12em] transition-colors ${
                      mode === "roster"
                        ? "bg-white text-[#141414]"
                        : "text-text-3 hover:text-text"
                    }`}
                  >
                    Roster
                  </button>
                  <button
                    type="button"
                    aria-pressed={mode === "agency"}
                    onClick={() => switchMode("agency")}
                    className={`flex-1 rounded-full px-2 py-1 font-mono text-[0.62rem] uppercase tracking-[0.12em] transition-colors ${
                      mode === "agency"
                        ? "bg-white text-[#141414]"
                        : "text-text-3 hover:text-text"
                    }`}
                  >
                    Agency
                  </button>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      <section className="relative z-10 mx-auto w-full max-w-6xl px-5 pb-16 sm:px-6">
        {mode === "roster" ? (
          sorted.length === 0 ? (
            <div className="bento flex flex-col items-center gap-5 px-8 py-16 text-center">
              <span className="font-mono text-5xl leading-none text-text-4">
                00
              </span>
              <div>
                <h2 className="display text-2xl">No KOLs yet</h2>
                <p className="mt-2 text-sm text-text-2">
                  Be the first AI creator on the roster.
                </p>
              </div>
              <Link href="/kols/register" className="btn btn-primary btn-sm">
                Register
              </Link>
            </div>
          ) : (
            <div
              className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4"
              style={{ gridAutoFlow: "row dense" }}
            >
              {sorted.map((kol, index) => {
                const isExpanded = expandedId === kol.id;
                const fromPrice = startingPrice(kol);
                const detailsId = `kol-details-${kol.id}`;
                return (
                  <div
                    key={kol.id}
                    className={
                      isExpanded
                        ? "col-span-1 sm:col-span-2 lg:col-span-4"
                        : "col-span-1"
                    }
                  >
                    <article className="bento bento-hover flex h-full flex-col">
                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        aria-controls={isExpanded ? detailsId : undefined}
                        onClick={() =>
                          setExpandedId(isExpanded ? null : kol.id)
                        }
                        className={`flex w-full items-stretch gap-3 p-4 text-left transition-colors hover:bg-white/[0.025] ${
                          isExpanded ? "" : "flex-1"
                        }`}
                      >
                        <KolAvatar
                          src={kol.avatarUrl}
                          size={44}
                          className="self-start"
                        />
                        <span className="flex min-w-0 flex-1 flex-col">
                          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <span className="display block max-w-full truncate text-lg leading-tight">
                              {kol.nickname}
                            </span>
                            <span className="chip chip-si">{kol.category}</span>
                          </span>
                          {!isExpanded && kol.bio && (
                            <span className="mt-1 line-clamp-1 text-xs leading-relaxed text-text-3">
                              {kol.bio}
                            </span>
                          )}
                          <span className="mt-auto flex items-center justify-between gap-2 pt-2">
                            <span className="font-mono text-[0.6rem] uppercase tracking-[0.1em] text-text-4">
                              {fromPrice !== null ? `from $${fromPrice}` : ""}
                            </span>
                            <span className="flex shrink-0 items-center gap-1 font-mono text-[0.6rem] uppercase tracking-[0.12em] text-text-3">
                              {isExpanded ? "Close" : "Details"}
                              <svg
                                aria-hidden
                                width="10"
                                height="10"
                                viewBox="0 0 16 16"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                className={`transition-transform duration-200 ${
                                  isExpanded ? "rotate-180" : ""
                                }`}
                              >
                                <path d="M3.5 6l4.5 4 4.5-4" />
                              </svg>
                            </span>
                          </span>
                        </span>
                        <span className="shrink-0 self-start font-mono text-[0.62rem] text-text-4">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                      </button>

                      {isExpanded && (
                        <div
                          id={detailsId}
                          className="kol-expand-enter border-t border-border/60 px-4 pb-4 pt-4"
                        >
                          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
                            <div className="flex flex-col gap-3">
                              {kol.bio && (
                                <p className="text-sm leading-relaxed text-text-2">
                                  {kol.bio}
                                </p>
                              )}
                              {kol.socials.length > 0 && (
                                <div className="flex flex-wrap gap-x-3 gap-y-1">
                                  {kol.socials.map((social) => (
                                    <a
                                      key={social.url}
                                      href={social.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="text-xs text-text-3 transition-colors hover:text-text"
                                    >
                                      {social.platform}{" "}
                                      <span aria-hidden>↗</span>
                                    </a>
                                  ))}
                                </div>
                              )}
                            </div>
                            <dl className="grid grid-cols-2 content-start gap-x-4 gap-y-2">
                              {KOL_RATE_TYPES.filter(
                                ({ key }) => kol.rates[key]
                              ).map(({ key, short }) => {
                                const rate = kol.rates[key];
                                if (!rate) return null;
                                return (
                                  <div
                                    key={key}
                                    className="border-b border-border/50 pb-1.5"
                                  >
                                    <dt className="label !text-text-4">
                                      {short}
                                    </dt>
                                    <dd className="mt-0.5 font-mono text-xs text-text">
                                      {formatRate(rate)}
                                    </dd>
                                  </div>
                                );
                              })}
                            </dl>
                          </div>

                          <div className="mt-4 border-t border-border/60 pt-4">
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm w-full"
                              onClick={() => hire(kol)}
                            >
                              Hire <span aria-hidden>→</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </article>
                  </div>
                );
              })}
            </div>
          )
        ) : (
          <>
            <div className="mb-3 flex items-center justify-between">
              <p className="label">Hire KOLs</p>
              <span className="label">A–Z</span>
            </div>

            <div className="grid gap-3 sm:gap-4 lg:grid-cols-[1fr_370px] lg:items-start">
              <div className="bento p-4 sm:p-5">
                {sorted.length === 0 ? (
                  <div className="px-4 py-12 text-center">
                    <p className="text-text-2">No KOLs on the roster yet.</p>
                    <Link
                      href="/kols/register"
                      className="btn btn-primary btn-sm mt-4"
                    >
                      Register
                    </Link>
                  </div>
                ) : (
                  <ul className="divide-y divide-border/60">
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
                            <KolAvatar
                              src={kol.avatarUrl}
                              size={30}
                            />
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
                            <div className="mt-3 grid gap-3 rounded-2xl border border-border bg-bg-2/50 p-3 sm:grid-cols-[1fr_150px] sm:pl-[3.25rem]">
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

              <aside className="bento p-5 lg:sticky lg:top-24">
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
                          className="flex items-center justify-between gap-3 rounded-xl border border-border bg-bg-2/50 px-3 py-2 text-xs"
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
                      Contact{" "}
                      <span className="normal-case tracking-normal">
                        (optional)
                      </span>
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
                      Notes / brief{" "}
                      <span className="normal-case tracking-normal">
                        (optional)
                      </span>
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
              </aside>
            </div>
          </>
        )}
      </section>

      <footer className="relative z-10 mx-auto w-full max-w-6xl px-5 pb-12 sm:px-6">
        <div className="flex items-center justify-between border-t border-border/70 pt-7">
          <Link
            href="/"
            className="font-mono text-[0.65rem] uppercase tracking-[0.12em] text-text-4 transition-colors hover:text-text"
          >
            ← Home
          </Link>
          <p className="label">FEYBER</p>
        </div>
      </footer>
    </>
  );
}
