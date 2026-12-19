import { NextResponse } from "next/server";
import {
  createKolsAdminSession,
  isKolsAdminConfigured,
  verifyKolsAdminPassword,
} from "@/lib/kol-auth";
import { verifyAltchaPayload } from "@/lib/altcha";
import { appendLog } from "@/lib/log";
import {
  consumeRateLimit,
  getClientIp,
  tooManyRequests,
} from "@/lib/rate-limit";

export async function POST(request: Request) {
  if (!isKolsAdminConfigured()) {
    return NextResponse.json(
      { error: "Admin KOL belum dikonfigurasi" },
      { status: 503 }
    );
  }

  const rateLimit = await consumeRateLimit(
    "kols-admin-login",
    getClientIp(request),
    10,
    15 * 60
  );
  if (!rateLimit.allowed) {
    return tooManyRequests(
      rateLimit,
      "Terlalu banyak percobaan login. Coba lagi nanti."
    );
  }

  let body: { password?: unknown; captcha?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Body tidak valid" }, { status: 400 });
  }

  const password = typeof body.password === "string" ? body.password : "";
  if (!password) {
    return NextResponse.json({ error: "Password wajib diisi" }, { status: 400 });
  }

  const captcha = await verifyAltchaPayload(body.captcha);
  if (!captcha.ok) {
    return NextResponse.json(
      { error: captcha.error ?? "Human verification failed." },
      { status: 403 }
    );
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
