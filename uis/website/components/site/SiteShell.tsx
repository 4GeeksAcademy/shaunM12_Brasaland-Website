"use client";

import { CustomerChatWidget } from "@/components/chat/CustomerChatWidget";
import { Header } from "@/components/home/Header";
import { RegisterHeader } from "@/components/site/RegisterHeader";
import { useLanguage } from "@/context/LanguageProvider";
import { translations } from "@/lib/home-content";

export type SiteShellVariant = "home" | "browse" | "register";

interface SiteShellProps {
  variant: SiteShellVariant;
  children: React.ReactNode;
  className?: string;
}

export function SiteShell({
  variant,
  children,
  className,
}: SiteShellProps): React.JSX.Element {
  const { language, setLanguage } = useLanguage();
  const content = translations[language];
  const shellClassName = ["site-shell", className].filter(Boolean).join(" ");

  return (
    <div className={shellClassName}>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-[var(--brand-yellow)] focus:px-4 focus:py-2 focus:font-bold focus:text-[#17130a]"
      >
        {content.skipLink}
      </a>

      {variant === "register" ? (
        <RegisterHeader
          content={content}
          language={language}
          onLanguageChange={setLanguage}
        />
      ) : (
        <Header
          content={content}
          language={language}
          onLanguageChange={setLanguage}
          linkMode={variant === "home" ? "hash" : "absolute"}
        />
      )}

      {children}
      <CustomerChatWidget />
    </div>
  );
}
