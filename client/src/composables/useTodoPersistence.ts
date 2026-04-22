import type { ComputedRef, Ref } from 'vue'
import { nextTick, ref, watch } from 'vue'
import * as api from '../api/client'
import type { TodoItem } from '../types/todoList'
import type { TodoList } from '../types/todoList'
import { autosizeItemEditor, autosizeListTitle } from '../utils/autosizeTextarea'
import { debounce } from '../utils/debounce'

export function useTodoPersistence(
  lists: Ref<TodoList[]>,
  selectedList: ComputedRef<TodoList | null>,
  selectedListId: Ref<number | null>,
  savingError: Ref<string | null>,
  getReloadLists: () => Promise<void>,
) {
  const listNameDraft = ref('')
  const listTitleTextareaRef = ref<HTMLTextAreaElement | null>(null)

  const lastPersistedItemTitle = new Map<number, string>()

  function syncPersistedItemTitlesFromLists() {
    lastPersistedItemTitle.clear()
    for (const list of lists.value) {
      for (const item of list.items) {
        lastPersistedItemTitle.set(item.id, item.title.trim())
      }
    }
  }

  const saveListName = debounce(async (listId: number, name: string) => {
    const list = lists.value.find((l) => l.id === listId)
    if (!list) {
      return
    }
    const next = name.trim()
    if (next === list.name.trim()) {
      return
    }
    savingError.value = null
    try {
      await api.updateListName(listId, next)
      list.name = next
    } catch (e) {
      savingError.value = e instanceof Error ? e.message : 'Could not save list name.'
      await getReloadLists()
    }
  }, 550)

  function onListNameTextareaInput() {
    const list = selectedList.value
    if (!list) {
      return
    }
    saveListName(list.id, listNameDraft.value)
    void nextTick(() => autosizeListTitle(listTitleTextareaRef.value))
  }

  watch(
    selectedList,
    (list) => {
      listNameDraft.value = list?.name ?? ''
      void nextTick(() => {
        requestAnimationFrame(() => autosizeListTitle(listTitleTextareaRef.value))
      })
    },
    { immediate: true },
  )

  const itemTitleSavers = new Map<number, (title: string) => void>()
  function scheduleItemTitleSave(itemId: number, title: string) {
    let fn = itemTitleSavers.get(itemId)
    if (!fn) {
      fn = debounce((t: string) => {
        void persistItemTitle(itemId, t)
      }, 650)
      itemTitleSavers.set(itemId, fn)
    }
    fn(title)
  }

  async function persistItemTitle(itemId: number, title: string) {
    const list = lists.value.find((l) => l.items.some((i) => i.id === itemId))
    if (!list) {
      return
    }
    const normalized = title.trim()
    if (normalized.length === 0) {
      return
    }
    if (lastPersistedItemTitle.get(itemId) === normalized) {
      return
    }
    savingError.value = null
    try {
      await api.patchItem(list.id, itemId, { title: normalized })
      lastPersistedItemTitle.set(itemId, normalized)
    } catch (e) {
      savingError.value = e instanceof Error ? e.message : 'Could not save item.'
      await getReloadLists()
    }
  }

  const itemCompleteSavers = new Map<number, (isComplete: boolean) => void>()
  function scheduleItemCompleteSave(itemId: number, isComplete: boolean) {
    let fn = itemCompleteSavers.get(itemId)
    if (!fn) {
      fn = debounce((v: boolean) => {
        void persistItemComplete(itemId, v)
      }, 420)
      itemCompleteSavers.set(itemId, fn)
    }
    fn(isComplete)
  }

  async function persistItemComplete(itemId: number, isComplete: boolean) {
    const list = lists.value.find((l) => l.items.some((i) => i.id === itemId))
    if (!list) {
      return
    }
    savingError.value = null
    try {
      await api.patchItem(list.id, itemId, { isComplete })
    } catch (e) {
      savingError.value = e instanceof Error ? e.message : 'Could not update item.'
      await getReloadLists()
    }
  }

  function setItemCompleteLocally(list: TodoList, item: TodoItem, isComplete: boolean) {
    const row = list.items.find((i) => i.id === item.id)
    if (row) {
      row.isComplete = isComplete
    }
  }

  function onToggleItem(list: TodoList, item: TodoItem, event: Event) {
    const checked = (event.target as HTMLInputElement).checked
    setItemCompleteLocally(list, item, checked)
    scheduleItemCompleteSave(item.id, checked)
  }

  function onItemTitleInput(list: TodoList, item: TodoItem, title: string) {
    const row = list.items.find((i) => i.id === item.id)
    if (row) {
      row.title = title
    }
    scheduleItemTitleSave(item.id, title)
  }

  const editingItemId = ref<number | null>(null)
  const itemTitleSnapshots = new Map<number, string>()

  function startEditingItem(itemId: number) {
    const list = selectedList.value
    const item = list?.items.find((i) => i.id === itemId)
    if (item) {
      itemTitleSnapshots.set(itemId, item.title)
    }
    editingItemId.value = itemId
  }

  function onItemTitleTextareaInput(list: TodoList, item: TodoItem, event: Event) {
    const el = event.target as HTMLTextAreaElement
    onItemTitleInput(list, item, el.value)
    void nextTick(() => autosizeItemEditor(el))
  }

  function stopEditingItem() {
    editingItemId.value = null
  }

  function onItemTitleTextareaKeydown(event: KeyboardEvent) {
    if (event.key !== 'Enter') {
      return
    }
    if (event.shiftKey) {
      return
    }
    event.preventDefault()
    ;(event.target as HTMLTextAreaElement).blur()
  }

  function onItemTitleBlur(event: FocusEvent) {
    const textarea = event.currentTarget as HTMLTextAreaElement
    const id = editingItemId.value
    const raw = textarea.value
    window.setTimeout(() => {
      try {
        if (id == null) {
          return
        }
        const list = selectedList.value
        const item = list?.items.find((i) => i.id === id)
        if (item) {
          const normalized = raw.trim()
          if (normalized.length === 0) {
            item.title = itemTitleSnapshots.get(id) ?? ''
          } else {
            item.title = normalized
          }
          void persistItemTitle(id, item.title)
        }
      } finally {
        stopEditingItem()
      }
    }, 0)
  }

  watch(selectedListId, () => {
    stopEditingItem()
  })

  function clearItemCaches(itemId: number) {
    itemTitleSavers.delete(itemId)
    itemCompleteSavers.delete(itemId)
    itemTitleSnapshots.delete(itemId)
    lastPersistedItemTitle.delete(itemId)
  }

  function clearCachesForRemovedList(list: TodoList) {
    for (const item of list.items) {
      clearItemCaches(item.id)
    }
  }

  function registerNewItemTitle(createdId: number, title: string) {
    lastPersistedItemTitle.set(createdId, title.trim())
  }

  return {
    listNameDraft,
    listTitleTextareaRef,
    onListNameTextareaInput,
    syncPersistedItemTitlesFromLists,
    onToggleItem,
    onItemTitleTextareaInput,
    onItemTitleTextareaKeydown,
    onItemTitleBlur,
    editingItemId,
    startEditingItem,
    clearItemCaches,
    clearCachesForRemovedList,
    registerNewItemTitle,
  }
}
