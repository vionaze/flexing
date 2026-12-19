import { permanentRedirect } from "next/navigation";

export default function LegacyKolsRegisterPage() {
  permanentRedirect("/kols/register");
}
