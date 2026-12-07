/**
 * Script tripwire. Reports any <script src> on the page that is not from an
 * allowed origin (e.g. a script injected at the edge by a rogue Cloudflare
 * Worker, or by a compromised dependency). It does not block anything; it only
 * beacons the API so we get alerted within minutes instead of weeks.
 *
 * Imported FIRST in main.tsx so it sees scripts already in the HTML and any
 * added later. Browser-extension scripts are ignored (not ours to police).
 */
import { API_PREFIX } from "@codeapt/shared";

import { apiUrl } from "../lib/url.js";

const ALLOWED_ORIGINS = new Set<string>([
  window.location.origin,
  "https://www.youtube.com", // lib/youtube-iframe.ts loads the IFrame API
]);

const REPORT_URL = apiUrl(
  import.meta.env.VITE_API_URL ?? "",
  `${API_PREFIX}/security/script-alert`,
);

const reported = new Set<string>();

function check(src: string): void {
  try {
    const u = new URL(src, window.location.href);
    if (u.protocol.endsWith("-extension:")) return; // chrome-/moz-extension
    if (ALLOWED_ORIGINS.has(u.origin)) return;
    if (reported.has(u.href)) return;
    reported.add(u.href);
    navigator.sendBeacon(
      REPORT_URL,
      JSON.stringify({
        url: u.href,
        page: window.location.href,
        ua: navigator.userAgent,
      }),
    );
  } catch {
    // Never let the guard break the app.
  }
}

export function startScriptGuard(): void {
  if (import.meta.env.DEV) return; // Vite dev injects its own client scripts
  if (typeof navigator.sendBeacon !== "function") return;

  document
    .querySelectorAll<HTMLScriptElement>("script[src]")
    .forEach((s) => check(s.src));

  new MutationObserver((mutations) => {
    for (const m of mutations) {
      m.addedNodes.forEach((n) => {
        if (n instanceof HTMLScriptElement && n.src) check(n.src);
      });
    }
  }).observe(document.documentElement, { childList: true, subtree: true });
}
