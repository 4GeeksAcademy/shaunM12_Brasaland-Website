"use client";

import { PickupCartView } from "@/components/pickup/PickupCartView";
import {
  PickupFlowShell,
  usePickupFlowLanguage,
} from "@/components/pickup/PickupFlowShell";

function PickupCartPageContent(): React.JSX.Element {
  const language = usePickupFlowLanguage();
  return <PickupCartView language={language} />;
}

export default function PickupCartPage(): React.JSX.Element {
  return (
    <PickupFlowShell>
      <PickupCartPageContent />
    </PickupFlowShell>
  );
}
