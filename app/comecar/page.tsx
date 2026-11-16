import type { Metadata } from "next";

import { Onboarding } from "@/components/onboarding/Onboarding";
import { GAME_NAME } from "@/config/constants";
import { t } from "@/lib/i18n";

export const metadata: Metadata = {
  title: `${t("onboarding.title")} · ${GAME_NAME}`,
};

export default function StartPage() {
  return <Onboarding />;
}
