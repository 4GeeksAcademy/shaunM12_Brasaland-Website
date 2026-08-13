"use client";

import { useEffect, useRef } from "react";

import { RegisterForm } from "@/components/register/RegisterForm";
import { SiteShell } from "@/components/site/SiteShell";
import { useLanguage } from "@/context/LanguageProvider";
import { readStoredLanguage } from "@/lib/language";
import { trackRegistrationStarted } from "@/lib/register-telemetry";

export function RegisterPage(): React.JSX.Element {
  const { language } = useLanguage();
  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) {
      return;
    }
    startedRef.current = true;
    // Prefer stored language so telemetry matches guest preference before React state hydrates.
    trackRegistrationStarted(readStoredLanguage());
  }, []);

  return (
    <SiteShell variant="register" className="register-page-shell">
      <main id="main-content" className="site-container register-page-main pb-16 pt-6 sm:pt-8">
        <RegisterForm language={language} />
      </main>
    </SiteShell>
  );
}
