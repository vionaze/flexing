import { getLang } from "@/lib/i18n";
import { getKolSessionId } from "@/lib/kol-auth";
import { getPublicKol } from "@/lib/kols";
import { Navbar } from "@/components/navbar";
import { KolsProfileClient } from "@/components/kols/kols-profile-client";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "My KOL profile — FEYBER",
  robots: { index: false, follow: false },
};

export default async function KolsProfilePage() {
  const [sessionId, lang] = await Promise.all([getKolSessionId(), getLang()]);
  const kol = sessionId ? await getPublicKol(sessionId) : null;

  return (
    <main className="aura kols-shell relative min-h-screen overflow-x-hidden">
      <Navbar active="kols" sticky lang={lang} />
      <KolsProfileClient kol={kol} />
    </main>
  );
}
