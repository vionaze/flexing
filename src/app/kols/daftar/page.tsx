import { getLang } from "@/lib/i18n";
import { Navbar } from "@/components/navbar";
import { KolsRegisterForm } from "@/components/kols/kols-register-form";

export const metadata = {
  title: "Register as KOL — FEYBER",
  description:
    "Join the FEYBER KOL roster. List your socials, formats, and rates for agencies to hire you.",
};

export default async function KolsRegisterPage() {
  const lang = await getLang();

  return (
    <main className="aura kols-shell relative min-h-screen overflow-x-hidden">
      <Navbar active="kols" sticky lang={lang} />
      <KolsRegisterForm />
    </main>
  );
}
