"use client";

import { useEffect, useRef } from "react";

import type { SupportedLanguage } from "@/lib/home-content";
import { currentPagePath, track } from "@/lib/telemetry";

const DEBOUNCE_MS = 30_000;
const VIEW_THRESHOLD = 0.35;

export function useSectionViewTelemetry(
  sectionRef: React.RefObject<HTMLElement | null>,
  sectionId: string,
  language: SupportedLanguage,
): void {
  const emittedRef = useRef(false);
  const debounceTimerRef = useRef<number | null>(null);

  useEffect(() => {
    emittedRef.current = false;
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
  }, [sectionId, language]);

  useEffect(() => {
    const element = sectionRef.current;
    if (!element || typeof IntersectionObserver === "undefined") {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry?.isIntersecting || entry.intersectionRatio < VIEW_THRESHOLD) {
          return;
        }
        if (emittedRef.current || debounceTimerRef.current !== null) {
          return;
        }

        debounceTimerRef.current = window.setTimeout(() => {
          debounceTimerRef.current = null;
          if (emittedRef.current) {
            return;
          }
          emittedRef.current = true;
          track("website_section_viewed", {
            page_path: currentPagePath(),
            language,
            section_id: sectionId,
          });
        }, DEBOUNCE_MS);
      },
      { threshold: [VIEW_THRESHOLD] },
    );

    observer.observe(element);
    return () => {
      observer.disconnect();
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
    };
  }, [language, sectionId, sectionRef]);
}
