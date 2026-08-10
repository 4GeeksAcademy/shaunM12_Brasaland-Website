"use client";

import type { SupportedLanguage } from "@/lib/home-content";
import { currentPagePath, track } from "@/lib/telemetry";

interface LanguageSwitcherProps {
  language: SupportedLanguage;
  onLanguageChange: (language: SupportedLanguage) => void;
  ariaLabel: string;
}

export function LanguageSwitcher({
  language,
  onLanguageChange,
  ariaLabel,
}: LanguageSwitcherProps): React.JSX.Element {
  function handleLanguageClick(nextLanguage: SupportedLanguage): void {
    if (nextLanguage === language) {
      return;
    }
    track("language_switched", {
      page_path: currentPagePath(),
      from_language: language,
      to_language: nextLanguage,
    });
    onLanguageChange(nextLanguage);
  }

  return (
    <div className="control-pill" role="group" aria-label={ariaLabel}>
      {(["es", "en"] as const).map((nextLanguage) => {
        const isActive = nextLanguage === language;

        return (
          <button
            key={nextLanguage}
            type="button"
            onClick={() => handleLanguageClick(nextLanguage)}
            aria-pressed={isActive}
            className={`language-button ${isActive ? "language-button-active" : ""}`}
          >
            {nextLanguage.toUpperCase()}
          </button>
        );
      })}
    </div>
  );
}
