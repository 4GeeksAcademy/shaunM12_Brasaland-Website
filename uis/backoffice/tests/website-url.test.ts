import { describe, expect, it } from "vitest";

import { resolvePublicWebsiteUrlFromLocation } from "@/lib/website-url";

describe("website-url", () => {
  it("maps Codespaces backoffice host to public website host", () => {
    expect(
      resolvePublicWebsiteUrlFromLocation({
        protocol: "https:",
        hostname: "orange-3001.app.github.dev",
        port: "",
      }),
    ).toBe("https://orange-3000.app.github.dev");
  });

  it("maps local docker backoffice port 3001 to website 3000", () => {
    expect(
      resolvePublicWebsiteUrlFromLocation({
        protocol: "http:",
        hostname: "localhost",
        port: "3001",
      }),
    ).toBe("http://localhost:3000");
  });

  it("maps local npm backoffice port 3000 to website 3001", () => {
    expect(
      resolvePublicWebsiteUrlFromLocation({
        protocol: "http:",
        hostname: "127.0.0.1",
        port: "3000",
      }),
    ).toBe("http://127.0.0.1:3001");
  });
});
