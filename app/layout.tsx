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

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL;

// A imagem de compartilhamento (LinkedIn, WhatsApp...) vem de app/opengraph-image.jpg.
// Na Vercel o endereço é descoberto sozinho; em outro lugar, use NEXT_PUBLIC_SITE_URL.
export const metadata: Metadata = {
  ...(SITE_URL ? { metadataBase: new URL(SITE_URL) } : {}),
  title: GAME_NAME,
  description: t("home.hero.sub"),
  openGraph: {
    title: `${GAME_NAME}: ${t("home.hero.title")}`,
    description: t("home.hero.sub"),
    locale: "pt_BR",
    type: "website",
    siteName: GAME_NAME,
  },
  twitter: { card: "summary_large_image" },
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
