import { NextResponse } from "next/server";
import { altchaChallengeResponse } from "@/lib/altcha";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return await altchaChallengeResponse();
  } catch (error) {
    console.error("Failed to create ALTCHA challenge", error);
    return NextResponse.json(
      { error: "Captcha is unavailable" },
      { status: 503 }
    );
  }
}
