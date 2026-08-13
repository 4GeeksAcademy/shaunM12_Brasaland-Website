"use client";

import Link from "next/link";

import { PickupCartBar } from "@/components/pickup/PickupCartBar";
import { SiteShell } from "@/components/site/SiteShell";
import { useLanguage } from "@/context/LanguageProvider";
import { pickupContent } from "@/lib/pickup-content";

interface PickupFlowShellProps {
  children: React.ReactNode;
}

/** @deprecated Prefer useLanguage — kept so pickup route pages stay stable. */
export function usePickupFlowLanguage() {
  return useLanguage().language;
}

export function PickupFlowShell({ children }: PickupFlowShellProps): React.JSX.Element {
  const { language } = useLanguage();
  const pickupCopy = pickupContent[language];

  return (
    <SiteShell variant="browse" className="menu-page-shell pickup-flow-shell">
      <main
        id="main-content"
        className="site-container menu-page-main pickup-flow-main pb-28 pt-6 sm:pt-8"
      >
        <Link href="/menu" className="pickup-flow-menu-link">
          ← {pickupCopy.cartBrowseMenu}
        </Link>
        <p className="pickup-flow-eyebrow">{pickupCopy.cartBarLabel}</p>
        {children}
      </main>
      <PickupCartBar language={language} />
    </SiteShell>
  );
}
