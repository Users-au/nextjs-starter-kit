export const signInDemoPath = "/demo/sign-in"
export const signInDemoCompletePath = `${signInDemoPath}/complete`

export function signInDemoChannel(attempt: string) {
  return `usersau-sign-in-demo:${attempt}`
}
