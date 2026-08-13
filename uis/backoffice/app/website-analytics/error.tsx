"use client";

import { useEffect } from "react";
import ErrorState from "@/components/ui/ErrorState";

export default function WebsiteAnalyticsError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}): React.JSX.Element {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="bo-page px-4 py-16">
      <div className="mx-auto max-w-2xl">
        <ErrorState
          message="We couldn't load website analytics right now. Please try again."
          onRetry={reset}
        />
      </div>
    </main>
  );
}
