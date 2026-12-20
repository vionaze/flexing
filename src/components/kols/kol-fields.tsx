"use client";

import {
  KOL_AVATARS,
  KOL_CATEGORIES,
  KOL_PLATFORMS,
  KOL_RATE_TYPES,
  type KolRateType,
  type KolSocial,
} from "@/lib/types";
import { formatRateForm, type KolFormState } from "@/lib/kol-form";
import { KolAvatar } from "./kol-avatar";

const MAX_SOCIALS = 6;

export function KolFields({
  value,
  onChange,
  disabled = false,
  idPrefix = "kol",
}: {
  value: KolFormState;
  onChange: (next: KolFormState) => void;
  disabled?: boolean;
  /** Prefix id input supaya label unik kalau ada lebih dari satu form di halaman. */
  idPrefix?: string;
}) {
  function updateSocial(index: number, patch: Partial<KolSocial>) {
    onChange({
      ...value,
      socials: value.socials.map((social, i) =>
        i === index ? { ...social, ...patch } : social
      ),
    });
  }

  function addSocial() {
    if (value.socials.length >= MAX_SOCIALS) return;
    onChange({
      ...value,
      socials: [
        ...value.socials,
        { platform: KOL_PLATFORMS[0], url: "" },
      ],
    });
  }

  function removeSocial(index: number) {
    onChange({
      ...value,
      socials: value.socials.filter((_, i) => i !== index),
    });
  }

  function updateRate(
    key: KolRateType,
    bound: "min" | "max",
    next: string
  ) {
    onChange({
      ...value,
      rates: {
        ...value.rates,
        [key]: { ...value.rates[key], [bound]: next },
      },
    });
  }

  return (
    <fieldset disabled={disabled} className="space-y-8">
      {/* Profile */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <div className="flex items-center justify-between gap-3">
            <p
              id={`${idPrefix}-avatar-label`}
              className="label !text-text-3"
            >
              Profile picture
            </p>
            <span className="chip">Aura Genesis</span>
          </div>
          <div
            role="radiogroup"
            aria-labelledby={`${idPrefix}-avatar-label`}
            className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-8"
          >
            {KOL_AVATARS.map((avatar) => {
              const selected = value.avatar === avatar.key;
              return (
                <label
                  key={avatar.key}
                  className={`flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl border px-2 py-2 transition-colors focus-within:border-white/60 ${
                    selected
                      ? "border-white/50 bg-white/[0.05]"
                      : "border-transparent hover:border-border"
                  } ${disabled ? "cursor-not-allowed opacity-50" : ""}`}
                >
                  <input
                    type="radio"
                    name={`${idPrefix}-avatar`}
                    value={avatar.key}
                    checked={selected}
                    onChange={() =>
                      onChange({ ...value, avatar: avatar.key })
                    }
                    disabled={disabled}
                    className="sr-only"
                  />
                  <KolAvatar
                    avatar={avatar.key}
                    size={48}
                  />
                  <span
                    className={`font-mono text-[0.55rem] uppercase tracking-[0.12em] ${
                      selected ? "text-text" : "text-text-4"
                    }`}
                  >
                    {avatar.label}
                  </span>
                </label>
              );
            })}
          </div>
        </div>
        <div>
          <label
            htmlFor={`${idPrefix}-nickname`}
            className="label mb-2 block !text-text-3"
          >
            Nickname / username
          </label>
          <input
            id={`${idPrefix}-nickname`}
            className="field"
            value={value.nickname}
            onChange={(e) =>
              onChange({ ...value, nickname: e.target.value })
            }
            placeholder="e.g. aiko"
            maxLength={50}
            autoComplete="off"
            aria-describedby={`${idPrefix}-nickname-hint`}
            required
          />
          <p
            id={`${idPrefix}-nickname-hint`}
            className="mt-1.5 text-xs leading-relaxed text-text-4"
          >
            Also your login username. Keep it with your password — you&apos;ll
            need both to open this profile.
          </p>
        </div>
        <div>
          <label
            htmlFor={`${idPrefix}-category`}
            className="label mb-2 block !text-text-3"
          >
            Category
          </label>
          <select
            id={`${idPrefix}-category`}
            className="field"
            value={value.category}
            onChange={(e) =>
              onChange({ ...value, category: e.target.value })
            }
          >
            {KOL_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label
            htmlFor={`${idPrefix}-bio`}
            className="label mb-2 block !text-text-3"
          >
            Short bio <span className="normal-case tracking-normal">(optional)</span>
          </label>
          <textarea
            id={`${idPrefix}-bio`}
            className="field min-h-[92px] resize-y"
            value={value.bio}
            onChange={(e) => onChange({ ...value, bio: e.target.value })}
            placeholder="One or two lines about your work and specialities."
            maxLength={280}
            rows={3}
          />
        </div>
      </div>

      {/* Socials */}
      <div>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="label !text-text-3">Social media</h2>
            <p className="mt-1 text-xs text-text-4">
              Profile links (at least one).
            </p>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={addSocial}
            disabled={value.socials.length >= MAX_SOCIALS}
          >
            + Add social
          </button>
        </div>

        <div className="mt-3 space-y-2.5">
          {value.socials.map((social, index) => (
            <div
              key={index}
              className="grid gap-2 sm:grid-cols-[11rem_minmax(0,1fr)_auto]"
            >
              <select
                aria-label={`Social platform ${index + 1}`}
                className="field"
                value={social.platform}
                onChange={(e) =>
                  updateSocial(index, { platform: e.target.value })
                }
              >
                {KOL_PLATFORMS.map((platform) => (
                  <option key={platform} value={platform}>
                    {platform}
                  </option>
                ))}
              </select>
              <input
                aria-label={`${social.platform} URL ${index + 1}`}
                className="field"
                type="url"
                value={social.url}
                onChange={(e) => updateSocial(index, { url: e.target.value })}
                placeholder="https://x.com/yourhandle"
                autoComplete="off"
              />
              {value.socials.length > 1 && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => removeSocial(index)}
                  aria-label={`Remove social ${index + 1}`}
                >
                  Remove
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Rates */}
      <div>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="label !text-text-3">Rates (USD)</h2>
            <p className="mt-1 text-xs text-text-4">
              Range per format. Leave empty if not offered.
            </p>
          </div>
        </div>

        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {KOL_RATE_TYPES.map(({ key, label }) => {
            const rate = value.rates[key];
            const preview = formatRateForm(rate);
            return (
              <div
                key={key}
                className="rounded-2xl border border-border bg-bg-2/60 p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="label !text-text-3">{label}</span>
                  <span className="font-mono text-[0.7rem] text-text-3">
                    {preview ?? "—"}
                  </span>
                </div>
                <div className="mt-2.5 grid grid-cols-2 gap-2">
                  <input
                    aria-label={`${label} minimum price`}
                    className="field"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    step={1}
                    value={rate.min}
                    onChange={(e) =>
                      updateRate(key, "min", e.target.value)
                    }
                    placeholder="Min 50"
                  />
                  <input
                    aria-label={`${label} maximum price`}
                    className="field"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    step={1}
                    value={rate.max}
                    onChange={(e) =>
                      updateRate(key, "max", e.target.value)
                    }
                    placeholder="Max 100"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </fieldset>
  );
}
