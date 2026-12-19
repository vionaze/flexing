import { NextResponse } from "next/server";
import {
  destroyKolSession,
  getKolSessionId,
  isKolsAdmin,
} from "@/lib/kol-auth";
import {
  deleteKol,
  getApprovedKol,
  getPublicKol,
  NicknameTakenError,
  parseKolFields,
  updateKol,
} from "@/lib/kols";
import { appendLog } from "@/lib/log";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

async function canManage(id: string): Promise<"admin" | "self" | null> {
  if (await isKolsAdmin()) return "admin";
  const sessionId = await getKolSessionId();
  return sessionId === id ? "self" : null;
}

export async function GET(_request: Request, { params }: Params) {
  const { id } = await params;
  const kol = await getApprovedKol(id);
  if (!kol) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json({ kol });
}

export async function PATCH(request: Request, { params }: Params) {
  const { id } = await params;
  const role = await canManage(id);
  if (!role) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const parsed = parseKolFields(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  try {
    const kol = await updateKol(id, parsed.value);
    if (!kol) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    await appendLog({
      action: "kol_update",
      actor: role === "admin" ? "kols-admin" : `kol:${kol.nickname}`,
      summary: `KOL diperbarui: ${kol.nickname}`,
      detail: `id=${kol.id} fields=${Object.keys(parsed.value).join(",")}`,
    });
    return NextResponse.json({ kol });
  } catch (error) {
    if (error instanceof NicknameTakenError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    console.error("Failed to update KOL profile", error);
    return NextResponse.json(
      { error: "Failed to save profile" },
      { status: 500 }
    );
  }
}

export async function DELETE(_request: Request, { params }: Params) {
  const { id } = await params;
  const role = await canManage(id);
  if (!role) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const existing = await getPublicKol(id);
  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const ok = await deleteKol(id);
  if (!ok) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (role === "self") {
    await destroyKolSession();
  }

  await appendLog({
    action: "kol_delete",
    actor: role === "admin" ? "kols-admin" : `kol:${existing.nickname}`,
    summary: `KOL dihapus: ${existing.nickname}`,
    detail: `id=${id}`,
  });

  return NextResponse.json({ ok: true });
}
