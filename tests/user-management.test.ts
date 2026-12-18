import assert from 'node:assert/strict'
import { test } from 'node:test'
import { UserManagementClient } from '@users-au/client/server'

test('the installed server SDK can request a project user page with a dedicated read token', async (t) => {
  const origin = 'https://identity.example.test'
  const fetch = t.mock.method(globalThis, 'fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input))
    assert.equal(url.origin, origin)
    if (url.pathname === '/oauth/token') {
      assert.equal((init?.body as URLSearchParams).get('client_id'), 'management-fixture')
      assert.equal((init?.body as URLSearchParams).get('scope'), 'users:read')
      return Response.json({ access_token: 'fixture-token', token_type: 'Bearer', expires_in: 3600 })
    }
    assert.equal(url.pathname, '/api/management/v1/users')
    assert.equal(new Headers(init?.headers).get('Authorization'), 'Bearer fixture-token')
    return Response.json({ data: [], next_cursor: null })
  })

  const users = new UserManagementClient({ host: origin, clientId: 'management-fixture', clientSecret: 'fixture-secret' })
  assert.deepEqual(await users.listUsers(), { data: [], next_cursor: null })
  assert.equal(fetch.mock.callCount(), 2)
})
