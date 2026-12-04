import { createApiClient } from './apiClient.js'

const RAW_API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '')
const BASE = RAW_API_URL
  ? (RAW_API_URL.endsWith('/api') ? RAW_API_URL : `${RAW_API_URL}/api`)
  : '/api'

function getToken() {
  try {
    const raw = sessionStorage.getItem('su_user')
    if (!raw) return null
    const user = JSON.parse(raw)
    return user.token || null
  } catch {
    return null
  }
}

export const api = createApiClient({ base: BASE, getToken })
