<script setup lang="ts">
import { provide } from 'vue'
import ListSidebar from './components/ListSidebar.vue'
import ListMain from './components/ListMain.vue'
import { appKey } from './composables/appKey'
import { useApp } from './composables/useApp'

const app = useApp()
provide(appKey, app)

const {
  loadError,
  savingError,
  lists,
  listsHasMore,
  selectedListId,
  newListName,
  selectedList,
  addList,
  removeList,
  loadMoreLists,
} = app
</script>

<template>
  <div class="app-shell">
    <header class="top">
      <h1 class="title">Lists</h1>
      <p class="subtitle">
        Double-click an item to edit (Enter to finish, Shift+Enter for a new line). Checkbox updates are
        debounced. Drag the grip to reorder items.
      </p>
    </header>

    <p v-if="loadError" class="banner banner--error">{{ loadError }}</p>
    <p v-if="savingError" class="banner banner--warn">{{ savingError }}</p>

    <div class="layout">
      <ListSidebar
        v-model:selected-list-id="selectedListId"
        v-model:new-list-name="newListName"
        :lists="lists"
        :has-more-lists="listsHasMore"
        @add="addList"
        @remove="removeList"
        @load-more-lists="loadMoreLists"
      />

      <ListMain v-if="selectedList" :list="selectedList" />

      <div v-else class="empty-main">
        <p v-if="lists.length === 0">Create a list to get started.</p>
        <p v-else>Select a list.</p>
      </div>
    </div>
  </div>
</template>
