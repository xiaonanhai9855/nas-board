import type { ApiResponse, Bookmark, Group, NoteMeta as Note } from '../../server/types'

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) },
    ...init
  })
  const json = await res.json() as ApiResponse<T>
  if (!json.ok) throw new Error(json.error || '请求失败')
  return json.data as T
}

export const api = {
  groups: () => request<Group[]>('/api/groups'),
  createGroup: (name: string) => request<Group>('/api/groups', { method: 'POST', body: JSON.stringify({ name }) }),
  sortGroups: (ids: number[]) => request<void>('/api/groups/sort', { method: 'POST', body: JSON.stringify({ ids }) }),
  updateGroup: (id: number, name: string) => request<Group>('/api/groups/' + id, { method: 'PUT', body: JSON.stringify({ name }) }),
  deleteGroup: (id: number) => request<void>('/api/groups/' + id, { method: 'DELETE' }),

  bookmarks: () => request<Bookmark[]>('/api/bookmarks'),
  createBookmark: (payload: Partial<Bookmark>) => request<Bookmark>('/api/bookmarks', { method: 'POST', body: JSON.stringify(payload) }),
  updateBookmark: (id: number, payload: Partial<Bookmark>) => request<Bookmark>(`/api/bookmarks/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteBookmark: (id: number) => request<void>(`/api/bookmarks/${id}`, { method: 'DELETE' }),
  sortBookmarks: (items: Array<{ id: number; group_id: number; sort_order: number }>) => request<void>('/api/bookmarks/sort', { method: 'POST', body: JSON.stringify({ items }) }),

  notes: () => request<Note[]>('/api/notes'),
  noteDetail: (id: number) => request<{meta: Note; content: string}>('/api/notes/' + id),
  createNote: (title: string, content?: string) => request<{meta: Note; content: string}>('/api/notes', { method: 'POST', body: JSON.stringify({ title, content }) }),
  updateNote: (id: number, payload: { title?: string; content?: string }) => request<{meta: Note; content: string}>('/api/notes/' + id, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteNote: (id: number) => request<void>('/api/notes/' + id, { method: 'DELETE' }),
  sortNotes: (ids: number[]) => request<void>('/api/notes/sort', { method: 'POST', body: JSON.stringify({ ids }) }),

  settings: () => request<Record<string, string>>('/api/settings'),
  saveSetting: (key: string, value: string) => request<string>(`/api/settings/${key}`, { method: 'POST', body: JSON.stringify({ value }) }),
  syncModels: (baseUrl: string, apiKey: string) => request<string[]>('/api/ai/models', { method: 'POST', body: JSON.stringify({ baseUrl, apiKey }) }),

  resolveFavicon: (url: string) => request<string | null>(`/api/favicon/resolve?url=${encodeURIComponent(url)}`)
}



