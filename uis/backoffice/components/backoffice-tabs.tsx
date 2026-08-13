"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { usePathname } from "next/navigation";

interface BackofficeTab {
  href: string;
  label: string;
}

const TABS: BackofficeTab[] = [
  { href: "/", label: "Candidate Tracker" },
  { href: "/data-processing", label: "Data Processing" },
  { href: "/registration-analytics", label: "Registration Analytics" },
  { href: "/website-analytics", label: "Website Analytics" },
  { href: "/operations-analytics", label: "Operations Analytics" },
  { href: "/incidents", label: "Incidents" },
  { href: "/suppliers", label: "Suppliers" },
  { href: "/inventory", label: "Inventory" },
  { href: "/reporting", label: "Reporting" },
  { href: "/knowledge", label: "Knowledge" },
  { href: "/rfp", label: "RFP" },
  { href: "/support", label: "Support" },
];

function isActive(pathname: string | null, href: string): boolean {
  if (!pathname) {
    return false;
  }
  if (href === "/") {
    return pathname === "/";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

function tabClassName(active: boolean, extra = ""): string {
  const base = active ? "bo-tab bo-tab-active" : "bo-tab bo-tab-idle";
  return `${base} ${extra}`.trim();
}

/**
 * Primary backoffice navigation.
 * - Mobile: hamburger that expands a stacked list of tab pills
 * - Desktop (lg+): full-width equal flex pills
 */
export default function BackofficeTabs(): React.JSX.Element {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const mobileNavId = useId();

  const tabs = TABS;

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(min-width: 1024px)");
    const closeOnDesktop = (): void => {
      if (mediaQuery.matches) {
        setMenuOpen(false);
      }
    };
    mediaQuery.addEventListener("change", closeOnDesktop);
    return () => mediaQuery.removeEventListener("change", closeOnDesktop);
  }, []);

  useEffect(() => {
    if (!menuOpen) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  function renderTab(tab: BackofficeTab, layout: "mobile" | "desktop"): React.JSX.Element {
    const active = isActive(pathname, tab.href);
    const layoutClass =
      layout === "desktop"
        ? "min-w-0 flex-1 px-2"
        : "w-full justify-start px-4 py-2.5 text-left";

    return (
      <Link
        key={tab.href}
        href={tab.href}
        aria-current={active ? "page" : undefined}
        className={tabClassName(active, layoutClass)}
        onClick={() => setMenuOpen(false)}
      >
        {tab.label}
      </Link>
    );
  }

  return (
    <div className="bo-tabs-shell">
      <div className="bo-tabs-mobile-bar lg:hidden">
        <p className="bo-tabs-mobile-label">Navigation</p>
        <button
          type="button"
          className="bo-nav-toggle"
          aria-expanded={menuOpen}
          aria-controls={mobileNavId}
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span className="bo-nav-toggle-bars" aria-hidden="true">
            <span
              className={
                menuOpen
                  ? "bo-nav-toggle-bar bo-nav-toggle-bar-top-open"
                  : "bo-nav-toggle-bar"
              }
            />
            <span
              className={
                menuOpen
                  ? "bo-nav-toggle-bar bo-nav-toggle-bar-middle-open"
                  : "bo-nav-toggle-bar"
              }
            />
            <span
              className={
                menuOpen
                  ? "bo-nav-toggle-bar bo-nav-toggle-bar-bottom-open"
                  : "bo-nav-toggle-bar"
              }
            />
          </span>
        </button>
      </div>

      <nav
        id={mobileNavId}
        className={
          menuOpen
            ? "bo-tabs-mobile-panel bo-tabs-mobile-panel-open lg:hidden"
            : "bo-tabs-mobile-panel lg:hidden"
        }
        aria-label="Backoffice navigation"
        aria-hidden={!menuOpen}
      >
        <div className="flex flex-col gap-2">{tabs.map((tab) => renderTab(tab, "mobile"))}</div>
      </nav>

      <nav
        className="bo-tabs-nav hidden w-full gap-2 lg:flex"
        aria-label="Backoffice navigation"
      >
        {tabs.map((tab) => renderTab(tab, "desktop"))}
      </nav>
    </div>
  );
}
