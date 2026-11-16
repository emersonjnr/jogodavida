import type { Metadata } from "next";
import { Nunito } from "next/font/google";

import { Disclaimer } from "@/components/Disclaimer";
import { DEFAULT_LOCALE, GAME_NAME } from "@/config/constants";
import { t } from "@/lib/i18n";

import "./globals.css";

// Fonte arredondada e amigável, combinando com o estilo cartoon.
const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: GAME_NAME,
  description: t("home.tagline"),
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang={DEFAULT_LOCALE}
      className={`${nunito.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <div className="flex flex-1 flex-col">{children}</div>
        <footer className="border-t border-black/10 px-4 py-3 text-center">
          <Disclaimer className="mx-auto max-w-2xl opacity-80" />
        </footer>
      </body>
    </html>
  );
}
