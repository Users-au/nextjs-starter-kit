export const authPaths = {
  login: "/auth/login",
  redirect: "/auth/usersau/redirect",
  callback: "/auth/usersau/callback",
  logout: "/logout",
} as const

export function usersauSignInUrl(callbackUrl: string) {
  return `${authPaths.redirect}?callbackUrl=${encodeURIComponent(callbackUrl)}`
}
