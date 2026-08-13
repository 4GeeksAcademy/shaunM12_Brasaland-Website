import type { Metadata } from "next";

import { RegisterPage } from "@/components/register/RegisterPage";

export const metadata: Metadata = {
  title: "Brasa Points Registration | Brasaland",
  description:
    "Join Brasa Points at Brasaland. Register for the loyalty program and start earning rewards at our Colombia and Florida locations.",
};

export default function Page(): React.JSX.Element {
  return <RegisterPage />;
}
