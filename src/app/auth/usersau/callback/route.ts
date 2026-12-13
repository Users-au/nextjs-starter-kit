import { createHash } from "node:crypto"
import type { NextRequest } from "next/server"
import { runAuthAction } from "@/lib/auth-handler"

// The top-level page exchanges the code with its first-party state and PKCE cookies.
const relay = `window.parent.postMessage({ type: "usersau:embedded-callback", search: window.location.search }, window.location.origin)`
const relayHash = createHash("sha256").update(relay).digest("base64")

function callback(request: NextRequest) {
  if (process.env.USERSAU_EMBEDDED_LOGIN_ENABLED === "true" && request.method === "GET" &&
      request.headers.get("sec-fetch-dest") === "iframe") {
    return new Response(`<!doctype html><html lang="en"><title>Completing sign-in</title><p>Completing sign-in…</p><script>${relay}</script></html>`, {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Security-Policy": `default-src 'none'; script-src 'sha256-${relayHash}'; frame-ancestors 'self'; base-uri 'none'`,
        "X-Frame-Options": "SAMEORIGIN",
        "Referrer-Policy": "no-referrer",
        "Cache-Control": "no-store",
      },
    })
  }
  return runAuthAction(request, ["callback", "usersau"])
}

export { callback as GET, callback as POST }
