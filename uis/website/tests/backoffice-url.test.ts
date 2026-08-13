import { describe, expect, it } from "vitest";

import {
  resolveBackofficeBaseUrlFromLocation,
  resolveBackofficeLoginUrlFromLocation,
} from "@/lib/backoffice-url";

describe("backoffice-url", () => {
  it("maps Codespaces website host to backoffice host", () => {
    expect(
      resolveBackofficeBaseUrlFromLocation({
        protocol: "https:",
        hostname: "orange-3000.app.github.dev",
        port: "",
      }),
    ).toBe("https://orange-3001.app.github.dev");
  });

  it("maps local docker website port 3000 to backoffice 3001", () => {
    expect(
      resolveBackofficeBaseUrlFromLocation({
        protocol: "http:",
        hostname: "localhost",
        port: "3000",
      }),
    ).toBe("http://localhost:3001");
  });

  it("maps local npm website port 3001 to backoffice 3000", () => {
    expect(
      resolveBackofficeLoginUrlFromLocation({
        protocol: "http:",
        hostname: "127.0.0.1",
        port: "3001",
      }),
    ).toBe("http://127.0.0.1:3000/login");
  });
});
