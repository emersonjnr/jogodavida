import type { Metadata } from "next";

import { LoginScreen } from "@/components/account/LoginScreen";
import { GAME_NAME } from "@/config/constants";
import { t } from "@/lib/i18n";

export const metadata: Metadata = {
  title: `${t("login.card.title")} · ${GAME_NAME}`,
};

export default function LoginPage() {
  return <LoginScreen />;
}
