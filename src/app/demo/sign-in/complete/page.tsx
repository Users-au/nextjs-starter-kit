import { redirect } from "next/navigation"
import { CompleteDemoSignIn } from "@/components/CompleteDemoSignIn"
import { authEnvironment } from "@/lib/auth-config"
import { authPaths } from "@/lib/auth-paths"
import { safeCallbackUrl } from "@/lib/auth-urls"
import { requireUser } from "@/lib/server-auth"
import { signInDemoCompletePath, signInDemoReturnPath } from "@/lib/sign-in-demo"

export const metadata = { title: "Sign-in complete | Users.au Starter Kit" }

export default async function CompleteDemoSignInPage({ searchParams }: { searchParams: Promise<{ attempt?: string; mode?: string; callbackUrl?: string }> }) {
  const { attempt, mode, callbackUrl } = await searchParams
  if (mode === "redirect") {
    const destination = safeCallbackUrl(callbackUrl, authEnvironment(process.env).appOrigin)
    await requireUser(`${signInDemoCompletePath}?${new URLSearchParams({ mode, callbackUrl: destination })}`)
    redirect(signInDemoReturnPath(destination))
  }
  if (typeof attempt !== "string" || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(attempt)) redirect(authPaths.login)

  await requireUser(`${signInDemoCompletePath}?attempt=${attempt}`)
  return <CompleteDemoSignIn attempt={attempt} />
}
