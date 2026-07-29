import { signal, computed } from '@preact/signals'
import type { Bookmark, Group, NoteMeta as Note } from '../../server/types'

export type NetMode = 'lan' | 'wan'
export type Page = 'home' | 'settings'

export const page = signal<Page>('home')
export const groups = signal<Group[]>([])
export const bookmarks = signal<Bookmark[]>([])
export const notes = signal<Note[]>([])
export const activeNoteId = signal<number | null>(null)
export const activeNoteContent = signal('')
export const netMode = signal<NetMode>('lan')
export const selectedGroupId = signal<number | 'all'>('all')
export const memoOpen = signal(false)
export const dockOpen = signal(false)
export const addDialogOpen = signal(false)
export const settings = signal<Record<string, string>>({
  ai_base_url: '',
  ai_api_key: '',
  ai_model: '',
  search_engine: 'bing',
  search_custom_url: '',
  default_net_mode: 'lan',
  auto_open_memo: 'false'
})

export const SEARCH_ENGINES: Record<string, string> = {
  bing: 'https://www.bing.com/search?q={query}',
  google: 'https://www.google.com/search?q={query}',
  baidu: 'https://www.baidu.com/s?wd={query}',
  duckduckgo: 'https://duckduckgo.com/?q={query}',
  custom: '{query}'
}

export const SEARCH_ENGINE_LABELS: Record<string, string> = {
  bing: 'Bing',
  google: 'Google',
  baidu: '百度',
  duckduckgo: 'DuckDuckGo',
  custom: '自定义'
}

export const currentEngineUrl = computed(() => {
  const engine = settings.value['search_engine'] || 'bing'
  if (engine === 'custom') return settings.value['search_custom_url'] || SEARCH_ENGINES.bing
  return SEARCH_ENGINES[engine] || SEARCH_ENGINES.bing
})
