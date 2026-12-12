import { SignInDemo } from "@/components/SignInDemo"
import { AccessError, getAuthorizedSession } from "@/lib/server-auth"

export const metadata = { title: "Sign-in modal demo | Users.au Starter Kit" }

export default async function SignInDemoPage() {
  const session = await getAuthorizedSession().catch((error: unknown) => {
    if (error instanceof AccessError) return null
    throw error
  })

  return <SignInDemo initiallySignedIn={Boolean(session)} />
}
