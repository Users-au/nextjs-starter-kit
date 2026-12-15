"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import Link from "next/link"
import { LogoutButton } from "@/components/LogoutButton"
import { SignInButton } from "@/components/SignInButton"
import { authPaths } from "@/lib/auth-paths"
import { requestUsersauSignIn } from "@/lib/sign-in-request"

type SignInAttempt = { controller: AbortController; finishing: boolean }

export function SignInDemo({ appName, callbackUrl, embeddedOrigin, disabled, children }: {
  appName: string
  callbackUrl: string
  embeddedOrigin?: string
  disabled: boolean
  children: ReactNode
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const frame = useRef<HTMLIFrameElement>(null)
  const attempt = useRef<SignInAttempt | null>(null)
  const [signedIn, setSignedIn] = useState(false)
  const [saved, setSaved] = useState(false)
  const [frameUrl, setFrameUrl] = useState("")
  const [error, setError] = useState("")

  useEffect(() => {
    async function complete(event: MessageEvent) {
      const current = attempt.current
      if (!current || current.finishing || event.origin !== window.location.origin ||
          event.source !== frame.current?.contentWindow || event.data?.type !== "usersau:embedded-callback" ||
          typeof event.data.search !== "string") return

      current.finishing = true
      try {
        const query = new URLSearchParams(event.data.search)
        const code = query.get("code")
        const state = query.get("state")
        if (query.has("error") || !code || !state) throw new Error("Users.au did not authorize sign-in.")

        const exchange = new URLSearchParams({ code, state })
        const issuer = query.get("iss")
        if (issuer) exchange.set("iss", issuer)
        const signal = current.controller.signal
        // NextAuth validates state and PKCE and sets the ordinary app session in this first-party request.
        await fetch(`${authPaths.callback}?${exchange}`, { redirect: "manual", cache: "no-store", signal })
        const profile = await fetch("/api/profile", { cache: "no-store", signal })
        if (!profile.ok) throw new Error("Sign-in could not be confirmed.")
        if (attempt.current !== current) return
        setSignedIn(true)
        dialog.current?.close()
      } catch {
        if (attempt.current !== current) return
        setFrameUrl("")
        setError("Sign-in could not be completed. Please try again.")
      }
    }
    window.addEventListener("message", complete)
    return () => {
      window.removeEventListener("message", complete)
      attempt.current?.controller.abort()
      attempt.current = null
    }
  }, [])

  async function startSignIn() {
    if (!embeddedOrigin) return
    attempt.current?.controller.abort()
    const current = { controller: new AbortController(), finishing: false }
    attempt.current = current
    setError("")
    setFrameUrl("")
    try {
      const target = await requestUsersauSignIn(callbackUrl, embeddedOrigin, current.controller.signal)
      if (attempt.current !== current) return
      target.searchParams.set("usersau_embed", "1")
      setFrameUrl(target.href)
    } catch {
      if (attempt.current !== current) return
      setError("Could not start Users.au sign-in. Please try again.")
    }
  }

  function closeSignIn() {
    attempt.current?.controller.abort()
    attempt.current = null
    setFrameUrl("")
    setError("")
    trigger.current?.focus({ preventScroll: true })
  }

  function openSignIn() {
    if (signedIn) {
      setSaved(true)
      return
    }
    const modal = dialog.current
    const content = panel.current
    if (!modal || !content || modal.open) return

    // Give the native dialog a focus target before showModal runs its focus steps.
    content.setAttribute("autofocus", "")
    modal.showModal()
    if (document.activeElement !== content) content.focus({ preventScroll: true })
    void startSignIn()
  }

  return <main className="min-h-screen bg-gray-50 px-6 py-16 text-gray-900">
    <div className="mx-auto max-w-4xl">
      <div className="flex min-h-9 items-center justify-between gap-4">
        <Link href="/" className="text-sm font-medium text-indigo-700 underline underline-offset-4">Users.au Starter Kit</Link>
        {signedIn && <LogoutButton />}
      </div>
      <h1 className="mt-5 text-4xl font-semibold tracking-tight">Sign in to {appName}</h1>
      {children}
      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <section aria-labelledby="redirect-demo-title" className="flex flex-col items-start rounded-xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
          <h2 id="redirect-demo-title" className="text-xl font-semibold">Redirect sign-in</h2>
          <p className="mt-3 mb-6 text-sm leading-relaxed text-gray-600">Sign in on Users.au in this tab, then continue to the application.</p>
          <div className="mt-auto">
            {signedIn
              ? <Link href={callbackUrl} className="inline-block rounded-md border border-indigo-200 px-4 py-2.5 font-medium text-indigo-700 hover:bg-indigo-50">Continue to the application</Link>
              : <SignInButton callbackUrl={callbackUrl} disabled={disabled} />}
          </div>
        </section>
        {embeddedOrigin && <section aria-labelledby="modal-demo-title" className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
          <h2 id="modal-demo-title" className="text-xl font-semibold">Modal sign-in</h2>
          <p className="mt-3 text-sm leading-relaxed text-gray-600">Sign in within this page and continue editing your draft.</p>
          <div className="mt-5">
            <label htmlFor="demo-note" className="block text-sm font-medium">Sample note</label>
            <textarea id="demo-note" rows={3} maxLength={500} onChange={() => setSaved(false)}
              className="mt-2 w-full rounded-md border border-gray-300 px-3 py-2 focus-visible:outline-2 focus-visible:outline-indigo-600"
              defaultValue="This text is used to demo how your draft is preserved after signing in." />
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button ref={trigger} type="button" aria-haspopup={signedIn ? undefined : "dialog"} onClick={openSignIn} className="rounded-md bg-indigo-600 px-4 py-2.5 font-medium text-white hover:bg-indigo-700">
                {signedIn ? "Save sample note" : "Open sign-in modal"}
              </button>
              {signedIn && <span role="status" className="text-sm font-medium text-green-800">{saved ? "Sample note saved for this demo." : "Signed in. Your draft is ready."}</span>}
            </div>
          </div>
        </section>}
      </div>
    </div>
    <dialog ref={dialog} onClose={closeSignIn} aria-labelledby="sign-in-dialog-title"
      className="m-auto w-[calc(100%-2rem)] max-w-xl overflow-hidden rounded-xl border border-gray-200 bg-white text-gray-900 shadow-xl backdrop:bg-gray-950/50">
      <div ref={panel} tabIndex={-1} className="outline-none">
        <div className="flex items-center justify-between gap-4 border-b border-gray-200 px-5 py-3">
          <h2 id="sign-in-dialog-title" className="text-lg font-semibold">Sign in with Users.au</h2>
          <button type="button" className="rounded px-2 text-xl text-gray-600 hover:bg-gray-100" aria-label="Close sign-in" onClick={() => dialog.current?.close()}>×</button>
        </div>
        {frameUrl ? <iframe ref={frame} title="Users.au sign-in" src={frameUrl} sandbox="allow-forms allow-scripts allow-same-origin"
          allow="publickey-credentials-get; publickey-credentials-create" referrerPolicy="strict-origin" className="block h-[min(70dvh,650px)] w-full border-0" />
          : <div className="p-6">
            {error ? <>
              <p role="alert" className="text-sm text-gray-700">{error}</p>
              <button type="button" className="mt-4 rounded-md bg-indigo-600 px-4 py-2 font-medium text-white" onClick={startSignIn}>Try again</button>
            </> : <p role="status" className="text-sm text-gray-700">Loading Users.au sign-in…</p>}
          </div>}
      </div>
    </dialog>
  </main>
}
