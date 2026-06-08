import { useCallback, useEffect, useState } from 'react'
import { api } from '../lib/api'

/** Minimal CRUD data hook backed by the `/api/admin/<resource>` endpoints. */
export function useCrud<T extends { id: string }>(resource: string) {
  const [items, setItems] = useState<T[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const reload = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await api<{ data: T[] }>(`/admin/${resource}`)
      setItems(res.data)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load')
    } finally {
      setLoading(false)
    }
  }, [resource])

  useEffect(() => {
    void reload()
  }, [reload])

  const create = useCallback(
    async (body: Record<string, unknown>) => {
      await api(`/admin/${resource}`, { method: 'POST', body: JSON.stringify(body) })
      await reload()
    },
    [resource, reload],
  )

  const update = useCallback(
    async (id: string, body: Record<string, unknown>) => {
      await api(`/admin/${resource}/${id}`, { method: 'PATCH', body: JSON.stringify(body) })
      await reload()
    },
    [resource, reload],
  )

  const remove = useCallback(
    async (id: string) => {
      await api(`/admin/${resource}/${id}`, { method: 'DELETE' })
      await reload()
    },
    [resource, reload],
  )

  return { items, loading, error, reload, create, update, remove }
}
