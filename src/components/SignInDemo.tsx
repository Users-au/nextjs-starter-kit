"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import type { ReactNode } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { LogoutButton } from "@/components/LogoutButton"
import { SignInButton } from "@/components/SignInButton"
import { usersauSignInUrl } from "@/lib/auth-paths"
import { signInDemoChannel, signInDemoCompletePath } from "@/lib/sign-in-demo"

const draftKey = "usersau-sign-in-demo-draft"

type PopupAttempt = {
  popup: Window
  channel: BroadcastChannel
}

export function SignInDemo({ appName, callbackUrl, initiallySignedIn, disabled, children }: {
  appName: string
  callbackUrl: string
  initiallySignedIn: boolean
  disabled: boolean
  children: ReactNode
}) {
  const router = useRouter()
  const dialog = useRef<HTMLDialogElement>(null)
  const continueButton = useRef<HTMLButtonElement>(null)
  const draft = useRef<HTMLTextAreaElement>(null)
  const attempt = useRef<PopupAttempt | null>(null)
  const [signedIn, setSignedIn] = useState(initiallySignedIn)
  const [saved, setSaved] = useState(false)
  const [waiting, setWaiting] = useState(false)
  const [error, setError] = useState("")
  const sameTabSignIn = usersauSignInUrl(`${signInDemoCompletePath}?${new URLSearchParams({ mode: "redirect", callbackUrl })}`)

  const closeAttempt = useCallback(() => {
    const active = attempt.current
    attempt.current = null
    active?.channel.close()
    active?.popup.close()
  }, [])

  useEffect(() => {
    try {
      const previous = sessionStorage.getItem(draftKey)
      if (previous !== null && draft.current) draft.current.value = previous
      sessionStorage.removeItem(draftKey)
    } catch { /* The in-place flow still works when storage is unavailable. */ }
    return closeAttempt
  }, [closeAttempt])

  const verifySession = useCallback(async () => {
    const active = attempt.current
    if (!active) return
    try {
      const response = await fetch("/api/profile", { cache: "no-store" })
      if (attempt.current !== active) return
      if (response.status === 401) return
      if (!response.ok) throw new Error("Sign-in could not be confirmed.")
      setSignedIn(true)
      dialog.current?.close()
    } catch {
      if (attempt.current !== active) return
      setError("Could not confirm sign-in. Try again or continue in this tab.")
      setWaiting(false)
      closeAttempt()
    }
  }, [closeAttempt])

  useEffect(() => {
    // Focus also covers a manual return from the hosted sign-in window.
    const onFocus = () => { void verifySession() }
    window.addEventListener("focus", onFocus)
    return () => window.removeEventListener("focus", onFocus)
  }, [verifySession])

  function preserveDraft() {
    try {
      sessionStorage.setItem(draftKey, draft.current?.value ?? "")
    } catch { /* Storage can be unavailable in some browser modes. */ }
  }

  function startPopup() {
    closeAttempt()
    setError("")
    const popup = typeof BroadcastChannel === "undefined" || !crypto.randomUUID
      ? null
      : window.open("about:blank", "_blank", "popup,width=520,height=720")
    if (!popup) {
      preserveDraft()
      router.push(sameTabSignIn)
      return
    }

    // The hosted identity page never needs a reference to this tab.
    popup.opener = null
    const id = crypto.randomUUID()
    const channel = new BroadcastChannel(signInDemoChannel(id))
    attempt.current = { popup, channel }
    channel.onmessage = (event) => {
      if (event.data === "complete") void verifySession()
    }

    setWaiting(true)
    const callback = `${signInDemoCompletePath}?attempt=${id}`
    popup.location.replace(usersauSignInUrl(callback))
  }

  function resetDialog() {
    closeAttempt()
    setWaiting(false)
    setError("")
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
        <section aria-labelledby="modal-demo-title" className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
          <h2 id="modal-demo-title" className="text-xl font-semibold">Modal sign-in</h2>
          <p className="mt-3 text-sm leading-relaxed text-gray-600">Open a sign-in dialog and pick up your draft when you’re done.</p>
          <form className="mt-5" onSubmit={(event) => {
            event.preventDefault()
            if (signedIn) setSaved(true)
            else if (!disabled) {
              dialog.current?.showModal()
              continueButton.current?.focus()
            }
          }}>
            <label htmlFor="demo-note" className="block text-sm font-medium">Sample note</label>
            <textarea id="demo-note" ref={draft} rows={3} maxLength={500} onChange={() => setSaved(false)}
              className="mt-2 w-full rounded-md border border-gray-300 px-3 py-2 focus-visible:outline-2 focus-visible:outline-indigo-600"
              defaultValue="This text is used to demo how your draft is preserved after signing in." />
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button type="submit" disabled={disabled} className="rounded-md bg-indigo-600 px-4 py-2.5 font-medium text-white hover:bg-indigo-700 disabled:opacity-50">
                {signedIn ? "Save sample note" : "Open sign-in modal"}
              </button>
              {signedIn && <span role="status" className="text-sm font-medium text-green-800">{saved ? "Sample note saved for this demo." : "Signed in. Your draft is ready."}</span>}
            </div>
          </form>
        </section>
      </div>
      <dialog ref={dialog} onClose={resetDialog} aria-labelledby="demo-dialog-title" className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl border border-gray-200 bg-white p-6 text-gray-900 shadow-xl backdrop:bg-gray-950/50">
        <div className="flex items-start justify-between gap-4">
          <h2 id="demo-dialog-title" className="text-xl font-semibold">Sign in to save your note</h2>
          <button type="button" className="rounded px-2 text-xl leading-7 text-gray-600 hover:bg-gray-100" aria-label="Close sign-in" onClick={() => dialog.current?.close()}>×</button>
        </div>
        <p role="status" className="mt-3 text-sm leading-relaxed text-gray-600">
          {waiting ? "Finish signing in in the Users.au window, then return to this page." : "Users.au opens in a separate window so your draft stays here."}
        </p>
        {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
        <button ref={continueButton} type="button" onClick={startPopup} className="mt-5 w-full rounded-md bg-indigo-600 px-4 py-2.5 font-medium text-white hover:bg-indigo-700">
          {waiting ? "Reopen sign-in window" : "Continue with Users.au"}
        </button>
        <a href={sameTabSignIn} onClick={() => { closeAttempt(); preserveDraft() }} className="mt-4 block text-center text-sm font-medium text-indigo-700 underline underline-offset-4">Continue in this tab</a>
      </dialog>
    </div>
  </main>
}
