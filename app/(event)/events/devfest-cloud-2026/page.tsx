import { DevfestPage } from "./devfest-page";
import { devfestMetadata } from "./metadata";

// Prerendered, as the page is when nobody can register. proxy.ts answers with live/page.tsx while
// people can, and when there is a ticket in the address.
export const metadata = devfestMetadata("closed");

export default function Page() {
  return <DevfestPage status="closed" />;
}
