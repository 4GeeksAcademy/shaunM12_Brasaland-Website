"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const INVENTORY_LINKS = [
  { href: "/inventory/products", label: "Products" },
  { href: "/inventory/orders/inbound", label: "Inbound" },
  { href: "/inventory/orders/outbound", label: "Outbound" },
  { href: "/inventory/orders", label: "Order history", exact: true },
] as const;

interface InventoryPageShellProps {
  eyebrow: string;
  title: string;
  description: string;
  children: React.ReactNode;
}

function isActive(
  pathname: string | null,
  href: string,
  exact?: boolean,
): boolean {
  if (!pathname) {
    return false;
  }
  if (pathname === href) {
    return true;
  }
  if (exact) {
    return false;
  }
  return pathname.startsWith(`${href}/`);
}

export default function InventoryPageShell({
  eyebrow,
  title,
  description,
  children,
}: InventoryPageShellProps): React.JSX.Element {
  const pathname = usePathname();

  return (
    <main className="bo-page">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="bo-header">
          <p className="bo-eyebrow">{eyebrow}</p>
          <h1 className="mt-2 bo-title">{title}</h1>
          <p className="mt-2 max-w-3xl text-sm bo-muted">{description}</p>
          <nav
            className="mt-5 flex flex-wrap gap-2"
            aria-label="Inventory section navigation"
          >
            {INVENTORY_LINKS.map((link) => {
              const active = isActive(
                pathname,
                link.href,
                "exact" in link ? link.exact : false,
              );
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={active ? "bo-subnav-link-active" : "bo-subnav-link"}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </header>
        {children}
      </div>
    </main>
  );
}
