import { computed, onMounted, ref, watch } from 'vue'
import * as api from '../api/client'
import type { PagedResponse } from '../api/paging'
import type { TodoItem, TodoList, TodoListRow } from '../types/todoList'
import { useTodoDragDrop } from './useTodoDragDrop'
import { useTodoPersistence } from './useTodoPersistence'

export type AppContext = ReturnType<typeof useApp>

function toTodoList(list: TodoListRow): TodoList {
  return {
    id: list.id,
    name: list.name,
    items: [],
    itemsLoaded: false,
    itemsTotalCount: null,
  }
}

export function useApp() {
  const lists = ref<TodoList[]>([])
  const listsTotalCount = ref(0)
  const selectedListId = ref<number | null>(null)
  const loadError = ref<string | null>(null)
  const savingError = ref<string | null>(null)
  const newListName = ref('')
  const newItemTitle = ref('')

  const selectedList = computed(() => lists.value.find((l) => l.id === selectedListId.value) ?? null)

  const listsHasMore = computed(() => lists.value.length < listsTotalCount.value)

  let reloadLists!: () => Promise<void>

  const persistence = useTodoPersistence(
    lists,
    selectedList,
    selectedListId,
    savingError,
    () => reloadLists(),
  )

  function mergeItemPage(list: TodoList, page: PagedResponse<TodoItem>) {
    const seen = new Set(list.items.map((i) => i.id))
    for (const item of page.data) {
      if (!seen.has(item.id)) {
        list.items.push(item)
        seen.add(item.id)
      }
    }
    list.itemsTotalCount = page.totalCount
    persistence.syncPersistedItemTitlesFromLists()
  }

  async function loadItemsFirstPage(list: TodoList) {
    loadError.value = null
    try {
      const page = await api.fetchListItemsPage(list.id, {})
      list.items = page.data
      list.itemsLoaded = true
      list.itemsTotalCount = page.totalCount
      persistence.syncPersistedItemTitlesFromLists()
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Failed to load items.'
      loadError.value = msg
      throw e
    }
  }

  async function appendItemsPage(list: TodoList) {
    const page = await api.fetchListItemsPage(list.id, { offset: list.items.length })
    mergeItemPage(list, page)
  }

  async function loadMoreItems(list: TodoList) {
    if (
      list.itemsTotalCount == null ||
      list.items.length >= list.itemsTotalCount
    ) {
      return
    }
    loadError.value = null
    try {
      await appendItemsPage(list)
    } catch (e) {
      loadError.value = e instanceof Error ? e.message : 'Failed to load more items.'
    }
  }

  async function ensureAllItemsLoaded(list: TodoList) {
    if (!list.itemsLoaded) {
      await loadItemsFirstPage(list)
    }
    while (
      list.itemsTotalCount != null &&
      list.items.length < list.itemsTotalCount
    ) {
      await appendItemsPage(list)
    }
  }

  async function resyncListItemsFromServer(list: TodoList) {
    try {
      await loadItemsFirstPage(list)
    } catch {
      // loadError already set in loadItemsFirstPage
    }
  }

  const drag = useTodoDragDrop(savingError, resyncListItemsFromServer, ensureAllItemsLoaded)

  async function ensureSelectedListInSidebar() {
    const id = selectedListId.value
    if (id == null) {
      return
    }
    if (lists.value.some((l) => l.id === id)) {
      return
    }
    try {
      const listResponse = await api.fetchListById(id)
      lists.value = [...lists.value, toTodoList(listResponse)].sort((a, b) => a.id - b.id)
    } catch {
      selectedListId.value = lists.value[0]?.id ?? null
    }
  }

  reloadLists = async () => {
    loadError.value = null
    try {
      const page = await api.fetchListsPage({})
      listsTotalCount.value = page.totalCount
      lists.value = page.data.map((list) => toTodoList(list))
      persistence.syncPersistedItemTitlesFromLists()
      await ensureSelectedListInSidebar()
    } catch (e) {
      loadError.value = e instanceof Error ? e.message : 'Failed to load lists.'
    }
  }

  async function loadMoreLists() {
    if (!listsHasMore.value) {
      return
    }
    loadError.value = null
    try {
      const page = await api.fetchListsPage({ offset: lists.value.length })
      listsTotalCount.value = page.totalCount
      const existing = new Set(lists.value.map((l) => l.id))
      for (const listResponse of page.data) {
        if (!existing.has(listResponse.id)) {
          lists.value.push(toTodoList(listResponse))
          existing.add(listResponse.id)
        }
      }
      lists.value.sort((a, b) => a.id - b.id)
    } catch (e) {
      loadError.value = e instanceof Error ? e.message : 'Failed to load lists.'
    }
  }

  onMounted(async () => {
    await reloadLists()
    if (lists.value.length > 0 && selectedListId.value === null) {
      selectedListId.value = lists.value[0].id
    }
  })

  watch(selectedListId, async (id) => {
    if (id == null) {
      return
    }
    const list = lists.value.find((l) => l.id === id)
    if (!list || list.itemsLoaded) {
      return
    }
    try {
      await loadItemsFirstPage(list)
    } catch {
      // loadError already set in loadItemsFirstPage
    }
  })

  watch(lists, (next) => {
    if (selectedListId.value != null && !next.some((l) => l.id === selectedListId.value)) {
      selectedListId.value = next[0]?.id ?? null
    }
    if (selectedListId.value == null && next.length > 0) {
      selectedListId.value = next[0].id
    }
  })

  async function addList() {
    const name = newListName.value.trim()
    if (!name) {
      return
    }
    savingError.value = null
    try {
      const created = await api.createList(name)
      const row: TodoList = {
        ...toTodoList(created),
        itemsLoaded: true,
        itemsTotalCount: 0,
      }
      lists.value = [...lists.value, row].sort((a, b) => a.id - b.id)
      listsTotalCount.value += 1
      selectedListId.value = created.id
      newListName.value = ''
    } catch (e) {
      savingError.value = e instanceof Error ? e.message : 'Could not create list.'
    }
  }

  async function removeList(id: number) {
    savingError.value = null
    try {
      await api.deleteList(id)
      const removed = lists.value.find((l) => l.id === id)
      lists.value = lists.value.filter((l) => l.id !== id)
      listsTotalCount.value = Math.max(0, listsTotalCount.value - 1)
      if (removed) {
        persistence.clearCachesForRemovedList(removed)
      }
    } catch (e) {
      savingError.value = e instanceof Error ? e.message : 'Could not delete list.'
      await reloadLists()
    }
  }

  async function addItem() {
    const list = selectedList.value
    const title = newItemTitle.value.trim()
    if (!list || !title) {
      return
    }
    savingError.value = null
    try {
      const created = await api.createItem(list.id, title)
      list.items = [...list.items, created]
      list.itemsLoaded = true
      list.itemsTotalCount = (list.itemsTotalCount ?? 0) + 1
      persistence.registerNewItemTitle(created.id, title)
      newItemTitle.value = ''
    } catch (e) {
      savingError.value = e instanceof Error ? e.message : 'Could not add item.'
    }
  }

  async function removeItem(list: TodoList, itemId: number) {
    savingError.value = null
    try {
      await api.deleteItem(list.id, itemId)
      list.items = list.items.filter((i) => i.id !== itemId)
      list.itemsTotalCount = Math.max(0, (list.itemsTotalCount ?? 1) - 1)
      persistence.clearItemCaches(itemId)
    } catch (e) {
      savingError.value = e instanceof Error ? e.message : 'Could not remove item.'
      await reloadLists()
    }
  }

  return {
    lists,
    listsHasMore,
    selectedListId,
    selectedList,
    loadError,
    savingError,
    newListName,
    newItemTitle,
    loadMoreLists,
    loadMoreItems,
    listNameDraft: persistence.listNameDraft,
    listTitleTextareaRef: persistence.listTitleTextareaRef,
    onListNameTextareaInput: persistence.onListNameTextareaInput,
    addList,
    removeList,
    addItem,
    draggingItemId: drag.draggingItemId,
    dropIndicator: drag.dropIndicator,
    onItemDragStart: drag.onItemDragStart,
    onItemDragEnd: drag.onItemDragEnd,
    onItemDragOver: drag.onItemDragOver,
    onItemDrop: drag.onItemDrop,
    editingItemId: persistence.editingItemId,
    startEditingItem: persistence.startEditingItem,
    onToggleItem: persistence.onToggleItem,
    onItemTitleTextareaInput: persistence.onItemTitleTextareaInput,
    onItemTitleTextareaKeydown: persistence.onItemTitleTextareaKeydown,
    onItemTitleBlur: persistence.onItemTitleBlur,
    removeItem,
  }
}
