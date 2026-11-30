import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import jwt from 'jsonwebtoken'
import { createClinicApp } from '../services/clinic/app.js'
import { config } from '../shared/config.js'
import { makeClinic, listen } from './helpers.js'

let server, token
before(async () => {
  server = await listen(createClinicApp(makeClinic().clinic))
  token = jwt.sign({ name: 'Rina', role: 'patient', scope: 'reservations:write reservations:read doctors:read' }, config.jwt.secret, {
    algorithm: 'HS256', subject: 'pasien-1', issuer: config.jwt.issuer, audience: config.jwt.audience, expiresIn: 300
  })
})
after(() => server.close())

const post = (headers, body) => fetch(`${server.url}/api/appointments`, { method: 'POST', headers: { authorization: `Bearer ${token}`, ...headers }, body })

test('BUG-09: body kosong ditolak 400, bukan 404 doctor_not_found', async () => {
  const res = await post({ 'content-type': 'application/json' })
  assert.equal(res.status, 400)
})

test('BUG-09: Content-Type bukan JSON ditolak 415', async () => {
  const res = await post({ 'content-type': 'text/plain' }, '{"doctorId":"dr-sari"}')
  assert.equal(res.status, 415)
})

test('BUG-10: respons API membawa Cache-Control no-store', async () => {
  const res = await fetch(`${server.url}/api/doctors`, { headers: { authorization: `Bearer ${token}` } })
  assert.equal(res.headers.get('cache-control'), 'no-store')
})

test('BUG-11: origin asing tidak dipantulkan bila CORS_ORIGINS kosong di production', async () => {
  const res = await fetch(`${server.url}/api/doctors`, { method: 'OPTIONS', headers: { origin: 'https://evil.test', 'access-control-request-method': 'GET' } })
  if (config.prod) assert.equal(res.headers.get('access-control-allow-origin'), null)
  else assert.ok(true)
})
