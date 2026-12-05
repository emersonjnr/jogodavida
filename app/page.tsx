import Image from "next/image";
import Link from "next/link";

import { MapList } from "@/components/demo/MapLegend";
import { OwlIcon } from "@/components/game/Mentor";
import { GAME_NAME } from "@/config/constants";
import { t } from "@/lib/i18n";
import type { MessageKey } from "@/locales/pt-BR";

// Página inicial: explica a ideia em poucos segundos e leva para a cidade de
// exemplo (sem cadastro) ou para criar a própria cidade.

/** Prints da cidade de exemplo (gerados da /demo, em public/landing). */
const HERO_SHOT = { src: "/landing/city.jpg", alt: "home.shot.city" } as const;
const SHOTS = [
  { src: "/landing/diversify.jpg", alt: "home.shot.diversify" },
  { src: "/landing/storm.jpg", alt: "home.shot.storm" },
  { src: "/landing/harvest.jpg", alt: "home.shot.mentor" },
] as const satisfies readonly { src: string; alt: MessageKey }[];

const SHOT_W = 780;
const SHOT_H = 1521;

const STEPS = [1, 2, 3] as const;

const COINS = [
  { left: "-12%", delay: "0s" },
  { left: "96%", delay: "-1.3s" },
  { left: "-4%", delay: "-2.6s" },
  { left: "88%", delay: "-3.9s" },
] as const;

function PhoneShot({
  src,
  alt,
  priority = false,
  className = "",
}: {
  src: string;
  alt: string;
  priority?: boolean;
  className?: string;
}) {
  return (
    <div
      className={`overflow-hidden rounded-[2rem] border-[6px] border-gray-900 bg-gray-900 shadow-2xl ${className}`}
    >
      <Image
        src={src}
        alt={alt}
        width={SHOT_W}
        height={SHOT_H}
        priority={priority}
        sizes="(min-width: 768px) 300px, 70vw"
        className="h-auto w-full"
      />
    </div>
  );
}

const PRIMARY =
  "rounded-2xl bg-emerald-600 px-6 py-3 text-center text-lg font-extrabold text-white shadow-lg hover:bg-emerald-700 active:translate-y-px";
const SECONDARY =
  "rounded-2xl bg-white px-6 py-3 text-center text-lg font-extrabold text-emerald-700 shadow hover:bg-emerald-50 active:translate-y-px";

