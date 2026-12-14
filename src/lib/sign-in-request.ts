import { getCsrfToken } from "next-auth/react"

export async function requestUsersauSignIn(callbackUrl: string, identityOrigin: string, signal?: AbortSignal) {
  const csrfToken = await getCsrfToken()
  if (!csrfToken) throw new Error("Missing sign-in CSRF token.")
  const response = await fetch("/api/auth/signin/usersau", {
    method: "POST",
    body: new URLSearchParams({ csrfToken, callbackUrl, json: "true" }),
    signal,
  })
  if (!response.ok) throw new Error("Could not start sign-in.")
  const { url } = await response.json()
  const target = typeof url === "string" ? new URL(url) : null
  if (target?.origin !== identityOrigin || target.pathname !== "/oauth/authorize" || target.username || target.password) {
    throw new Error("Unexpected Users.au authorization URL.")
  }
  return target
}
