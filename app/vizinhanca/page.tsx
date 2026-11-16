import type { Metadata } from "next";
import { Suspense } from "react";

import { NeighborhoodScreen } from "@/components/social/NeighborhoodScreen";
import { GAME_NAME } from "@/config/constants";
import { t } from "@/lib/i18n";

export const metadata: Metadata = {
  title: `${t("hood.title")} · ${GAME_NAME}`,
};

// A tela lê a URL (?codigo=): no Next 16 isso pede um Suspense.
export default function NeighborhoodPage() {
  return (
    <Suspense>
      <NeighborhoodScreen />
    </Suspense>
  );
}
