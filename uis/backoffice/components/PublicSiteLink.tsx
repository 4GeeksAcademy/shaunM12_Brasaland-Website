"use client";

import { useEffect, useState } from "react";

import {
  getPublicWebsiteUrl,
  resolvePublicWebsiteUrlFromLocation,
} from "@/lib/website-url";

interface PublicSiteLinkProps {
  className?: string;
}

/** Public website link that rewrites Codespaces/local ports after mount. */
export function PublicSiteLink({
  className,
}: PublicSiteLinkProps): React.JSX.Element {
  const [href, setHref] = useState(getPublicWebsiteUrl);

  useEffect(() => {
    setHref(resolvePublicWebsiteUrlFromLocation(window.location));
  }, []);

  return (
    <a
      href={href}
      className={className}
      target="_blank"
      rel="noopener noreferrer"
    >
      Public site
    </a>
  );
}
