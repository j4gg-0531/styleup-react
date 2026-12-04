import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createApiClient } from '../src/services/apiClient.js'

const json = (data, status = 200) => new Response(JSON.stringify(data), { status })

test('comparte consultas simultáneas sin duplicar solicitudes HTTP', async () => {
  let calls = 0
  let finish
  const client = createApiClient({ base: '/api', getToken: () => null, fetcher: () => {
    calls++
    return new Promise(resolve => { finish = resolve })
  } })
  const first = client.get('/barberos')
  const second = client.get('/barberos')
  finish(json([{ id: 1 }]))
  assert.deepEqual(await first, await second)
  assert.equal(calls, 1)
})

test('reutiliza catálogos hasta que expire su TTL', async () => {
  let time = 0
  let calls = 0
  const client = createApiClient({ base: '/api', getToken: () => null, now: () => time, fetcher: async () => json(++calls) })
  assert.equal(await client.get('/especialidades', { cacheMs: 1000 }), 1)
  assert.equal(await client.get('/especialidades', { cacheMs: 1000 }), 1)
  time = 1001
  assert.equal(await client.get('/especialidades', { cacheMs: 1000 }), 2)
})

test('no conserva disponibilidad ni citas entre lecturas', async () => {
  let calls = 0
  const client = createApiClient({ base: '/api', getToken: () => null, fetcher: async () => json(++calls) })
  assert.equal(await client.get('/citas'), 1)
  assert.equal(await client.get('/citas'), 2)
})

test('invalida los datos después de escribir y conserva la autenticación', async () => {
  const requests = []
  const client = createApiClient({ base: '/api', getToken: () => 'cuenta-a', fetcher: async (url, options) => {
    requests.push({ url, ...options })
    return json(requests.length)
  } })
  await client.get('/precios/1', { cacheMs: 10000 })
  await client.put('/precios/1', { precio: 30000 })
  assert.equal(await client.get('/precios/1', { cacheMs: 10000 }), 3)
  assert.equal(requests[1].headers.Authorization, 'Bearer cuenta-a')
  assert.equal(requests[1].body, '{"precio":30000}')
})

test('no comparte caché ni peticiones pendientes entre cuentas', async () => {
  let token = 'cuenta-a'
  const client = createApiClient({ base: '/api', getToken: () => token, fetcher: async (_url, options) => json(options.headers.Authorization) })
  assert.equal(await client.get('/precios', { cacheMs: 10000 }), 'Bearer cuenta-a')
  token = 'cuenta-b'
  assert.equal(await client.get('/precios', { cacheMs: 10000 }), 'Bearer cuenta-b')
})

test('una lectura anterior a una escritura no vuelve a poblar la caché', async () => {
  let finish
  let calls = 0
  const client = createApiClient({ base: '/api', getToken: () => null, fetcher: async (_url, options) => {
    calls++
    if (calls === 1) return new Promise(resolve => { finish = resolve })
    return json(options.method ? 'guardado' : 'actualizado')
  } })
  const previous = client.get('/precios', { cacheMs: 10000 })
  await client.put('/precios', {})
  finish(json('antiguo'))
  await previous
  assert.equal(await client.get('/precios', { cacheMs: 10000 }), 'actualizado')
})

test('no conserva errores y permite reintentar', async () => {
  let calls = 0
  const client = createApiClient({ base: '/api', getToken: () => null, fetcher: async () => ++calls === 1 ? json({ error: 'Duplicado' }, 409) : json('ok') })
  await assert.rejects(client.get('/datos'), error => error.status === 409 && error.message === 'Duplicado')
  assert.equal(await client.get('/datos'), 'ok')
})

test('explica fallos de red y respuestas vacías del proxy', async () => {
  const network = createApiClient({ base: '/api', getToken: () => null, fetcher: async () => { throw new TypeError('network') } })
  await assert.rejects(network.get('/datos'), /No se pudo conectar/)
  const proxy = createApiClient({ base: '/api', getToken: () => null, fetcher: async () => new Response('', { status: 502 }) })
  await assert.rejects(proxy.get('/datos'), error => error.status === 502 && error.message.includes('no está disponible'))
})
