import type { Metadata } from "next";
import { Suspense } from "react";

import { FriendsScreen } from "@/components/social/FriendsScreen";
import { GAME_NAME } from "@/config/constants";
import { t } from "@/lib/i18n";

export const metadata: Metadata = {
  title: `${t("friends.title")} · ${GAME_NAME}`,
};

// A tela lê a URL (?codigo= / ?id=): no Next 16 isso pede um Suspense.
export default function FriendsPage() {
  return (
    <Suspense>
      <FriendsScreen />
    </Suspense>
  );
}
