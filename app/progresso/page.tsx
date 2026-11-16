import type { Metadata } from "next";

import { ProgressScreen } from "@/components/progress/ProgressScreen";
import { GAME_NAME } from "@/config/constants";
import { t } from "@/lib/i18n";

export const metadata: Metadata = {
  title: `${t("progress.title")} · ${GAME_NAME}`,
};

export default function ProgressPage() {
  return <ProgressScreen />;
}
