import { GAME_NAME } from "@/config/constants";
import { t } from "@/lib/i18n";

export default function HomePage() {
  return (
    <main className="mx-auto flex max-w-2xl flex-col items-center gap-4 px-4 py-16 text-center">
      <h1 className="text-4xl font-extrabold tracking-tight">{GAME_NAME}</h1>
      <p className="text-lg">{t("home.tagline")}</p>
      <p className="text-sm opacity-70">{t("home.comingSoon")}</p>
    </main>
  );
}
