"use client";

import { ContactSection } from "@/components/home/ContactSection";
import { Footer } from "@/components/home/Footer";
import { SiteShell } from "@/components/site/SiteShell";
import { useLanguage } from "@/context/LanguageProvider";
import { translations } from "@/lib/home-content";

export function ContactPage(): React.JSX.Element {
  const { language } = useLanguage();
  const content = translations[language];

  return (
    <SiteShell variant="browse">
      <main id="main-content" className="site-container pb-16 pt-6 sm:pt-8">
        <ContactSection content={content} />
      </main>
      <Footer content={content} />
    </SiteShell>
  );
}
