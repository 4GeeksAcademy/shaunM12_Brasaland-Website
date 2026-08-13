"use client";

import { Footer } from "./Footer";
import { HeroSection } from "./HeroSection";
import { StorySection } from "./StorySection";
import { UniqueSection } from "./UniqueSection";
import { LocationsSection } from "./LocationsSection";
import { MenuSection } from "./MenuSection";
import { BrasaPointsSection } from "./BrasaPointsSection";
import { ContactSection } from "./ContactSection";
import { SiteShell } from "@/components/site/SiteShell";
import { TelemetrySection } from "@/components/telemetry/TelemetrySection";
import { useLanguage } from "@/context/LanguageProvider";
import { translations } from "@/lib/home-content";

export function HomePage(): React.JSX.Element {
  const { language } = useLanguage();
  const content = translations[language];

  return (
    <SiteShell variant="home">
      <main id="main-content" className="site-container pb-16 pt-4 sm:pb-20 sm:pt-8" role="main">
        <TelemetrySection sectionId="home" language={language}>
          <HeroSection content={content} language={language} />
        </TelemetrySection>
        <TelemetrySection sectionId="story" language={language}>
          <StorySection content={content} />
        </TelemetrySection>
        <TelemetrySection sectionId="unique" language={language}>
          <UniqueSection content={content} />
        </TelemetrySection>
        <TelemetrySection sectionId="locations" language={language}>
          <LocationsSection content={content} />
        </TelemetrySection>
        <TelemetrySection sectionId="menu" language={language}>
          <MenuSection content={content} language={language} />
        </TelemetrySection>
        <TelemetrySection sectionId="brasa-points" language={language}>
          <BrasaPointsSection content={content} language={language} />
        </TelemetrySection>
        <TelemetrySection sectionId="contact" language={language}>
          <ContactSection content={content} />
        </TelemetrySection>
      </main>

      <Footer content={content} />
    </SiteShell>
  );
}
