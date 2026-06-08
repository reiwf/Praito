import { supabase } from './supabase'

const BASE = import.meta.env.VITE_API_URL ?? '/api'

/** Fetch wrapper that attaches the Supabase access token as a Bearer header. */
export async function api<T = unknown>(path: string, init: RequestInit = {}): Promise<T> {
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token

  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init.headers ?? {}),
    },
  })

  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(body.error ?? `Request failed: ${res.status}`)
  }
  if (res.status === 204) return undefined as T
  return res.json() as Promise<T>
}

/** Uploads a file to the backend storage proxy. Returns the public URL + path. */
export async function uploadFile(file: File, folder: string): Promise<{ path: string; url: string }> {
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token

  const form = new FormData()
  form.append('file', file)
  form.append('folder', folder)

  const res = await fetch(`${BASE}/admin/upload`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: form,
  })
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(body.error ?? 'Upload failed')
  }
  const body = await res.json()
  return body.data
}
