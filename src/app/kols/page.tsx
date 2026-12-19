import { getLang } from "@/lib/i18n";
import { listPublicKols } from "@/lib/kols";
import { Navbar } from "@/components/navbar";
import { KolsDirectory } from "@/components/kols/kols-directory";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "KOL Roster — FEYBER",
  description:
    "AI creators managed by FEYBER. Browse the roster, register as a KOL, or build an agency hiring brief with formats and offers.",
};

export default async function KolsPage() {
  const [kols, lang] = await Promise.all([listPublicKols(), getLang()]);

  return (
    <main className="aura kols-shell relative min-h-screen overflow-x-hidden">
      <Navbar active="kols" sticky lang={lang} />
      <KolsDirectory kols={kols} />
    </main>
  );
}
