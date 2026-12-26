import { BwaiPage } from "../bwai-page";
import { eventMetadata } from "../metadata";

export function generateMetadata() {
  return eventMetadata("vi");
}

export default function Page() {
  return <BwaiPage locale="vi" />;
}
