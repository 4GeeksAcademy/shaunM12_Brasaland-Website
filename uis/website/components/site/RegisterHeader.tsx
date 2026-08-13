"use client";

import Link from "next/link";

import { BrandLogo } from "@/components/home/BrandLogo";
import { LanguageSwitcher } from "@/components/home/LanguageSwitcher";
import { ThemeToggle } from "@/components/home/ThemeToggle";
import { StaffLoginLink } from "@/components/site/StaffLoginLink";
import type { SupportedLanguage, TranslationDictionary } from "@/lib/home-content";

interface RegisterHeaderProps {
  content: TranslationDictionary;
  language: SupportedLanguage;
  onLanguageChange: (language: SupportedLanguage) => void;
}

/** Minimal chrome for /register — brand + language/theme, no full marketing nav. */
export function RegisterHeader({
  content,
  language,
  onLanguageChange,
}: RegisterHeaderProps): React.JSX.Element {
  return (
    <header className="site-header" role="banner">
      <div className="site-container site-header-bar">
        <BrandLogo tagline={content.brandTagline} href="/" />

        <div className="site-header-actions">
          <StaffLoginLink className="site-staff-login" label={content.staffLogin} />
          <LanguageSwitcher
            language={language}
            onLanguageChange={onLanguageChange}
            ariaLabel={content.languageSelector}
          />
          <ThemeToggle
            lightLabel={content.themeLight}
            darkLabel={content.themeDark}
            switchToLightLabel={content.themeSwitchToLight}
            switchToDarkLabel={content.themeSwitchToDark}
          />
        </div>
      </div>
      <div className="site-container pb-3">
        <Link href="/" className="menu-page-back">
          ← {content.menuBackToHome}
        </Link>
      </div>
    </header>
  );
}
