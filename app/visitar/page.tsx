import type { Metadata } from "next";
import { Suspense } from "react";

import { VisitScreen } from "@/components/social/VisitScreen";
import { GAME_NAME } from "@/config/constants";
import { t } from "@/lib/i18n";

export const metadata: Metadata = {
  title: `${t("visit.pageTitle")} · ${GAME_NAME}`,
};

// A tela lê a URL (?codigo= / ?id=): no Next 16 isso pede um Suspense.
export default function VisitPage() {
  return (
    <main className="flex flex-1 flex-col">
      <Suspense>
        <VisitScreen />
      </Suspense>
    </main>
  );
}
