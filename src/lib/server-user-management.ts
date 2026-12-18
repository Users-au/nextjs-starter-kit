import 'server-only'
import { UserManagementClient, UserManagementError } from '@users-au/client/server'

let client: UserManagementClient | undefined

/** Call this from a server entry point after checking the operator's application permissions. */
export function getUserManagementClient(): UserManagementClient {
  if (client) return client

  const host = process.env.USERSAU_HOST
  const clientId = process.env.USERSAU_MANAGEMENT_CLIENT_ID
  const clientSecret = process.env.USERSAU_MANAGEMENT_CLIENT_SECRET
  if (!host || !clientId || !clientSecret) throw new UserManagementError(503)

  client = new UserManagementClient({ host, clientId, clientSecret })
  return client
}
