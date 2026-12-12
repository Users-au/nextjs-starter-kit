"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import Link from "next/link"
import { getCsrfToken } from "next-auth/react"
import { authPaths } from "@/lib/auth-paths"

export function UsersauRedirect({ callbackUrl, identityOrigin }: { callbackUrl: string; identityOrigin: string }) {
  const started = useRef(false)
  const [failed, setFailed] = useState(false)
  const begin = useCallback(async () => {
    if (started.current) return
    started.current = true
    const csrfToken = await getCsrfToken()
    if (!csrfToken) throw new Error("Missing sign-in CSRF token.")
    const response = await fetch("/api/auth/signin/usersau", {
      method: "POST",
      body: new URLSearchParams({ csrfToken, callbackUrl, json: "true" }),
    })
    if (!response.ok) throw new Error("Could not start sign-in.")
    const { url } = await response.json()
    const target = typeof url === "string" ? new URL(url) : null
    if (target?.origin !== identityOrigin || target.pathname !== "/oauth/authorize") {
      throw new Error("Unexpected Users.au authorization URL.")
    }
    window.location.assign(target.href)
  }, [callbackUrl, identityOrigin])
  const handleFailure = useCallback(() => {
    started.current = false
    setFailed(true)
  }, [])
  useEffect(() => {
    void begin().catch(handleFailure)
  }, [begin, handleFailure])
  return <main className="flex min-h-screen items-center justify-center bg-gray-50 p-6 text-gray-900">
    <div className="w-full max-w-md rounded-xl bg-white p-8 shadow">
      <h1 className="text-xl font-semibold">{failed ? "Could not start sign-in" : "Redirecting to Users.au…"}</h1>
      {failed ? <>
        <p role="alert" className="mt-4 text-sm text-gray-600">Users.au sign-in is temporarily unavailable.</p>
        <div className="mt-5 flex flex-wrap items-center gap-4">
          <button type="button" className="rounded-md bg-indigo-600 px-4 py-2 text-white" onClick={() => { setFailed(false); void begin().catch(handleFailure) }}>Try again</button>
          <Link href={`${authPaths.login}?callbackUrl=${encodeURIComponent(callbackUrl)}`} className="text-sm font-medium text-indigo-700 underline">Back to sign in</Link>
        </div>
      </> : <p role="status" className="mt-4 text-sm text-gray-600">Starting a secure sign-in request.</p>}
      <noscript><p className="mt-4">Enable JavaScript to start Users.au sign-in.</p></noscript>
    </div>
  </main>
}
