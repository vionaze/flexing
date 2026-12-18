import { NextResponse } from "next/server";
import { createKolSession } from "@/lib/kol-auth";
import { authenticateKol } from "@/lib/kols";
import { appendLog } from "@/lib/log";

export async function POST(request: Request) {
  let body: { nickname?: unknown; password?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const nickname = typeof body.nickname === "string" ? body.nickname.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!nickname || !password) {
    return NextResponse.json(
      { error: "Nickname and password are required" },
      { status: 400 }
    );
  }

  const kol = await authenticateKol(nickname, password);
  if (!kol) {
    await appendLog({
      action: "kol_login_failed",
      actor: "unknown",
      summary: "Login profil KOL gagal",
    });
    return NextResponse.json(
      { error: "Incorrect nickname or password" },
      { status: 401 }
    );
  }

  await createKolSession(kol.id);
  await appendLog({
    action: "kol_login",
    actor: `kol:${kol.nickname}`,
    summary: "Login profil KOL berhasil",
    detail: `id=${kol.id}`,
  });

  return NextResponse.json({ ok: true, kol });
}
