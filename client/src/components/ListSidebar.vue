<script setup lang="ts">
import type { TodoList } from '../types/todoList'

defineProps<{
  lists: TodoList[]
  hasMoreLists: boolean
}>()

const selectedListId = defineModel<number | null>('selectedListId', { required: true })
const newListName = defineModel<string>('newListName', { required: true })

const emit = defineEmits<{
  add: []
  remove: [id: number]
  loadMoreLists: []
}>()
</script>

<template>
  <aside class="sidebar">
    <form class="new-list" @submit.prevent="emit('add')">
      <input
        v-model="newListName"
        class="input"
        type="text"
        placeholder="New list name"
        autocomplete="off"
      />
      <button class="btn" type="submit">Add list</button>
    </form>

    <ul class="list-nav">
      <li
        v-for="list in lists"
        :key="list.id"
        class="list-nav__row"
        :class="{ 'list-nav__row--active': list.id === selectedListId }"
      >
        <button
          type="button"
          class="list-nav__btn"
          :class="{ 'list-nav__btn--active': list.id === selectedListId }"
          @click="selectedListId = list.id"
        >
          <span class="list-nav__label">{{ list.name || 'Untitled' }}</span>
        </button>
        <button
          type="button"
          class="remove-btn"
          aria-label="Delete list"
          @click.stop="emit('remove', list.id)"
        >
          <span aria-hidden="true" class="remove-btn__x">×</span>
        </button>
      </li>
    </ul>

    <div v-if="hasMoreLists" class="list-nav-pager">
      <button type="button" class="btn" @click="emit('loadMoreLists')">Load more lists</button>
    </div>
  </aside>
</template>
