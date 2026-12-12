import Link from "next/link"
import { usersauSignInUrl } from "@/lib/auth-paths"

export function SignInButton({ callbackUrl, disabled }: { callbackUrl: string; disabled: boolean }) {
  const style = "inline-block rounded-md border border-indigo-200 px-4 py-2.5 font-medium text-indigo-700"
  if (disabled) return <button type="button" disabled className={`${style} opacity-50`}>Sign in with redirect</button>
  return <Link href={usersauSignInUrl(callbackUrl)} className={`${style} hover:bg-indigo-50`}>Sign in with redirect</Link>
}
