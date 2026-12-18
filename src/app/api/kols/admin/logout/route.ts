import { NextResponse } from "next/server";
import { destroyKolsAdminSession, isKolsAdmin } from "@/lib/kol-auth";
import { appendLog } from "@/lib/log";

export async function POST() {
  const wasAdmin = await isKolsAdmin();
  await destroyKolsAdminSession();

  if (wasAdmin) {
    await appendLog({
      action: "kol_admin_logout",
      actor: "kols-admin",
      summary: "Logout admin KOL",
    });
  }

  return NextResponse.json({ ok: true });
}
