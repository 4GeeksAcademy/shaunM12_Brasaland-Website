import type { Metadata } from "next";

import { ContactPage } from "@/components/site/ContactPage";

export const metadata: Metadata = {
  title: "Contact | Brasaland",
  description:
    "Contact Brasaland guest lines in Colombia and Florida, or email hello@brasaland.com.",
};

export default function Page(): React.JSX.Element {
  return <ContactPage />;
}
