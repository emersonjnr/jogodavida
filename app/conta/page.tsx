import type { Metadata } from "next";

import { AccountScreen } from "@/components/account/AccountScreen";
import { GAME_NAME } from "@/config/constants";
import { t } from "@/lib/i18n";

export const metadata: Metadata = {
  title: `${t("account.title")} · ${GAME_NAME}`,
};

export default function AccountPage() {
  return <AccountScreen />;
}
