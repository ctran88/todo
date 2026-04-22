import type { TodoItem, TodoList } from '../types/todoList'

export function sortedItems(list: TodoList): TodoItem[] {
  return [...list.items].sort((a, b) => a.sortOrder - b.sortOrder)
}
