import "server-only";

import { isIP } from "node:net";

import { ConfigError } from "./config-error";

/**
 * The visitor's address, to count attempts by. Each proxy in front of the site appends the address
 * it saw to `X-Forwarded-For`, so only the last ones can be trusted: whatever comes before was
 * written by the visitor. TRUSTED_PROXIES counts them, as in cms: 1 for Cloud Run alone, 2 with a
 * load balancer in front of it.
 *
 * Someone with IPv6 has at least 2^64 addresses, so those count as one. Requests without a usable
 * address share one count instead of having none.
 */
export function visitorAddress(forwardedFor: string | null): string {
  const proxies = Number(process.env.TRUSTED_PROXIES || 1);
  if (!Number.isInteger(proxies) || proxies < 1) {
    throw new ConfigError("TRUSTED_PROXIES must be 1 or more");
  }
  const address = forwardedFor?.split(",").at(-proxies)?.trim() ?? "";
  const version = isIP(address);
  return version === 6 ? ipv6Network(address) : version === 4 ? address : "unknown";
}

function ipv6Network(address: string): string {
  // The URL parser writes every spelling of an address the same way, without dotted parts.
  const { hostname } = new URL(`http://[${address.replace(/%.*/, "")}]`);
  const [head, tail] = hostname
    .slice(1, -1)
    .split("::")
    .map((part) => (part ? part.split(":") : []));
  const groups = tail
    ? [...head, ...Array<string>(8 - head.length - tail.length).fill("0"), ...tail]
    : head;
  if (groups.slice(0, 6).join(":") === "0:0:0:0:0:ffff") {
    const bytes = groups.slice(6).flatMap((group) => {
      const value = parseInt(group, 16);
      return [value >> 8, value & 255];
    });
    return bytes.join(".");
  }
  return `${groups.slice(0, 4).join(":")}::/64`;
}
