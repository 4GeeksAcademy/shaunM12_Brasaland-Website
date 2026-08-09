"use client";

import { PickupConfirmationView } from "@/components/pickup/PickupConfirmationView";
import {
  PickupFlowShell,
  usePickupFlowLanguage,
} from "@/components/pickup/PickupFlowShell";

function PickupConfirmationPageContent(): React.JSX.Element {
  const language = usePickupFlowLanguage();
  return <PickupConfirmationView language={language} />;
}

export default function PickupConfirmationPage(): React.JSX.Element {
  return (
    <PickupFlowShell>
      <PickupConfirmationPageContent />
    </PickupFlowShell>
  );
}
