"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { PublicKol } from "@/lib/types";
import {
  KOL_AVATAR_ACCEPT,
  avatarFileProblem,
} from "@/lib/kol-avatar";
import { KolAvatar } from "./kol-avatar";

function AvatarControl({
  src,
  custom,
  pending = false,
  pickLabel,
  error,
  onPick,
  onRemove,
}: {
  src: string | null;
  custom: boolean;
  pending?: boolean;
  pickLabel: string;
  error?: string | null;
  onPick: () => void;
  onRemove: () => void;
}) {
  return (
    <div>
      <p className="label !text-text-3">Profile picture</p>
      <div className="mt-3 flex flex-wrap items-center gap-4">
        <KolAvatar src={src} size={80} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={onPick}
              disabled={pending}
            >
              {pending ? "Working…" : pickLabel}
            </button>
            {custom && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={onRemove}
                disabled={pending}
              >
                Remove photo
              </button>
            )}
          </div>
          <p className="mt-2 text-xs leading-relaxed text-text-4">
            JPG, PNG, WebP · max 5 MB. No photo uses the default avatar.
          </p>
        </div>
      </div>
      {error && (
        <p className="mt-2 text-xs text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

/** Pilih file saat registrasi; upload dilakukan setelah profil berhasil dibuat. */
export function KolAvatarSelect({
  file,
  onFileChange,
  disabled = false,
}: {
  file: File | null;
  onFileChange: (file: File | null) => void;
  disabled?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const previewUrlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    };
  }, []);

  function replacePreview(next: File | null) {
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    const url = next ? URL.createObjectURL(next) : null;
    previewUrlRef.current = url;
    setPreviewUrl(url);
    onFileChange(next);
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const next = e.target.files?.[0] ?? null;
    e.target.value = "";
    if (!next) return;

    const problem = avatarFileProblem(next);
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    replacePreview(next);
  }

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept={KOL_AVATAR_ACCEPT}
        onChange={handleChange}
        disabled={disabled}
        tabIndex={-1}
        className="sr-only"
      />
      <AvatarControl
        src={previewUrl}
        custom={Boolean(file)}
        pending={disabled}
        pickLabel={file ? "Change photo" : "Upload photo"}
        error={error}
        onPick={() => inputRef.current?.click()}
        onRemove={() => {
          replacePreview(null);
          setError(null);
        }}
      />
    </>
  );
}

/** Upload langsung untuk profil yang sudah ada; butuh session KOL pemilik/admin. */
export function KolAvatarUploader({
  kol,
  onUpdated,
}: {
  kol: PublicKol;
  onUpdated?: (kol: PublicKol) => void;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [localAvatarUrl, setLocalAvatarUrl] = useState<string | null>(
    kol.avatarUrl
  );
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const previewUrlRef = useRef<string | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    };
  }, []);

  function acceptUpdated(updated: PublicKol) {
    setLocalAvatarUrl(updated.avatarUrl);
    if (onUpdated) onUpdated(updated);
    else router.refresh();
  }

  async function uploadFile(file: File) {
    setPending(true);
    setError(null);
    try {
      const body = new FormData();
      body.append("file", file);
      const res = await fetch(`/api/kols/${kol.id}/avatar`, {
        method: "POST",
        body,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Failed to upload photo. Please try again.");
        return;
      }
      acceptUpdated(data.kol as PublicKol);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      const url = previewUrlRef.current;
      if (url) {
        URL.revokeObjectURL(url);
        previewUrlRef.current = null;
        setPreviewUrl(null);
      }
      setPending(false);
    }
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const next = e.target.files?.[0] ?? null;
    e.target.value = "";
    if (!next) return;

    const problem = avatarFileProblem(next);
    if (problem) {
      setError(problem);
      return;
    }
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    const url = URL.createObjectURL(next);
    previewUrlRef.current = url;
    setPreviewUrl(url);
    void uploadFile(next);
  }

  async function handleRemove() {
    setPending(true);
    setError(null);
    try {
      const res = await fetch(`/api/kols/${kol.id}/avatar`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Failed to remove photo. Please try again.");
        return;
      }
      acceptUpdated(data.kol as PublicKol);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept={KOL_AVATAR_ACCEPT}
        onChange={handleChange}
        disabled={pending}
        tabIndex={-1}
        className="sr-only"
      />
      <AvatarControl
        src={previewUrl ?? localAvatarUrl}
        custom={Boolean(previewUrl ?? localAvatarUrl)}
        pending={pending}
        pickLabel={localAvatarUrl ? "Change photo" : "Upload photo"}
        error={error}
        onPick={() => inputRef.current?.click()}
        onRemove={() => void handleRemove()}
      />
    </>
  );
}
