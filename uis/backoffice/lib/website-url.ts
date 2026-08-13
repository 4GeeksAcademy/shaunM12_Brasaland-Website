/**
 * Browser-facing public website URLs for backoffice "Public site" links.
 * Codespaces must map ``…-3001…`` → ``…-3000…`` instead of using localhost.
 */

function stripTrailingSlash(value: string): string {
  return value.replace(/\/$/, "");
}

export function getPublicWebsiteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_WEBSITE_URL?.trim();
  if (configured) {
    return stripTrailingSlash(configured);
  }
  return "http://localhost:3000";
}

export function resolvePublicWebsiteUrlFromLocation(
  locationLike: Pick<Location, "protocol" | "hostname" | "port">,
): string {
  const { protocol, hostname, port } = locationLike;

  const codespaceMatch = hostname.match(/^(.*)-(\d+)\.(.+)$/);
  if (codespaceMatch) {
    const [, name, embeddedPort, domain] = codespaceMatch;
    if (embeddedPort === "3000" || embeddedPort === "3001") {
      const targetPort = embeddedPort === "3001" ? "3000" : "3001";
      return `${protocol}//${name}-${targetPort}.${domain}`;
    }
  }

  if (port === "3001") {
    return `${protocol}//${hostname}:3000`;
  }
  if (port === "3000") {
    return `${protocol}//${hostname}:3001`;
  }

  return getPublicWebsiteUrl();
}
