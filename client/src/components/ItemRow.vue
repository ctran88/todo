<script setup lang="ts">
import { computed, inject, nextTick, ref, watch } from 'vue'
import type { TodoItem, TodoList } from '../types/todoList'
import { appKey } from '../composables/appKey'
import { autosizeItemEditor } from '../utils/autosizeTextarea'

const props = defineProps<{
  item: TodoItem
  list: TodoList
}>()

const app = inject(appKey)
if (!app) {
  throw new Error('ItemRow: appKey was not provided')
}

const {
  draggingItemId,
  dropIndicator,
  editingItemId,
  onItemDragStart,
  onItemDragEnd,
  onItemDragOver,
  onItemDrop,
  onToggleItem,
  startEditingItem,
  onItemTitleTextareaInput,
  onItemTitleTextareaKeydown,
  onItemTitleBlur,
  removeItem,
} = app

const textareaRef = ref<HTMLTextAreaElement | null>(null)

const isEditing = computed(() => editingItemId.value === props.item.id)

watch(isEditing, (editing) => {
  if (!editing) {
    return
  }
  void nextTick(() => {
    const el = textareaRef.value
    if (!el) {
      return
    }
    el.focus()
    const len = el.value.length
    el.setSelectionRange(len, len)
    // Two animation frames: first lets layout settle after focus; second matches height after paint.
    requestAnimationFrame(() => {
      autosizeItemEditor(el)
      requestAnimationFrame(() => autosizeItemEditor(el))
    })
  })
})
</script>

<template>
  <li
    class="item-row"
    :class="{ 'item-row--dragging': draggingItemId === item.id }"
    @dragover="onItemDragOver(item.id, $event)"
    @drop="onItemDrop(list, item.id, $event)"
  >
    <div
      v-if="
        dropIndicator &&
        dropIndicator.itemId === item.id &&
        dropIndicator.placement === 'before' &&
        draggingItemId !== item.id
      "
      class="item-drop-line item-drop-line--before"
      aria-hidden="true"
    />
    <span
      class="drag-handle"
      draggable="true"
      title="Drag to reorder"
      aria-label="Drag to reorder"
      @dragstart="onItemDragStart(item.id, $event)"
      @dragend="onItemDragEnd"
    />
    <label class="check">
      <input
        type="checkbox"
        :checked="item.isComplete"
        @change="onToggleItem(list, item, $event)"
      />
      <span class="check__ui" aria-hidden="true" />
    </label>
    <button
      v-if="editingItemId !== item.id"
      type="button"
      class="item-title-view"
      :class="{ 'item-title-view--complete': item.isComplete }"
      :title="item.title ? 'Double-click to edit' : 'Double-click to set title'"
      @dblclick.prevent="startEditingItem(item.id)"
      @keydown.enter.prevent="startEditingItem(item.id)"
    >
      {{ item.title || 'Untitled' }}
    </button>
    <textarea
      v-else
      ref="textareaRef"
      class="input input--grow input--item-edit"
      rows="1"
      :value="item.title"
      aria-label="Item title"
      title="Enter to finish editing · Shift+Enter for a new line"
      @input="onItemTitleTextareaInput(list, item, $event)"
      @focusout="onItemTitleBlur"
      @keydown="onItemTitleTextareaKeydown"
    />
    <button
      type="button"
      class="remove-btn remove-btn--item"
      aria-label="Remove item"
      @click="removeItem(list, item.id)"
    >
      <span aria-hidden="true" class="remove-btn__x">×</span>
    </button>
    <div
      v-if="
        dropIndicator &&
        dropIndicator.itemId === item.id &&
        dropIndicator.placement === 'after' &&
        draggingItemId !== item.id
      "
      class="item-drop-line item-drop-line--after"
      aria-hidden="true"
    />
  </li>
</template>
