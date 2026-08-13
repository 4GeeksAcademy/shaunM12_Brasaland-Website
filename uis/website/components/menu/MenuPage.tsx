"use client";

import { MenuCatalog } from "@/components/menu/MenuCatalog";
import { PickupCartBar } from "@/components/pickup/PickupCartBar";
import { SiteShell } from "@/components/site/SiteShell";
import { useLanguage } from "@/context/LanguageProvider";

export function MenuPage(): React.JSX.Element {
  const { language } = useLanguage();

  return (
    <SiteShell variant="browse" className="menu-page-shell">
      <main id="main-content" className="site-container menu-page-main pb-28 pt-6 sm:pt-8">
        <MenuCatalog language={language} />
      </main>
      <PickupCartBar language={language} />
    </SiteShell>
  );
}
