"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { CITY_SIZE, footprintOf } from "@/config/buildings";
import { DIVERSIFICATION_BONUSES } from "@/config/progression";
import { bonusExtras } from "@/lib/scoring/bonus";

import { getCareer } from "@/config/careers";
import { t } from "@/lib/i18n";
import { localToday } from "@/lib/scoring/session";
import type { PublicProfile, SocialRepository } from "@/lib/social/repository";

import { AvatarView } from "../game/AvatarView";
import { useGameSession } from "../game/useGameSession";
import { ACHIEVEMENT_ICONS, achievementName } from "../progress/texts";
import { ReadOnlyCity } from "./ReadOnlyCity";

// Visita à cidade de um amigo: só para olhar e curtir. Mostra o que está na
// vitrine pública (nível, setores, conquistas, cidade), nunca valores em R$.

export function VisitScreen() {
  const { session } = useGameSession();
  const params = useSearchParams();
  const id = params.get("id") ?? "";
  if (session.status === "loading") {
    return (
      <div className="flex flex-1 items-center justify-center p-8">
        {t("city.loading")}
      </div>
    );
  }
  if (!session.social) {
    return <Message text={t("friends.offline")} />;
  }
  return <Visit key={id} social={session.social} friendId={id} />;
}

function Message({ text }: { text: string }) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
      <p data-testid="visit-message">{text}</p>
      <Link href="/amigos" className="font-bold text-emerald-700 underline">
        {t("visit.back")}
      </Link>
    </div>
  );
}

function Visit({
  social,
  friendId,
}: {
  social: SocialRepository;
  friendId: string;
}) {
  const [profile, setProfile] = useState<PublicProfile | null | undefined>(
    undefined,
  );
  const [liked, setLiked] = useState(false);
  const [liking, setLiking] = useState(false);
  // Bônus de diversificação (praça, parque, estátua) vêm do número de setores.
  const bonuses = useMemo(() => {
    if (!profile) return [];
    const earned = DIVERSIFICATION_BONUSES.filter(
      (b) => profile.sectors.length >= b.sectors,
    ).map((b) => b.slug);
    return bonusExtras(
      earned,
      { size: CITY_SIZE, buildings: profile.city },
      [],
      footprintOf,
    );
  }, [profile]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      social.showcase(friendId),
      social.likedToday(friendId, localToday()),
    ])
      .then(([p, l]) => {
        if (cancelled) return;
        setProfile(p);
        setLiked(l);
      })
      .catch((e: unknown) => {
        console.error("visit:", e);
        if (!cancelled) setProfile(null);
      });
    return () => {
      cancelled = true;
    };
  }, [social, friendId]);

  if (profile === undefined) {
    return (
      <div className="flex flex-1 items-center justify-center p-8">
        {t("city.loading")}
      </div>
    );
  }
  if (profile === null) return <Message text={t("visit.notFound")} />;

  const career = getCareer(profile.mainCareer);
  return (
    <div className="relative min-h-[70vh] flex-1 overflow-hidden bg-sky-400">
      <ReadOnlyCity buildings={profile.city} extras={bonuses} />
      <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-3">
        <div className="flex flex-col items-start gap-2">
          <Link
            href="/amigos"
            className="pointer-events-auto rounded-full border-2 border-white bg-white/90 px-3 py-1.5 text-xs font-extrabold shadow-lg"
          >
            ← {t("visit.back")}
          </Link>
          <div
            className="pointer-events-auto flex max-w-full items-center gap-3 rounded-2xl border-2 border-white/70 bg-white/95 p-2 pr-4 shadow-lg"
            data-testid="visit-header"
          >
            <span className="rounded-full bg-sky-100">
              <AvatarView avatar={profile.avatar} size={48} />
            </span>
            <span className="flex min-w-0 flex-col">
              <span className="truncate font-extrabold">
                {t("visit.title", { name: profile.username })}
              </span>
              <span className="text-xs text-gray-600">
                {t("friends.summary", {
                  level: profile.level,
                  career: career ? t(career.nameKey) : "—",
                  sectors: profile.sectors.length,
                })}
              </span>
              {profile.achievements.length > 0 && (
                <span
                  className="mt-1 flex flex-wrap gap-1"
                  aria-label={t("visit.achievements")}
                >
                  {profile.achievements.map((a) => (
                    <span
                      key={a.id}
                      title={achievementName(a.id)}
                      className="rounded-full bg-amber-100 px-1.5 text-sm"
                    >
                      {ACHIEVEMENT_ICONS[a.id] ?? "🏆"}
                    </span>
                  ))}
                </span>
              )}
            </span>
          </div>
        </div>

        <div className="pointer-events-auto mx-auto flex w-full max-w-md flex-col items-center gap-2">
          <button
            type="button"
            disabled={liked || liking}
            onClick={() => {
              setLiking(true);
              social
                .like(friendId)
                .then(() => setLiked(true))
                .catch((e: unknown) => console.error("visit: like", e))
                .finally(() => setLiking(false));
            }}
            className="rounded-full border-2 border-white bg-pink-500 px-6 py-3 text-base font-extrabold text-white shadow-xl disabled:bg-pink-300"
            data-testid="like-button"
          >
            {liked ? t("visit.liked") : t("visit.like")}
          </button>
          <p className="rounded-xl bg-white/90 px-3 py-1.5 text-center text-[11px] text-gray-700 shadow">
            {t("visit.privacy")}
          </p>
        </div>
      </div>
    </div>
  );
}
