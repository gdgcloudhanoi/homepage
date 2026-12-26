import { BwaiPage } from "../bwai-page";
import { eventMetadata } from "../metadata";

export function generateMetadata() {
  return eventMetadata("en");
}

export default function Page() {
  return <BwaiPage locale="en" />;
}
