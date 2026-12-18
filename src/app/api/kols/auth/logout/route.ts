import { NextResponse } from "next/server";
import { destroyKolSession, getKolSessionId } from "@/lib/kol-auth";
import { getPublicKol } from "@/lib/kols";
import { appendLog } from "@/lib/log";

export async function POST() {
  const sessionId = await getKolSessionId();
  await destroyKolSession();

  if (sessionId) {
    const kol = await getPublicKol(sessionId);
    if (kol) {
      await appendLog({
        action: "kol_logout",
        actor: `kol:${kol.nickname}`,
        summary: "Logout profil KOL",
        detail: `id=${kol.id}`,
      });
    }
  }

  return NextResponse.json({ ok: true });
}
