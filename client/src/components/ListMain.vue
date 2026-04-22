<script setup lang="ts">
import type { ComponentPublicInstance } from 'vue'
import { computed, inject } from 'vue'
import type { TodoList } from '../types/todoList'
import { appKey } from '../composables/appKey'
import { sortedItems } from '../utils/sortedItems'
import ItemRow from './ItemRow.vue'

const props = defineProps<{
  list: TodoList
}>()

const app = inject(appKey)
if (!app) {
  throw new Error('ListMain: appKey was not provided')
}

const ctx = app
const { listNameDraft, newItemTitle, onListNameTextareaInput, addItem, loadMoreItems } = ctx

function bindListTitleTextareaRef(el: Element | ComponentPublicInstance | null) {
  ctx.listTitleTextareaRef.value = el instanceof HTMLTextAreaElement ? el : null
}

const hasMoreItems = computed(
  () =>
    props.list.itemsLoaded &&
    props.list.itemsTotalCount != null &&
    props.list.items.length < props.list.itemsTotalCount,
)
</script>

<template>
  <main class="main">
    <div class="main__head">
      <textarea
        :ref="bindListTitleTextareaRef"
        v-model="listNameDraft"
        class="input input--title input--list-title"
        rows="1"
        aria-label="List name"
        @input="onListNameTextareaInput"
      />
    </div>

    <form class="new-item" @submit.prevent="addItem">
      <input
        v-model="newItemTitle"
        class="input"
        type="text"
        placeholder="New item"
        autocomplete="off"
      />
      <button class="btn" type="submit">Add item</button>
    </form>

    <p v-if="!props.list.itemsLoaded" class="items-empty-hint" role="status">Loading items…</p>

    <p
      v-else-if="props.list.items.length === 0"
      class="items-empty-hint"
      role="status"
    >
      Nothing here yet — jot something in the field above and tap <strong>Add item</strong> (or press Enter) to
      build your list.
    </p>

    <template v-else>
      <ul class="items">
        <ItemRow
          v-for="item in sortedItems(props.list)"
          :key="item.id"
          :item="item"
          :list="props.list"
        />
      </ul>
      <div v-if="hasMoreItems" class="items-pager">
        <button type="button" class="btn" @click="loadMoreItems(props.list)">
          Load more items
        </button>
      </div>
    </template>
  </main>
</template>
