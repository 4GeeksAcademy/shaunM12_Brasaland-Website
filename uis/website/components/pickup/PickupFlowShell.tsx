"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import Link from "next/link";

import { CustomerChatWidget } from "@/components/chat/CustomerChatWidget";
import { MenuPageHeader } from "@/components/menu/MenuPageHeader";
import { PickupCartBar } from "@/components/pickup/PickupCartBar";
import { translations, type SupportedLanguage } from "@/lib/home-content";
import { pickupContent } from "@/lib/pickup-content";

const LANGUAGE_STORAGE_KEY = "brasaland_lang";

const PickupFlowLanguageContext = createContext<SupportedLanguage>("en");

export function usePickupFlowLanguage(): SupportedLanguage {
  return useContext(PickupFlowLanguageContext);
}

interface PickupFlowShellProps {
  children: React.ReactNode;
}

export function PickupFlowShell({ children }: PickupFlowShellProps): React.JSX.Element {
  const [language, setLanguage] = useState<SupportedLanguage>("en");

  useEffect(() => {
    const savedLanguage = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (savedLanguage === "en" || savedLanguage === "es") {
      setLanguage(savedLanguage);
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    window.dispatchEvent(new Event("brasaland-lang-change"));
  }, [language]);

  const content = useMemo(() => translations[language], [language]);
  const pickupCopy = pickupContent[language];

  return (
    <PickupFlowLanguageContext.Provider value={language}>
      <div className="site-shell menu-page-shell pickup-flow-shell">
        <MenuPageHeader
          content={content}
          language={language}
          onLanguageChange={setLanguage}
        />
        <main className="site-container menu-page-main pickup-flow-main pb-28 pt-6 sm:pt-8">
          <Link href="/menu" className="pickup-flow-menu-link">
            ← {pickupCopy.cartBrowseMenu}
          </Link>
          <p className="pickup-flow-eyebrow">{pickupCopy.cartBarLabel}</p>
          {children}
        </main>
        <PickupCartBar language={language} />
        <CustomerChatWidget />
      </div>
    </PickupFlowLanguageContext.Provider>
  );
}
