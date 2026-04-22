import {
  deleteApiListsById,
  deleteApiListsByListIdItemsByItemId,
  getApiLists,
  getApiListsById,
  getApiListsByListIdItems,
  patchApiListsById,
  patchApiListsByListIdItemsByItemId,
  postApiLists,
  postApiListsByListIdItems,
  putApiListsByListIdItemsOrder,
  type ItemResponsePagedResponse,
  type ListResponsePagedResponse,
} from './generated'
import type { PagedResponse } from './paging'
import {
  normalizeItemResponse,
  normalizeListResponse,
  type TodoItem,
  type TodoListRow,
} from '../types/todoList'

export const LIST_PAGE_SIZE = 10
export const ITEM_PAGE_SIZE = 25

function parseError(error: unknown): string {
  if (typeof error === 'string') {
    return error || 'Request failed'
  }
  if (error && typeof error === 'object') {
    const j = error as {
      title?: string
      detail?: string
      errors?: Record<string, string[]>
    }
    if (j.errors) {
      const messages = Object.values(j.errors).flat()
      if (messages.length) {
        return messages.join(' ')
      }
    }
    return j.detail ?? j.title ?? 'Request failed'
  }
  return 'Request failed'
}

/** Await an SDK call that returns JSON; throw with parsed API errors if the call failed or body is missing. */
async function withData<T>(resultPromise: Promise<{ data?: T; error?: unknown }>): Promise<T> {
  const result = await resultPromise
  if (result.error != null) {
    throw new Error(parseError(result.error))
  }
  if (result.data === undefined) {
    throw new Error('Empty response')
  }
  return result.data
}

/** Await an SDK call with no response body (e.g. 204); throw with parsed API errors if the call failed. */
async function withVoid(resultPromise: Promise<{ error?: unknown }>): Promise<void> {
  const result = await resultPromise
  if (result.error != null) {
    throw new Error(parseError(result.error))
  }
}

function normalizeListPage(raw: ListResponsePagedResponse): PagedResponse<TodoListRow> {
  const rows = (raw.data ?? []).map(normalizeListResponse)
  return {
    data: rows,
    totalCount: raw.totalCount ?? 0,
  }
}

function normalizeItemPage(raw: ItemResponsePagedResponse): PagedResponse<TodoItem> {
  const rows = (raw.data ?? []).map(normalizeItemResponse)
  return {
    data: rows,
    totalCount: raw.totalCount ?? 0,
  }
}

export const fetchListsPage = async (params?: {
  offset?: number
  limit?: number
}): Promise<PagedResponse<TodoListRow>> => {
  const raw = await withData(
    getApiLists({
      query: {
        Offset: params?.offset ?? 0,
        Limit: params?.limit ?? LIST_PAGE_SIZE,
      },
    }),
  )
  return normalizeListPage(raw)
}

export const fetchListById = async (id: number): Promise<TodoListRow> => {
  const raw = await withData(getApiListsById({ path: { id } }))
  return normalizeListResponse(raw)
}

export const fetchListItemsPage = async (
  listId: number,
  params?: { offset?: number; limit?: number },
): Promise<PagedResponse<TodoItem>> => {
  const raw = await withData(
    getApiListsByListIdItems({
      path: { listId },
      query: {
        Offset: params?.offset ?? 0,
        Limit: params?.limit ?? ITEM_PAGE_SIZE,
      },
    }),
  )
  return normalizeItemPage(raw)
}

export const createList = async (name: string): Promise<TodoListRow> => {
  const raw = await withData(postApiLists({ body: { name } }))
  return normalizeListResponse(raw)
}

export const updateListName = (id: number, name: string): Promise<void> =>
  withVoid(patchApiListsById({ path: { id }, body: { name } }))

export const deleteList = (id: number): Promise<void> =>
  withVoid(deleteApiListsById({ path: { id } }))

export const reorderListItems = (listId: number, orderedItemIds: number[]): Promise<void> =>
  withVoid(
    putApiListsByListIdItemsOrder({
      path: { listId },
      body: { orderedItemIds },
    }),
  )

export const createItem = async (listId: number, title: string): Promise<TodoItem> => {
  const raw = await withData(
    postApiListsByListIdItems({
      path: { listId },
      body: { title },
    }),
  )
  return normalizeItemResponse(raw)
}

export const patchItem = (
  listId: number,
  itemId: number,
  body: { title?: string; isComplete?: boolean },
): Promise<void> =>
  withVoid(patchApiListsByListIdItemsByItemId({ path: { listId, itemId }, body }))

export const deleteItem = (listId: number, itemId: number): Promise<void> =>
  withVoid(deleteApiListsByListIdItemsByItemId({ path: { listId, itemId } }))
