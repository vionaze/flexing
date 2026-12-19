import { NextResponse } from "next/server";
import { isKolsAdmin } from "@/lib/kol-auth";
import { getPublicKol, setKolStatus } from "@/lib/kols";
import { appendLog } from "@/lib/log";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params) {
  if (!(await isKolsAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  let body: { status?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const status = body.status;
  if (status !== "pending" && status !== "approved") {
    return NextResponse.json({ error: "Status tidak valid" }, { status: 400 });
  }

  const existing = await getPublicKol(id);
  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const kol = await setKolStatus(id, status);
  if (!kol) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  await appendLog({
    action: status === "approved" ? "kol_approve" : "kol_unapprove",
    actor: "kols-admin",
    summary:
      status === "approved"
        ? `KOL di-approve: ${kol.nickname}`
        : `KOL dikembalikan ke pending: ${kol.nickname}`,
    detail: `id=${kol.id} status=${status}`,
  });

  return NextResponse.json({ kol });
}
