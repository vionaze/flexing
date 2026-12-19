import { NextResponse } from "next/server";
import { createKolSession } from "@/lib/kol-auth";
import { authenticateKol } from "@/lib/kols";
import { verifyAltchaPayload } from "@/lib/altcha";
import { appendLog } from "@/lib/log";
import {
  consumeRateLimit,
  getClientIp,
  tooManyRequests,
} from "@/lib/rate-limit";

export async function POST(request: Request) {
  const rateLimit = await consumeRateLimit(
    "kol-login",
    getClientIp(request),
    30,
    10 * 60
  );
  if (!rateLimit.allowed) {
    return tooManyRequests(rateLimit);
  }

  let body: { nickname?: unknown; password?: unknown; captcha?: unknown };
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

  const captcha = await verifyAltchaPayload(body.captcha);
  if (!captcha.ok) {
    return NextResponse.json(
      { error: captcha.error ?? "Human verification failed." },
      { status: 403 }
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
