import type { Metadata } from "next";
import { Suspense } from "react";

import { DemoScreen } from "@/components/demo/DemoScreen";
import { GAME_NAME } from "@/config/constants";
import { t } from "@/lib/i18n";

export const metadata: Metadata = {
  title: `${t("demo.page.title")} · ${GAME_NAME}`,
  description: t("home.hero.sub"),
};

// A tela lê a URL (?mes=, ?auto=): no Next 16 isso pede um Suspense.
export default function DemoPage() {
  return (
    <main className="flex flex-1 flex-col">
      <Suspense>
        <DemoScreen />
      </Suspense>
    </main>
  );
}
