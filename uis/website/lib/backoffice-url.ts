/**
 * Browser-facing backoffice URLs for Staff login.
 * In Codespaces, prefer deriving the sibling port from window.location
 * (localhost links fail when the site is opened via *.app.github.dev).
 */

function stripTrailingSlash(value: string): string {
  return value.replace(/\/$/, "");
}

/** Env / SSR fallback (local Docker defaults to backoffice :3001). */
export function getBackofficeBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_BACKOFFICE_URL?.trim();
  if (configured) {
    return stripTrailingSlash(configured);
  }
  return "http://localhost:3001";
}

export function getBackofficeLoginUrl(): string {
  return `${getBackofficeBaseUrl()}/login`;
}

/**
 * Resolve the backoffice origin from the current browser location.
 * - Codespaces: ``…-3000.app.github.dev`` → ``…-3001.app.github.dev``
 * - Local Docker: port 3000 → 3001
 * - Local npm: port 3001 → 3000
 */
export function resolveBackofficeBaseUrlFromLocation(
  locationLike: Pick<Location, "protocol" | "hostname" | "port">,
): string {
  const { protocol, hostname, port } = locationLike;

  const codespaceMatch = hostname.match(/^(.*)-(\d+)\.(.+)$/);
  if (codespaceMatch) {
    const [, name, embeddedPort, domain] = codespaceMatch;
    if (embeddedPort === "3000" || embeddedPort === "3001") {
      const targetPort = embeddedPort === "3000" ? "3001" : "3000";
      return `${protocol}//${name}-${targetPort}.${domain}`;
    }
  }

  if (port === "3000") {
    return `${protocol}//${hostname}:3001`;
  }
  if (port === "3001") {
    return `${protocol}//${hostname}:3000`;
  }

  return getBackofficeBaseUrl();
}

export function resolveBackofficeLoginUrlFromLocation(
  locationLike: Pick<Location, "protocol" | "hostname" | "port">,
): string {
  return `${resolveBackofficeBaseUrlFromLocation(locationLike)}/login`;
}