export default function HomePage() {
  return (
    <main className="flex flex-col">
      <section className="relative overflow-hidden bg-gradient-to-b from-sky-300 via-sky-100 to-[var(--background)]">
        {/* Céu animado: nuvens passando e sol pulsando (só decoração) */}
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="home-sun absolute top-4 right-[6%] size-14 rounded-full bg-amber-300/80 opacity-70 blur-[1px] sm:top-8 sm:right-[8%] sm:size-24 sm:opacity-100" />
          <div className="home-cloud absolute top-10 h-10 w-36 rounded-full bg-white/80" />
          <div
            className="home-cloud absolute top-28 h-8 w-24 rounded-full bg-white/70"
            style={{ animationDuration: "55s", animationDelay: "-20s" }}
          />
          <div
            className="home-cloud absolute top-48 h-12 w-44 rounded-full bg-white/60"
            style={{ animationDuration: "70s", animationDelay: "-45s" }}
          />
        </div>
        <div className="relative mx-auto grid max-w-5xl items-center gap-10 px-4 pt-10 pb-14 md:grid-cols-[1fr_300px] md:pt-16">
          <div className="home-rise flex flex-col gap-5">
            <span className="flex items-center gap-2 text-lg font-extrabold text-emerald-800">
              <OwlIcon size={40} />
              {GAME_NAME}
            </span>
            <h1 className="text-4xl leading-tight font-black tracking-tight text-gray-900 sm:text-5xl">
              {t("home.hero.title")}
            </h1>
            <p className="text-lg text-gray-700">{t("home.hero.sub")}</p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link href="/demo" className={PRIMARY} data-testid="home-demo">
                {t("home.cta.demo")}
              </Link>
              <Link href="/comecar" className={SECONDARY}>
                {t("home.cta.start")}
              </Link>
            </div>
            <p className="text-sm text-gray-600">
              {t("home.cta.demoHint")}{" "}
              <Link
                href="/entrar"
                className="font-bold text-emerald-700 underline"
              >
                {t("home.openCity")}
              </Link>
            </p>
          </div>
          <div className="relative mx-auto w-[70vw] max-w-[300px]">
            <div className="home-float">
              <PhoneShot
                src={HERO_SHOT.src}
                alt={t(HERO_SHOT.alt)}
                priority
                className="w-full rotate-2"
              />
            </div>
            {/* Moedinhas subindo ao lado do celular */}
            <div aria-hidden className="pointer-events-none absolute inset-0">
              {COINS.map((c) => (
                <span
                  key={c.left}
                  className="home-coin absolute bottom-10 text-3xl"
                  style={{ left: c.left, animationDelay: c.delay }}
                >
                  🪙
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-5xl px-4 py-12">
        <h2 className="text-center text-3xl font-black text-gray-900">
          {t("home.steps.title")}
        </h2>
        <ol className="mt-8 grid gap-4 md:grid-cols-3">
          {STEPS.map((n) => (
            <li
              key={n}
              className="rounded-3xl border-2 border-amber-100 bg-white p-5 shadow-sm"
            >
              <span className="flex size-10 items-center justify-center rounded-full bg-amber-400 text-lg font-black text-amber-950">
                {n}
              </span>
              <h3 className="mt-3 text-lg font-extrabold text-gray-900">
                {t(`home.step${n}.title`)}
              </h3>
              <p className="mt-1 text-gray-700">{t(`home.step${n}.body`)}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="bg-emerald-50 py-12">
        <div className="mx-auto grid max-w-5xl gap-8 px-4 md:grid-cols-3">
          {SHOTS.map((shot) => (
            <figure key={shot.src} className="flex flex-col items-center gap-3">
              <PhoneShot
                src={shot.src}
                alt={t(shot.alt)}
                className="w-[70vw] max-w-[260px]"
              />
              <figcaption className="max-w-[260px] text-center font-bold text-gray-800">
                {t(shot.alt)}
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className="mx-auto grid w-full max-w-5xl gap-6 px-4 py-12 md:grid-cols-2">
        <div className="rounded-3xl border-2 border-sky-100 bg-white p-5 shadow-sm">
          <h2 className="text-2xl font-black text-gray-900">
            {t("home.map.title")}
          </h2>
          <MapList className="mt-4" />
        </div>
        <div className="rounded-3xl border-2 border-red-100 bg-white p-5 shadow-sm">
          <h2 className="text-2xl font-black text-gray-900">
            {t("home.rules.title")}
          </h2>
          <ul className="mt-4 flex flex-col gap-3">
            {(["home.rules.1", "home.rules.2", "home.rules.3"] as const).map(
              (key) => (
                <li key={key} className="flex gap-2 text-gray-800">
                  <span
                    aria-hidden
                    className="flex size-6 shrink-0 items-center justify-center rounded-full bg-red-100 text-sm font-black text-red-700"
                  >
                    ✕
                  </span>
                  {t(key)}
                </li>
              ),
            )}
          </ul>
        </div>
      </section>

      <section className="mx-auto flex w-full max-w-5xl flex-col items-center gap-4 px-4 pb-16 text-center">
        <h2 className="text-3xl font-black text-gray-900">
          {t("home.final.title")}
        </h2>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link href="/demo" className={PRIMARY}>
            {t("home.cta.demo")}
          </Link>
          <Link href="/comecar" className={SECONDARY}>
            {t("home.cta.start")}
          </Link>
        </div>
      </section>
    </main>
  );
}
