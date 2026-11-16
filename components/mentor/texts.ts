import { t } from "@/lib/i18n";
import type { MentorErrorCode } from "@/lib/mentor/repository";

/** Texto amigável para cada erro da mentora. */
export function mentorErrorText(code: MentorErrorCode | string): string {
  switch (code) {
    case "limit":
      return t("mentor.ai.error.limit");
    case "busy":
      return t("mentor.ai.error.busy");
    case "offensive":
      return t("mentor.ai.error.offensive");
    case "too_long":
      return t("mentor.ai.error.tooLong");
    default:
      return t("mentor.ai.error.unavailable");
  }
}
