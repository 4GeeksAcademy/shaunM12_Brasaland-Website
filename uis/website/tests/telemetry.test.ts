import { afterEach, describe, expect, it, vi } from "vitest";

import { resolveTelemetryEndpoint } from "@/lib/telemetry";
import { clientUuid } from "@/lib/request-id";

describe("website telemetry client", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("defaults to same-origin telemetry proxy path", () => {
    vi.stubEnv("NEXT_PUBLIC_TELEMETRY_ENDPOINT", "");
    vi.stubEnv("NEXT_PUBLIC_TELEMETRY_API_BASE_URL", "");
    expect(resolveTelemetryEndpoint()).toBe("/api/telemetry/events");
  });

  it("honors NEXT_PUBLIC_TELEMETRY_ENDPOINT override", () => {
    vi.stubEnv("NEXT_PUBLIC_TELEMETRY_ENDPOINT", "/custom/telemetry/events");
    expect(resolveTelemetryEndpoint()).toBe("/custom/telemetry/events");
  });

  it("builds direct API URL when base is configured", () => {
    vi.stubEnv("NEXT_PUBLIC_TELEMETRY_ENDPOINT", "");
    vi.stubEnv("NEXT_PUBLIC_TELEMETRY_API_BASE_URL", "http://127.0.0.1:8000");
    expect(resolveTelemetryEndpoint()).toBe("http://127.0.0.1:8000/telemetry/events");
  });
});

describe("clientUuid", () => {
  it("returns a UUID v4-shaped identifier", () => {
    const id = clientUuid();
    expect(id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
  });
});
