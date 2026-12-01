import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import axios, { AxiosError } from 'axios'

registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith('./') && context.parentURL?.includes('/src/lib/api/') && !specifier.endsWith('.ts')) {
      return next(specifier + '.ts', context)
    }
    return next(specifier, context)
  },
})

const storage = new Map()
globalThis.localStorage = {
  getItem: (key) => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, value),
  removeItem: (key) => storage.delete(key),
}

const { api, refreshAccessToken, revokeCurrentSession } = await import('../src/lib/api/client.ts')
const { tokenStore } = await import('../src/lib/api/tokenStore.ts')
const oldPair = { accessToken: 'access-old', refreshToken: 'refresh-old' }
const nextPair = { accessToken: 'access-next', refreshToken: 'refresh-next' }
const oldBearer = 'Bearer ' + oldPair.accessToken
const nextBearer = 'Bearer ' + nextPair.accessToken
const response = (config, status, data) => ({ config, status, data, headers: {}, statusText: String(status) })
const user = { id: 'fixture', name: 'Fixture', orgId: null, role: 'USER' }

let rotations = 0
let logoutCalls = []
let pauseRotation
axios.defaults.adapter = async (config) => {
  assert.equal(config.url, '/api/v1/auth/refresh')
  assert.equal(JSON.parse(config.data).refreshToken, oldPair.refreshToken)
  rotations++
  await pauseRotation
  return response(config, 200, nextPair)
}
api.defaults.adapter = async (config) => {
  assert.equal(config.url, '/auth/logout')
  const authorization = config.headers.get('Authorization')
  logoutCalls.push({ authorization, refreshToken: JSON.parse(config.data).refreshToken })
  if (authorization === oldBearer) {
    throw new AxiosError('Expired', 'ERR_BAD_REQUEST', config, undefined, response(config, 401, {}))
  }
  assert.equal(authorization, nextBearer)
  return response(config, 204, '')
}

tokenStore.startSession(oldPair, user)
await revokeCurrentSession()
assert.equal(rotations, 1)
assert.deepEqual(logoutCalls, [
  { authorization: oldBearer, refreshToken: oldPair.refreshToken },
  { authorization: nextBearer, refreshToken: nextPair.refreshToken },
])
assert.equal(tokenStore.getRefreshToken(), null)
assert.equal(tokenStore.getAccessToken(), null)
console.log('PASS logout retires the rotated refresh token after a 401')

tokenStore.startSession(oldPair, user)
logoutCalls = []
const release = Promise.withResolvers()
pauseRotation = release.promise
const rotation = refreshAccessToken()
const logout = revokeCurrentSession()
assert.equal(revokeCurrentSession(), logout)
await assert.rejects(refreshAccessToken(), /Signing out/)
assert.equal(logoutCalls.length, 0)
release.resolve()
await rotation
await logout
assert.equal(rotations, 2)
assert.deepEqual(logoutCalls, [{ authorization: nextBearer, refreshToken: nextPair.refreshToken }])
assert.equal(tokenStore.getRefreshToken(), null)
assert.equal(tokenStore.getUser(), null)
console.log('PASS logout waits for an in-flight rotation and prevents concurrent refreshes')
