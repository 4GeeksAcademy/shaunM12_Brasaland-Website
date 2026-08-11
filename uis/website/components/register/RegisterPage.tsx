"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { CustomerChatWidget } from "@/components/chat/CustomerChatWidget";
import { MenuPageHeader } from "@/components/menu/MenuPageHeader";
import { RegisterForm } from "@/components/register/RegisterForm";
import { translations, type SupportedLanguage } from "@/lib/home-content";
import { REGISTER_LANGUAGE_STORAGE_KEY } from "@/lib/register-content";
import { trackRegistrationStarted } from "@/lib/register-telemetry";

export function RegisterPage(): React.JSX.Element {
  const [language, setLanguage] = useState<SupportedLanguage>("en");
  const startedRef = useRef(false);

  useEffect(() => {
    const savedLanguage = window.localStorage.getItem(REGISTER_LANGUAGE_STORAGE_KEY);
    const resolved: SupportedLanguage =
      savedLanguage === "en" || savedLanguage === "es" ? savedLanguage : "en";

    if (savedLanguage === "en" || savedLanguage === "es") {
      setLanguage(savedLanguage);
    }

    if (!startedRef.current) {
      startedRef.current = true;
      trackRegistrationStarted(resolved);
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
    window.localStorage.setItem(REGISTER_LANGUAGE_STORAGE_KEY, language);
    window.dispatchEvent(new Event("brasaland-lang-change"));
  }, [language]);

  const content = useMemo(() => translations[language], [language]);

  return (
    <div className="site-shell register-page-shell">
      <MenuPageHeader
        content={content}
        language={language}
        onLanguageChange={setLanguage}
      />
      <main className="site-container register-page-main pb-16 pt-6 sm:pt-8">
        <RegisterForm language={language} />
      </main>
      <CustomerChatWidget />
    </div>
  );
}
