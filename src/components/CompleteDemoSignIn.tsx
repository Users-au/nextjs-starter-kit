"use client"

import { useEffect } from "react"
import Link from "next/link"
import { authPaths } from "@/lib/auth-paths"
import { signInDemoChannel } from "@/lib/sign-in-demo"

export function CompleteDemoSignIn({ attempt }: { attempt: string }) {
  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return
    const channel = new BroadcastChannel(signInDemoChannel(attempt))
    const close = setTimeout(() => {
      channel.postMessage("complete")
      window.close()
    }, 0)
    return () => {
      clearTimeout(close)
      channel.close()
    }
  }, [attempt])

  return <main className="flex min-h-screen items-center justify-center bg-gray-50 p-6 text-gray-900">
    <div className="w-full max-w-md rounded-xl bg-white p-8 shadow">
      <h1 className="text-xl font-semibold">You’re signed in</h1>
      <p className="mt-3 text-sm text-gray-600">Return to the original tab to continue your draft.</p>
      <Link href={authPaths.login} className="mt-5 inline-block font-medium text-indigo-700 underline">Open the starter</Link>
    </div>
  </main>
}
