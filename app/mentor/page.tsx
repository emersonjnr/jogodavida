import type { Metadata } from "next";
import { Suspense } from "react";

import { MentorScreen } from "@/components/mentor/MentorScreen";
import { GAME_NAME } from "@/config/constants";
import { t } from "@/lib/i18n";

export const metadata: Metadata = {
  title: `${t("mentor.page.title")} · ${GAME_NAME}`,
};

// A tela lê a URL (?aula=): no Next 16 isso pede um Suspense.
export default function MentorPage() {
  return (
    <main className="flex flex-1 flex-col">
      <Suspense>
        <MentorScreen />
      </Suspense>
    </main>
  );
}
