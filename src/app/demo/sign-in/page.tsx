import { permanentRedirect } from "next/navigation"
import { authPaths } from "@/lib/auth-paths"

export default function LegacySignInDemoPage() {
  permanentRedirect(authPaths.login)
}
