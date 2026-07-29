export interface NoteMeta {
  id: number
  title: string
  sort_order: number
  created_at: string
  updated_at: string
}

export interface NoteDetail {
  meta: NoteMeta
  content: string
}
