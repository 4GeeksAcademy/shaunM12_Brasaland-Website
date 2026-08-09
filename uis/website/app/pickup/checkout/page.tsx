"use client";

import { PickupCheckoutView } from "@/components/pickup/PickupCheckoutView";
import {
  PickupFlowShell,
  usePickupFlowLanguage,
} from "@/components/pickup/PickupFlowShell";

function PickupCheckoutPageContent(): React.JSX.Element {
  const language = usePickupFlowLanguage();
  return <PickupCheckoutView language={language} />;
}

export default function PickupCheckoutPage(): React.JSX.Element {
  return (
    <PickupFlowShell>
      <PickupCheckoutPageContent />
    </PickupFlowShell>
  );
}
