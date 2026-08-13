import type { SupportedLanguage } from "@/lib/home-content";

/** Persist key shared by home, menu, pickup, register, and chat. */
export const LANGUAGE_STORAGE_KEY = "brasaland_lang";

/** @deprecated Prefer LANGUAGE_STORAGE_KEY — same value, kept for register imports. */
export const REGISTER_LANGUAGE_STORAGE_KEY = LANGUAGE_STORAGE_KEY;

export const LANGUAGE_CHANGE_EVENT = "brasaland-lang-change";

export function parseSupportedLanguage(value: string | null | undefined): SupportedLanguage {
  return value === "es" ? "es" : "en";
}

export function readStoredLanguage(): SupportedLanguage {
  if (typeof window === "undefined") {
    return "en";
  }
  return parseSupportedLanguage(window.localStorage.getItem(LANGUAGE_STORAGE_KEY));
}
