import type { ItemResponse as ApiItem, ListResponse as ApiList } from '../api/generated'

/** Normalized list row for UI (OpenAPI marks several fields optional). */
export type TodoListRow = {
  id: number
  name: string
}

export type TodoItem = {
  id: number
  title: string
  isComplete: boolean
  sortOrder: number
}

/** Client-side list: items load lazily after lists are paged in. */
export type TodoList = TodoListRow & {
  items: TodoItem[]
  itemsLoaded: boolean
  /** Set after the first items fetch; total items in this list on the server. */
  itemsTotalCount: number | null
}

export function normalizeListResponse(r: ApiList): TodoListRow {
  if (r.id == null) {
    throw new Error('List response missing id')
  }
  return {
    id: r.id,
    name: r.name ?? '',
  }
}

export function normalizeItemResponse(r: ApiItem): TodoItem {
  if (r.id == null) {
    throw new Error('Item response missing id')
  }
  return {
    id: r.id,
    title: r.title ?? '',
    isComplete: r.isComplete ?? false,
    sortOrder: r.sortOrder ?? 0,
  }
}
