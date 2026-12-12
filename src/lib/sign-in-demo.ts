import { authPaths } from "./auth-paths"

export const signInDemoCompletePath = "/demo/sign-in/complete"

export function signInDemoReturnPath(callbackUrl: string) {
  return `${authPaths.login}?${new URLSearchParams({ demo: "complete", callbackUrl })}`
}

export function signInDemoChannel(attempt: string) {
  return `usersau-sign-in-demo:${attempt}`
}
