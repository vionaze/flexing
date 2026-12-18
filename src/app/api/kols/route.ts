import { NextResponse } from "next/server";
import { createKolSession } from "@/lib/kol-auth";
import {
  createKol,
  listPublicKols,
  NicknameTakenError,
  parseKolFields,
  passwordProblem,
} from "@/lib/kols";
import { appendLog } from "@/lib/log";

export const dynamic = "force-dynamic";

export async function GET() {
  const kols = await listPublicKols();
  return NextResponse.json({ kols });
}

export async function POST(request: Request) {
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

  const password = (body as { password?: unknown }).password;
  const passwordError = passwordProblem(password);
  if (passwordError) {
    return NextResponse.json({ error: passwordError }, { status: 400 });
  }

  try {
    const kol = await createKol(parsed.value, password as string);
    await createKolSession(kol.id);
    await appendLog({
      action: "kol_register",
      actor: `kol:${kol.nickname}`,
      summary: `KOL mendaftar: ${kol.nickname}`,
      detail: `id=${kol.id} category=${kol.category}`,
    });
    return NextResponse.json({ kol }, { status: 201 });
  } catch (error) {
    if (error instanceof NicknameTakenError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    console.error("Failed to create KOL profile", error);
    return NextResponse.json(
      { error: "Failed to save profile" },
      { status: 500 }
    );
  }
}
