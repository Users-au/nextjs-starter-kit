import { getServerSession } from "next-auth"
import { redirect } from "next/navigation"
import { SignInDemo } from "@/components/SignInDemo"
import { getAuthOptions } from "@/lib/auth"
import { authConfigIssues } from "@/lib/auth-config"
import { accessDecision } from "@/lib/auth-policy"
import { safeCallbackUrl } from "@/lib/auth-urls"

const errors: Record<string, string> = {
  Callback: "Sign-in could not be completed. Check the registered callback and supported Users.au scopes, then retry.",
  OAuthCallback: "The identity provider returned an invalid callback. Please retry or contact the app operator.",
  OAuthSignin: "Could not start sign-in. Check the authentication configuration.",
  AccessDenied: "This account is not allowed to access this application.",
  Configuration: "Authentication is not configured correctly. Contact the app operator.",
  SessionRequired: "Please sign in to continue.",
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ callbackUrl?: string; error?: string }> }) {
  const params = await searchParams
  const issues = authConfigIssues(process.env)
  const callbackUrl = safeCallbackUrl(params.callbackUrl, process.env.NEXTAUTH_URL ?? "http://localhost:3000")
  if (!issues.length) {
    const session = await getServerSession(getAuthOptions())
    const decision = accessDecision(session, process.env)
    if (decision === "allowed") redirect(callbackUrl)
    if (decision === "forbidden") redirect("/auth/access-denied")
  }
  const embeddedOrigin = !issues.length && process.env.USERSAU_EMBEDDED_LOGIN_ENABLED === "true" && process.env.USERSAU_PAR_ENABLED === "false"
    ? new URL(process.env.USERSAU_HOST!).origin
    : undefined
  return <SignInDemo appName={process.env.NEXT_PUBLIC_APP_NAME || "your application"} callbackUrl={callbackUrl} embeddedOrigin={embeddedOrigin} disabled={issues.length > 0}>
    {params.error && <p role="alert" className="mt-5 rounded bg-red-50 p-3 text-sm text-red-800">{errors[params.error] ?? "Sign-in failed. Please retry or contact the app operator."}</p>}
    {issues.length > 0 && <p role="alert" className="mt-5 rounded bg-amber-50 p-3 text-sm text-amber-900">Invalid authentication configuration: {issues.join(", ")}. Contact the app operator.</p>}
  </SignInDemo>
}
