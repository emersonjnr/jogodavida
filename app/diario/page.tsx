import type { Metadata } from "next";

import { JournalScreen } from "@/components/journal/JournalScreen";
import { GAME_NAME } from "@/config/constants";
import { t } from "@/lib/i18n";

export const metadata: Metadata = {
  title: `${t("journal.title")} · ${GAME_NAME}`,
};

export default function JournalPage() {
  return <JournalScreen />;
}
