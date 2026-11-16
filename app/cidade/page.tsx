import type { Metadata } from "next";

import { CityScreen } from "@/components/city/CityScreen";
import { GAME_NAME } from "@/config/constants";
import { t } from "@/lib/i18n";

export const metadata: Metadata = {
  title: `${t("city.title")} · ${GAME_NAME}`,
};

export default function CityPage() {
  return (
    <main className="flex flex-1 flex-col">
      <CityScreen />
    </main>
  );
}
