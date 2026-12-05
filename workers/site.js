// inset.page Worker. Static assets are served directly; only the SNS profile
// paths listed in wrangler.jsonc `assets.run_worker_first` reach this code.
import { snsProfileRoutes } from "../scripts/redirect-contracts.mjs";

const routesBySource = new Map(snsProfileRoutes.map((route) => [route.source, route]));

// In-app browsers of X, Instagram and Threads keep the OS token in the UA
// (iPhone / iPad / "Linux; Android"), so the OS token decides the store.
// iPadOS Safari reports "Macintosh"; Inset is also on the Mac App Store.
export function classifyDevice(userAgent = "") {
  if (/\bAndroid\b/i.test(userAgent)) return "android";
  if (/\b(?:iPhone|iPad|iPod|Macintosh)\b/i.test(userAgent)) return "apple";
  return "other";
}

function prefersJapanese(acceptLanguage = "") {
  const first = acceptLanguage.split(",")[0]?.trim().toLowerCase() ?? "";
  return first === "ja" || first.startsWith("ja-") || first.startsWith("ja;");
}

export function resolveSnsProfileRedirect(pathname, headers) {
  const route = routesBySource.get(pathname);
  if (!route) return null;
  const device = classifyDevice(headers.get("user-agent") ?? "");
  if (device === "apple") return route.apple;
  if (device === "android") return route.android;
  return prefersJapanese(headers.get("accept-language") ?? "") ? route.other.ja : route.other.default;
}

export default {
  fetch(request, env) {
    const { pathname } = new URL(request.url);
    const location = resolveSnsProfileRedirect(pathname, request.headers);
    if (!location) return env.ASSETS.fetch(request);

    return new Response(null, {
      status: 302,
      headers: {
        location,
        "cache-control": "private, no-store",
        vary: "User-Agent, Accept-Language",
        "x-robots-tag": "noindex, nofollow"
      }
    });
  }
};
