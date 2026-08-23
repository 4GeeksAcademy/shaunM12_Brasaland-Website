"use client";

import { Footer } from "@/components/home/Footer";
import { LocationsSection } from "@/components/home/LocationsSection";
import { SiteShell } from "@/components/site/SiteShell";
import { useLanguage } from "@/context/LanguageProvider";
import { translations } from "@/lib/home-content";

export function LocationsPage(): React.JSX.Element {
  const { language } = useLanguage();
  const content = translations[language];

  return (
    <SiteShell variant="browse">
      <main id="main-content" className="site-container pb-16 pt-6 sm:pt-8">
        <LocationsSection content={content} />
      </main>
      <Footer content={content} />
    </SiteShell>
  );
}
