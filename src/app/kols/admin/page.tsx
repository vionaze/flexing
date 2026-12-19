import { isKolsAdmin } from "@/lib/kol-auth";
import { listAllKolsForAdmin } from "@/lib/kols";
import { KolsAdmin } from "@/components/kols/kols-admin";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "KOL Admin — FEYBER",
  robots: { index: false, follow: false },
};

export default async function KolsAdminPage() {
  const isAdmin = await isKolsAdmin();
  const items = isAdmin ? await listAllKolsForAdmin() : [];

  return <KolsAdmin isAdmin={isAdmin} initialItems={items} />;
}
