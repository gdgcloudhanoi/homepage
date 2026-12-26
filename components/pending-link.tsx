import Link from "next/link";

// For routes that are planned but not built yet: prefetching them would only log 404s.
// Once a route exists, switch its links to next/link.
export function PendingLink(props: Omit<React.ComponentProps<typeof Link>, "prefetch">) {
  return <Link {...props} prefetch={false} />;
}
