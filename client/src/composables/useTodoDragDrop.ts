import type { Ref } from 'vue'
import { ref } from 'vue'
import * as api from '../api/client'
import type { TodoList } from '../types/todoList'
import { sortedItems } from '../utils/sortedItems'

type DropPlacement = 'before' | 'after'

function parseDragId(data: string | undefined, fallback: number | null): number | null {
  if (data === undefined || data === '') {
    return fallback
  }
  const n = Number(data)
  return Number.isFinite(n) ? n : fallback
}

export function useTodoDragDrop(
  savingError: Ref<string | null>,
  resyncListItems: (list: TodoList) => Promise<void>,
  ensureAllItemsLoaded: (list: TodoList) => Promise<void>,
) {
  const draggingItemId = ref<number | null>(null)
  const dropIndicator = ref<{ itemId: number; placement: DropPlacement } | null>(null)

  function onItemDragStart(itemId: number, event: DragEvent) {
    draggingItemId.value = itemId
    dropIndicator.value = null
    event.dataTransfer?.setData('text/plain', String(itemId))
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move'
    }
  }

  function onItemDragEnd() {
    draggingItemId.value = null
    dropIndicator.value = null
  }

  function onItemDragOver(itemId: number, event: DragEvent) {
    if (draggingItemId.value == null || draggingItemId.value === itemId) {
      return
    }
    event.preventDefault()
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = 'move'
    }
    const row = event.currentTarget as HTMLElement
    const rect = row.getBoundingClientRect()
    const midY = rect.top + rect.height / 2
    const placement: DropPlacement = event.clientY < midY ? 'before' : 'after'
    dropIndicator.value = { itemId, placement }
  }

  async function onItemDrop(list: TodoList, targetItemId: number, event: DragEvent) {
    event.preventDefault()
    const dragId = parseDragId(event.dataTransfer?.getData('text/plain'), draggingItemId.value)
    const indicator = dropIndicator.value
    dropIndicator.value = null
    if (dragId == null || dragId === targetItemId) {
      return
    }

    try {
      await ensureAllItemsLoaded(list)
    } catch {
      return
    }

    const placement: DropPlacement =
      indicator?.itemId === targetItemId ? indicator.placement : 'before'

    const ordered = sortedItems(list)
    const from = ordered.findIndex((i) => i.id === dragId)
    const targetIdx = ordered.findIndex((i) => i.id === targetItemId)
    if (from < 0 || targetIdx < 0) {
      return
    }

    let insertAt = placement === 'before' ? targetIdx : targetIdx + 1

    const next = [...ordered]
    const [moved] = next.splice(from, 1)
    if (from < insertAt) {
      insertAt--
    }
    next.splice(insertAt, 0, moved)

    const oldIds = ordered.map((i) => i.id)
    const newIds = next.map((i) => i.id)
    const unchanged =
      oldIds.length === newIds.length && oldIds.every((id, i) => id === newIds[i])
    if (unchanged) {
      return
    }

    next.forEach((item, idx) => {
      item.sortOrder = idx
    })

    savingError.value = null
    try {
      await api.reorderListItems(list.id, newIds)
    } catch (e) {
      savingError.value = e instanceof Error ? e.message : 'Could not reorder items.'
      await resyncListItems(list)
    }
  }

  return {
    draggingItemId,
    dropIndicator,
    onItemDragStart,
    onItemDragEnd,
    onItemDragOver,
    onItemDrop,
  }
}
