"use client";

import { useRef } from "react";

import { useSectionViewTelemetry } from "@/hooks/useSectionViewTelemetry";
import type { SupportedLanguage } from "@/lib/home-content";

interface TelemetrySectionProps {
  sectionId: string;
  language: SupportedLanguage;
  className?: string;
  children: React.ReactNode;
}

export function TelemetrySection({
  sectionId,
  language,
  className,
  children,
}: TelemetrySectionProps): React.JSX.Element {
  const sectionRef = useRef<HTMLDivElement>(null);
  useSectionViewTelemetry(sectionRef, sectionId, language);

  return (
    <div ref={sectionRef} data-telemetry-section={sectionId} className={className}>
      {children}
    </div>
  );
}
