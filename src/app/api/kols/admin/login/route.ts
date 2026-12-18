import { NextResponse } from "next/server";
import {
  createKolsAdminSession,
  isKolsAdminConfigured,
  verifyKolsAdminPassword,
} from "@/lib/kol-auth";
import { appendLog } from "@/lib/log";

export async function POST(request: Request) {
  if (!isKolsAdminConfigured()) {
    return NextResponse.json(
      { error: "Admin KOL belum dikonfigurasi" },
      { status: 503 }
    );
  }

  let body: { password?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Body tidak valid" }, { status: 400 });
  }

  const password = typeof body.password === "string" ? body.password : "";
  if (!password) {
    return NextResponse.json({ error: "Password wajib diisi" }, { status: 400 });
  }

  const ok = await verifyKolsAdminPassword(password);
  if (!ok) {
    await appendLog({
      action: "kol_admin_login_failed",
      actor: "unknown",
      summary: "Percobaan login admin KOL gagal",
    });
    return NextResponse.json({ error: "Password salah" }, { status: 401 });
  }

  await createKolsAdminSession();
  await appendLog({
    action: "kol_admin_login",
    actor: "kols-admin",
    summary: "Login admin KOL berhasil",
  });

  return NextResponse.json({ ok: true });
}
