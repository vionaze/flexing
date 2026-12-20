import { NextResponse } from "next/server";
import sharp from "sharp";
import { canManageKol } from "@/lib/kol-auth";
import {
  getKolAvatar,
  removeKolAvatar,
  saveKolAvatar,
} from "@/lib/kols";
import {
  KOL_AVATAR_MAX_BYTES,
  KOL_AVATAR_MAX_INPUT_PIXELS,
  KOL_AVATAR_SIZE,
} from "@/lib/kol-avatar";
import {
  consumeRateLimit,
  getClientIp,
  tooManyRequests,
} from "@/lib/rate-limit";
import { appendLog } from "@/lib/log";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

const ALLOWED_FORMATS = new Set(["jpeg", "png", "webp"]);

export async function GET(_request: Request, { params }: Params) {
  const { id } = await params;
  const avatar = await getKolAvatar(id);
  if (!avatar) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return new NextResponse(new Uint8Array(avatar.data), {
    status: 200,
    headers: {
      "Content-Type": avatar.mimeType,
      "Cache-Control": "public, max-age=86400, immutable",
    },
  });
}

export async function POST(request: Request, { params }: Params) {
  const { id } = await params;
  const role = await canManageKol(id);
  if (!role) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rateLimit = await consumeRateLimit(
    "kol-avatar-upload",
    getClientIp(request),
    20,
    60 * 60
  );
  if (!rateLimit.allowed) {
    return tooManyRequests(
      rateLimit,
      "Too many photo uploads. Please try again later."
    );
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid upload." }, { status: 400 });
  }

  const file = form.get("file");
  if (!file || typeof file === "string") {
    return NextResponse.json({ error: "Choose a photo first." }, { status: 400 });
  }
  if (file.size === 0) {
    return NextResponse.json({ error: "That photo file is empty." }, { status: 400 });
  }
  if (file.size > KOL_AVATAR_MAX_BYTES) {
    return NextResponse.json(
      { error: "Photo is too large. Maximum 5 MB." },
      { status: 413 }
    );
  }

  let output: Buffer;
  try {
    const input = Buffer.from(await file.arrayBuffer());
    const pipeline = sharp(input, {
      limitInputPixels: KOL_AVATAR_MAX_INPUT_PIXELS,
      animated: false,
    });
    const metadata = await pipeline.metadata();
    if (!metadata.format || !ALLOWED_FORMATS.has(metadata.format)) {
      return NextResponse.json(
        { error: "Use a JPG, PNG, or WebP image." },
        { status: 400 }
      );
    }

    output = await pipeline
      .rotate()
      .resize(KOL_AVATAR_SIZE, KOL_AVATAR_SIZE, { fit: "cover" })
      .webp({ quality: 86 })
      .toBuffer();
  } catch (error) {
    console.error("Invalid KOL avatar upload", error);
    return NextResponse.json(
      { error: "Use a JPG, PNG, or WebP image." },
      { status: 400 }
    );
  }

  try {
    const kol = await saveKolAvatar(id, "image/webp", output);
    if (!kol) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    await appendLog({
      action: "kol_update",
      actor: role === "admin" ? "kols-admin" : `kol:${kol.nickname}`,
      summary: `Foto profil KOL diperbarui: ${kol.nickname}`,
      detail: `id=${kol.id} fields=avatar`,
    });
    return NextResponse.json({ kol });
  } catch (error) {
    console.error("Failed to save KOL avatar", error);
    return NextResponse.json({ error: "Failed to save photo." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: Params) {
  const { id } = await params;
  const role = await canManageKol(id);
  if (!role) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const kol = await removeKolAvatar(id);
    if (!kol) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    await appendLog({
      action: "kol_update",
      actor: role === "admin" ? "kols-admin" : `kol:${kol.nickname}`,
      summary: `Foto profil KOL dihapus: ${kol.nickname}`,
      detail: `id=${kol.id} fields=avatar`,
    });
    return NextResponse.json({ kol });
  } catch (error) {
    console.error("Failed to remove KOL avatar", error);
    return NextResponse.json({ error: "Failed to remove photo." }, { status: 500 });
  }
}
