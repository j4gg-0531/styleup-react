export function createApiClient({ base, getToken, fetcher = (...args) => fetch(...args), now = Date.now }) {
  const pending = new Map()
  const cache = new Map()
  let identity
  let revision = 0

  function invalidate() {
    revision++
    cache.clear()
    pending.clear()
  }

  async function request(endpoint, options, token) {
    const headers = { 'Content-Type': 'application/json', ...options.headers }
    if (token) headers.Authorization = `Bearer ${token}`
    let res
    try {
      res = await fetcher(`${base}${endpoint}`, { ...options, headers })
    } catch {
      throw new Error('No se pudo conectar con el servidor. Comprueba tu conexión e intenta de nuevo.')
    }
    if (!res.ok) {
      const body = await res.json().catch(() => null)
      const error = new Error(body?.error || (res.status >= 500
        ? 'El servidor no está disponible. Intenta de nuevo en unos momentos.'
        : `Error ${res.status}`))
      error.status = res.status
      throw error
    }
    const text = await res.text()
    return text ? JSON.parse(text) : null
  }

  function tokenForRequest() {
    const token = getToken()
    if (token !== identity) {
      invalidate()
      identity = token
    }
    return token
  }

  function get(endpoint, { cacheMs = 0 } = {}) {
    const token = tokenForRequest()
    const saved = cache.get(endpoint)
    if (cacheMs > 0 && saved && saved.expires > now()) return Promise.resolve(saved.data)
    if (pending.has(endpoint)) return pending.get(endpoint)
    const currentRevision = revision
    const promise = request(endpoint, {}, token).then(data => {
      if (cacheMs > 0 && revision === currentRevision) {
        cache.set(endpoint, { data, expires: now() + cacheMs })
      }
      return data
    }).finally(() => {
      if (pending.get(endpoint) === promise) pending.delete(endpoint)
    })
    pending.set(endpoint, promise)
    return promise
  }

  async function mutate(method, endpoint, data) {
    const token = tokenForRequest()
    invalidate()
    try {
      return await request(endpoint, { method, ...(data === undefined ? {} : { body: JSON.stringify(data) }) }, token)
    } finally {
      invalidate()
    }
  }

  return {
    get,
    post: (url, data) => mutate('POST', url, data),
    put: (url, data) => mutate('PUT', url, data),
    patch: (url, data) => mutate('PATCH', url, data),
    delete: url => mutate('DELETE', url),
  }
}
