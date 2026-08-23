import type { Metadata } from "next";

import { LocationsPage } from "@/components/site/LocationsPage";

export const metadata: Metadata = {
  title: "Locations | Brasaland",
  description:
    "Find Brasaland restaurants in Colombia and Florida — seven branches in each country.",
};

export default function Page(): React.JSX.Element {
  return <LocationsPage />;
}
