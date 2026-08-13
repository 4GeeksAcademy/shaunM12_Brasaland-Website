"use client";

import { useEffect, useState } from "react";

import {
  getBackofficeLoginUrl,
  resolveBackofficeLoginUrlFromLocation,
} from "@/lib/backoffice-url";

interface StaffLoginLinkProps {
  label: string;
  className?: string;
  onClick?: () => void;
}

/** Staff login link that rewrites Codespaces/local ports after mount. */
export function StaffLoginLink({
  label,
  className,
  onClick,
}: StaffLoginLinkProps): React.JSX.Element {
  const [href, setHref] = useState(getBackofficeLoginUrl);

  useEffect(() => {
    setHref(resolveBackofficeLoginUrlFromLocation(window.location));
  }, []);

  return (
    <a className={className} href={href} onClick={onClick}>
      {label}
    </a>
  );
}
