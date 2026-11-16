import type { Metadata } from "next";

import { PortfolioScreen } from "@/components/portfolio/PortfolioScreen";
import { GAME_NAME } from "@/config/constants";
import { t } from "@/lib/i18n";

export const metadata: Metadata = {
  title: `${t("portfolio.title")} · ${GAME_NAME}`,
};

export default function PortfolioPage() {
  return <PortfolioScreen />;
}
